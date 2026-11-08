-- RSVP per acara: an attending guest says which events they come to (by event title,
-- as shown on the invitation). The customer sees the totals per event in "Buku Tamu".

alter table public.guests
  add column rsvp_events text[] not null default '{}'
    check (cardinality(rsvp_events) <= 10);

drop function public.get_invitation_guest(text, text);

create function public.get_invitation_guest(p_slug text, p_access_token text)
returns table (
  guest_name text,
  rsvp_status public.rsvp_status,
  rsvp_pax smallint,
  rsvp_events text[]
)
language sql
stable
security definer
set search_path = ''
as $$
  select g.name, g.rsvp_status, g.rsvp_pax, g.rsvp_events
  from public.guests g
  join public.invitations i on i.id = g.invitation_id
  where g.access_token = p_access_token
    and i.slug = p_slug
    and i.link_mode = 'per_guest'
    and i.published_layout is not null
    and i.status <> 'archived';
$$;

revoke execute on function public.get_invitation_guest(text, text) from public;
grant execute on function public.get_invitation_guest(text, text) to anon, authenticated;

drop function public.submit_rsvp(text, public.rsvp_status, smallint);

-- Guests may change their answer until the day; false when the token is unknown.
create function public.submit_rsvp(
  p_access_token text,
  p_status public.rsvp_status,
  p_pax smallint,
  p_events text[] default '{}'
)
returns boolean
language sql
volatile
security definer
set search_path = ''
as $$
  with updated as (
    update public.guests g
    set
      rsvp_status = p_status,
      rsvp_pax = case when p_status = 'attending' then p_pax end,
      rsvp_events = case
        when p_status = 'attending' then coalesce(p_events[1:10], '{}')
        else '{}'
      end,
      rsvp_at = now()
    from public.invitations i
    where g.access_token = p_access_token
      and i.id = g.invitation_id
      and i.link_mode = 'per_guest'
      and i.published_layout is not null
      and i.status <> 'archived'
    returning g.id
  )
  select exists (select 1 from updated);
$$;

revoke execute on function public.submit_rsvp(text, public.rsvp_status, smallint, text[]) from public;
grant execute on function public.submit_rsvp(text, public.rsvp_status, smallint, text[]) to anon, authenticated;

-- "Statistik RSVP per Acara": attending guests and people per event. Security invoker:
-- RLS limits it to the owner's invitation (and admins).
create function public.invitation_rsvp_by_event(p_invitation_id uuid)
returns table (event_title text, guests integer, pax integer)
language sql
stable
security invoker
set search_path = ''
as $$
  select e.title, count(*)::integer, coalesce(sum(g.rsvp_pax), 0)::integer
  from public.guests g
  cross join lateral unnest(g.rsvp_events) as e (title)
  where g.invitation_id = p_invitation_id
    and g.rsvp_status = 'attending'
  group by e.title
  order by e.title;
$$;

revoke execute on function public.invitation_rsvp_by_event(uuid) from public, anon;
grant execute on function public.invitation_rsvp_by_event(uuid) to authenticated;
