-- Admin "Ringkasan": this month's numbers in one call. "This month" is the calendar month
-- in Indonesia (Asia/Jakarta), whatever the server's time zone.
create function public.admin_overview()
returns table (
  orders_this_month integer,
  revenue_this_month bigint,
  published_invitations integer,
  customers integer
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
    -- Money actually received: verified orders, including the transfer's unique code.
    (select coalesce(sum(o.total_price_idr + coalesce(o.unique_code, 0)), 0)::bigint
       from public.orders o
      where o.verified_at >= v_month_start),
    (select count(*)::integer from public.invitations i where i.published_at is not null),
    (select count(*)::integer from public.profiles p where p.role = 'customer');
end;
$$;

revoke execute on function public.admin_overview() from public, anon;
grant execute on function public.admin_overview() to authenticated;
