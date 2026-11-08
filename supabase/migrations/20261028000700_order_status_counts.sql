-- Admin order list summary: orders per status in one query (was one count request per
-- status). Runs as the caller, so RLS decides which orders are counted.
create function public.order_status_counts()
returns table (status public.order_status, total integer)
language sql
stable
security invoker
set search_path = ''
as $$
  select o.status, count(*)::integer
  from public.orders o
  group by o.status;
$$;

revoke execute on function public.order_status_counts() from public, anon;
grant execute on function public.order_status_counts() to authenticated;
