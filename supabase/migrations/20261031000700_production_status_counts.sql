-- One request instead of one HEAD count per production status.
create function public.production_status_counts()
returns table (status public.invitation_production, total bigint)
language sql
stable
set search_path = ''
as $$
  select i.production_status, count(*)::bigint
  from public.invitations i
  where i.status <> 'archived'
  group by i.production_status;
$$;

revoke execute on function public.production_status_counts() from public, anon;
grant execute on function public.production_status_counts() to authenticated;
