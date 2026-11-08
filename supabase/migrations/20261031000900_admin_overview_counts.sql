-- "Ringkasan" needs order/production counters too; return everything in one call.
drop function if exists public.admin_overview();

create function public.admin_overview()
returns table (
  orders_this_month integer,
  revenue_this_month bigint,
  published_invitations integer,
  customers integer,
  order_counts jsonb,
  production_counts jsonb
)
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  v_month_start timestamptz :=
    date_trunc('month', now() at time zone 'Asia/Jakarta') at time zone 'Asia/Jakarta';
begin
  if not (select private.is_admin()) then
    raise exception 'Hanya admin yang dapat melihat ringkasan.' using errcode = '42501';
  end if;

  return query
  select
    (select count(*)::integer from public.orders o where o.created_at >= v_month_start),
    (select coalesce(sum(o.total_price_idr + coalesce(o.unique_code, 0)), 0)::bigint
       from public.orders o
      where o.verified_at >= v_month_start),
    (select count(*)::integer from public.invitations i where i.published_at is not null),
    (select count(*)::integer from public.profiles p where p.role = 'customer'),
    coalesce(
      (
        select jsonb_object_agg(s.status::text, s.total)
        from (
          select o.status, count(*)::integer as total
          from public.orders o
          group by o.status
        ) s
      ),
      '{}'::jsonb
    ),
    coalesce(
      (
        select jsonb_object_agg(s.status::text, s.total)
        from (
          select i.production_status as status, count(*)::integer as total
          from public.invitations i
          where i.status <> 'archived'
          group by i.production_status
        ) s
      ),
      '{}'::jsonb
    );
end;
$$;

revoke execute on function public.admin_overview() from public, anon;
grant execute on function public.admin_overview() to authenticated;
