-- "Kelola Sesi Acara dan RSVP" per guest group: a primary event and the RSVP wording
-- the group's guests see. Stored as JSON so the wording can grow without more columns.

alter table public.guest_groups
  add column primary_event_title text
    check (primary_event_title is null or char_length(btrim(primary_event_title)) between 1 and 200),
  add column rsvp_settings jsonb not null default '{}'::jsonb
    check (jsonb_typeof(rsvp_settings) = 'object');

grant insert (invitation_id, name, description, event_titles, primary_event_title, rsvp_settings)
  on public.guest_groups to authenticated;
grant update (name, description, event_titles, primary_event_title, rsvp_settings)
  on public.guest_groups to authenticated;

drop function public.list_guest_groups(uuid);

create function public.list_guest_groups(p_invitation_id uuid)
returns table (
  id uuid,
  group_name text,
  description text,
  event_titles text[],
  primary_event_title text,
  rsvp_settings jsonb,
  guest_count integer,
  attending integer,
  not_attending integer
)
language sql
stable
security invoker
set search_path = ''
as $$
  select gg.id, gg.name, gg.description, gg.event_titles,
    gg.primary_event_title, gg.rsvp_settings,
    count(g.id)::integer,
    count(g.id) filter (where g.rsvp_status = 'attending')::integer,
    count(g.id) filter (where g.rsvp_status = 'not_attending')::integer
  from public.guest_groups gg
  left join public.guests g on g.invitation_id = gg.invitation_id and g.group_name = gg.name
  where gg.invitation_id = p_invitation_id
  group by gg.id
  order by gg.name;
$$;

revoke execute on function public.list_guest_groups(uuid) from public, anon;
grant execute on function public.list_guest_groups(uuid) to authenticated;
