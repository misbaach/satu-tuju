-- Atomic order operations for the admin panel.
-- Business rules (totals, allowed status transitions) are computed in src/domain/order;
-- these functions only make the multi-row writes atomic. They run as the caller
-- (security invoker), so RLS still restricts them to admins.

create function public.create_order(
  p_customer_id uuid,
  p_package_id uuid,
  p_total_blast_quota integer,
  p_total_price_idr bigint,
  p_addons jsonb default '[]'
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_order_id uuid;
begin
  if not (select private.is_admin()) then
    raise exception 'Hanya admin yang dapat mencatat pesanan.' using errcode = '42501';
  end if;

  insert into public.orders (customer_id, package_id, total_blast_quota, total_price_idr, created_by)
  values (p_customer_id, p_package_id, p_total_blast_quota, p_total_price_idr, (select auth.uid()))
  returning id into v_order_id;

  insert into public.order_addons (order_id, type, blast_amount, customization_notes, price_idr)
  select
    v_order_id,
    (addon ->> 'type')::public.order_addon_type,
    (addon ->> 'blast_amount')::integer,
    addon ->> 'customization_notes',
    (addon ->> 'price_idr')::bigint
  from jsonb_array_elements(p_addons) as addon;

  return v_order_id;
end;
$$;

-- Marking an order as paid also records the verifying admin and creates the
-- customer's (draft) invitation, so they can start filling it in.
create function public.set_order_status(p_order_id uuid, p_status public.order_status)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
begin
  if not (select private.is_admin()) then
    raise exception 'Hanya admin yang dapat mengubah status pesanan.' using errcode = '42501';
  end if;

  update public.orders
  set
    status = p_status,
    verified_by = case when p_status = 'paid' then (select auth.uid()) else verified_by end,
    verified_at = case when p_status = 'paid' then now() else verified_at end
  where id = p_order_id
  returning * into v_order;

  if not found then
    raise exception 'Pesanan % tidak ditemukan.', p_order_id using errcode = 'P0002';
  end if;

  if p_status = 'paid' then
    insert into public.invitations (order_id, owner_id, slug, link_mode, countdown_enabled)
    select
      v_order.id,
      v_order.customer_id,
      -- temporary, unique slug; the customer can rename it later
      'undangan-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
      p.link_mode,
      p.includes_countdown
    from public.packages p
    where p.id = v_order.package_id
    on conflict (order_id) do nothing;
  end if;
end;
$$;

revoke execute on function public.create_order(uuid, uuid, integer, bigint, jsonb) from public, anon;
revoke execute on function public.set_order_status(uuid, public.order_status) from public, anon;
grant execute on function public.create_order(uuid, uuid, integer, bigint, jsonb) to authenticated;
grant execute on function public.set_order_status(uuid, public.order_status) to authenticated;
