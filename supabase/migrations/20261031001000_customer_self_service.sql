-- Customer self-service: order a package, pay by transfer, upload the proof, and fill
-- the invitation data. The team still builds and publishes the invitation.

create function public.create_own_order(p_package_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_customer_id uuid := (select auth.uid());
  v_package public.packages%rowtype;
  v_code smallint;
  v_order_id uuid;
begin
  if v_customer_id is null then
    raise exception 'Masuk dulu untuk memesan.' using errcode = '42501';
  end if;
  if (select private.is_admin()) then
    raise exception 'Akun admin tidak bisa memesan.' using errcode = '42501';
  end if;

  select * into v_package
  from public.packages
  where id = p_package_id and is_active;
  if not found then
    raise exception 'Paket tidak tersedia.' using errcode = 'P0002';
  end if;

  if (
    select count(*) from public.orders
    where customer_id = v_customer_id and status = 'awaiting_payment'
  ) >= 3 then
    raise exception 'Selesaikan pembayaran pesanan sebelumnya dulu.' using errcode = 'P0001';
  end if;

  for attempt in 1..20 loop
    v_code := (1 + floor(random() * 999))::smallint;
    exit when not exists (
      select 1 from public.orders
      where unique_code = v_code and status in ('awaiting_payment', 'awaiting_verification')
    );
  end loop;

  insert into public.orders (
    customer_id, package_id, total_blast_quota, total_price_idr, created_by, unique_code
  )
  values (
    v_customer_id, v_package.id, v_package.blast_quota, v_package.price_idr,
    v_customer_id, v_code
  )
  returning id into v_order_id;

  return v_order_id;
end;
$$;

create function public.submit_my_payment_proof(p_order_id uuid, p_proof_path text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.orders
  set
    payment_proof_path = p_proof_path,
    proof_submitted_at = now(),
    status = 'awaiting_verification',
    updated_at = now()
  where id = p_order_id
    and customer_id = (select auth.uid())
    and status in ('awaiting_payment', 'awaiting_verification')
    and p_proof_path like p_order_id::text || '/%';

  if not found then
    raise exception 'Pesanan tidak bisa menerima bukti bayar.' using errcode = 'P0001';
  end if;
end;
$$;

create function public.save_my_invitation_brief(p_invitation_id uuid, p_brief jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.invitations
  set
    brief = p_brief,
    brief_submitted_at = now(),
    production_status = case
      when production_status = 'awaiting_brief' then 'in_production'::public.invitation_production
      else production_status
    end,
    updated_at = now()
  where id = p_invitation_id
    and owner_id = (select auth.uid())
    and published_at is null
    and status <> 'archived';

  if not found then
    raise exception 'Data undangan tidak bisa diubah.' using errcode = 'P0001';
  end if;
end;
$$;

revoke execute on function public.create_own_order(uuid) from public, anon;
revoke execute on function public.submit_my_payment_proof(uuid, text) from public, anon;
revoke execute on function public.save_my_invitation_brief(uuid, jsonb) from public, anon;
grant execute on function public.create_own_order(uuid) to authenticated;
grant execute on function public.submit_my_payment_proof(uuid, text) to authenticated;
grant execute on function public.save_my_invitation_brief(uuid, jsonb) to authenticated;

-- The customer's spreadsheet has names, phones, e-mail, description, category and number.
grant insert (
  invitation_id, name, phone_number, group_name, email, description, category, sort_code
) on public.guests to authenticated;
grant update (
  name, phone_number, group_name, email, description, category, sort_code
) on public.guests to authenticated;

-- Customers upload the proof into their own open order's folder.
drop policy if exists "payment-proofs: customer insert" on storage.objects;
create policy "payment-proofs: customer insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'payment-proofs'
    and (storage.foldername(name))[1] in (
      select id::text from public.orders
      where customer_id = (select auth.uid())
        and status in ('awaiting_payment', 'awaiting_verification')
    )
  );
