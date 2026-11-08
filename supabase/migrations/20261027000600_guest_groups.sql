-- Guest groups are free text ("Keluarga Pria", "Teman Kerja", ...); this lists the ones in use
-- with their size for the guest list filter. Runs as the caller, so RLS limits it to
-- the invitation owner and admins.
create function public.list_guest_groups(p_invitation_id uuid)
returns table (group_name text, guest_count integer)
language sql
stable
security invoker
set search_path = ''
as $$
  select g.group_name, count(*)::integer
  from public.guests g
  where g.invitation_id = p_invitation_id
    and g.group_name is not null
  group by g.group_name
  order by g.group_name;
$$;

revoke execute on function public.list_guest_groups(uuid) from public, anon;
grant execute on function public.list_guest_groups(uuid) to authenticated;

-- Search and filters always run within one invitation; these keep them on an index.
create index guests_invitation_group_idx on public.guests (invitation_id, group_name);
create index guests_invitation_phone_idx on public.guests (invitation_id, phone_number);
