-- Guest numbers for the customer's invitation page (RSVP donut and counts). Security
-- invoker: RLS limits it to the owner's own invitation (and admins).
create function public.invitation_guest_stats(p_invitation_id uuid)
returns table (
  total integer,
  opened integer,
  attending integer,
  not_attending integer,
  -- People coming beyond the invited guest (an RSVP of 3 adds 2).
  extra_pax integer
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    count(*)::integer,
    count(*) filter (where g.open_count > 0)::integer,
    count(*) filter (where g.rsvp_status = 'attending')::integer,
    count(*) filter (where g.rsvp_status = 'not_attending')::integer,
    coalesce(sum(g.rsvp_pax - 1) filter (where g.rsvp_status = 'attending'), 0)::integer
  from public.guests g
  where g.invitation_id = p_invitation_id;
$$;

revoke execute on function public.invitation_guest_stats(uuid) from public, anon;
grant execute on function public.invitation_guest_stats(uuid) to authenticated;
