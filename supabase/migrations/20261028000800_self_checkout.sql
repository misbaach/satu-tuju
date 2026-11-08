-- Self-service checkout with manual bank transfer:
--   customer orders a package -> pays the total plus a unique code (e.g. Rp 349.127, so the
--   transfer is recognisable in the bank statement) -> uploads the transfer proof ->
--   an admin verifies it with one click (set_order_status 'paid' creates the invitation).
-- Customers never write orders directly; these security-definer functions enforce the rules.

alter table public.orders
  add column unique_code smallint check (unique_code between 1 and 999),
  -- object name in the private payment-proofs bucket: <order_id>/<file>
  add column payment_proof_path text,
  add column proof_submitted_at timestamptz,
  add constraint orders_payment_proof_in_folder check (
    payment_proof_path is null or payment_proof_path like id::text || '/%'
  ),
  add constraint orders_proof_complete check (
    (payment_proof_path is null) = (proof_submitted_at is null)
  );

-- Open orders are looked up by code when matching a transfer.
create index orders_open_unique_code_idx on public.orders (unique_code)
  where status in ('awaiting_payment', 'awaiting_verification');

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

  select * into v_package from public.packages where id = p_package_id and is_active;
  if not found then
    raise exception 'Paket tidak tersedia.' using errcode = 'P0002';
  end if;

  -- A few unpaid orders at most, so the code pool cannot be exhausted by one account.
  if (
    select count(*) from public.orders
    where customer_id = v_customer_id and status = 'awaiting_payment'
  ) >= 3 then
    raise exception 'Selesaikan pembayaran pesanan sebelumnya dulu.' using errcode = 'P0001';
  end if;

  -- A code no other open order uses; with 999 codes a few retries are plenty.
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

-- Records the uploaded proof and hands the order to the admin for verification.
-- Also used to send a new proof after a rejection (status back to awaiting_payment).
create function public.submit_payment_proof(p_order_id uuid, p_proof_path text)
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

revoke execute on function public.create_own_order(uuid) from public, anon;
revoke execute on function public.submit_payment_proof(uuid, text) from public, anon;
grant execute on function public.create_own_order(uuid) to authenticated;
grant execute on function public.submit_payment_proof(uuid, text) to authenticated;

-- Private bucket: proofs contain bank details. Read through short-lived signed URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'payment-proofs', 'payment-proofs', false, 5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
);

-- The customer uploads into the folder of their own open order.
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

create policy "payment-proofs: owner or admin read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'payment-proofs'
    and (
      (select private.is_admin())
      or (storage.foldername(name))[1] in (
        select id::text from public.orders where customer_id = (select auth.uid())
      )
    )
  );
