-- "Kelola Buku Tamu": more about each guest (email, description, category, order number,
-- the events they are invited to), guest groups as their own records (description and
-- events per group), and RSVP answers the team can fill in by hand.

create type public.guest_category as enum ('regular', 'vip', 'vvip');

alter table public.guests
  add column email text
    check (email is null or (char_length(email) <= 254 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')),
  add column description text check (description is null or char_length(description) <= 500),
  add column category public.guest_category not null default 'regular',
  -- "No. urut" from the customer's spreadsheet, e.g. "B1".
  add column sort_code text check (sort_code is null or char_length(sort_code) <= 20),
  -- "Sesi acara": the events this guest sees; null follows the group (or shows every event).
  add column event_titles text[] check (event_titles is null or cardinality(event_titles) <= 10);

-- ---------------------------------------------------------------------------
-- Guest groups. Guests keep pointing at a group by name: renaming a group renames it on
-- its guests, deleting a group leaves its guests without one.
-- ---------------------------------------------------------------------------
create table public.guest_groups (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  description text check (description is null or char_length(description) <= 300),
  -- The events this group's guests see; null shows every event.
  event_titles text[] check (event_titles is null or cardinality(event_titles) <= 10),
  created_at timestamptz not null default now(),
  constraint guest_groups_name_key unique (invitation_id, name)
);

insert into public.guest_groups (invitation_id, name)
select distinct invitation_id, group_name from public.guests where group_name is not null
on conflict do nothing;

alter table public.guests
  add constraint guests_group_fkey foreign key (invitation_id, group_name)
    references public.guest_groups (invitation_id, name)
    on update cascade
    on delete set null (group_name);

-- A guest added with a new group name creates the group (the import and the add form).
create function private.ensure_guest_group()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.group_name is not null then
    insert into public.guest_groups (invitation_id, name)
    values (new.invitation_id, new.group_name)
    on conflict do nothing;
  end if;
  return new;
end;
$$;

create trigger guests_ensure_group
  before insert or update of group_name on public.guests
  for each row execute function private.ensure_guest_group();

alter table public.guest_groups enable row level security;

create policy "guest_groups: read own or admin" on public.guest_groups
  for select to authenticated
  using (
    (select private.is_admin())
    or invitation_id in (select id from public.invitations where owner_id = (select auth.uid()))
  );

create policy "guest_groups: insert own or admin" on public.guest_groups
  for insert to authenticated
  with check (
    (select private.is_admin())
    or invitation_id in (select id from public.invitations where owner_id = (select auth.uid()))
  );

create policy "guest_groups: update own or admin" on public.guest_groups
  for update to authenticated
  using (
    (select private.is_admin())
    or invitation_id in (select id from public.invitations where owner_id = (select auth.uid()))
  )
  with check (
    (select private.is_admin())
    or invitation_id in (select id from public.invitations where owner_id = (select auth.uid()))
  );

create policy "guest_groups: delete own or admin" on public.guest_groups
  for delete to authenticated
  using (
    (select private.is_admin())
    or invitation_id in (select id from public.invitations where owner_id = (select auth.uid()))
  );

revoke all on public.guest_groups from anon;
revoke insert, update on public.guest_groups from authenticated;
grant insert (invitation_id, name, description, event_titles) on public.guest_groups to authenticated;
grant update (name, description, event_titles) on public.guest_groups to authenticated;

grant insert (email, description, category, sort_code, event_titles) on public.guests to authenticated;
-- The RSVP columns too: the team records answers given by phone or in person.
grant update (
  email, description, category, sort_code, event_titles,
  rsvp_status, rsvp_pax, rsvp_events, rsvp_at
) on public.guests to authenticated;

create index guest_groups_invitation_idx on public.guest_groups (invitation_id, name);

-- ---------------------------------------------------------------------------
-- Groups with their size and answers ("Grup Tamu"), including groups without guests yet.
-- ---------------------------------------------------------------------------
drop function public.list_guest_groups(uuid);

create function public.list_guest_groups(p_invitation_id uuid)
returns table (
  id uuid,
  group_name text,
  description text,
  event_titles text[],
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

-- ---------------------------------------------------------------------------
-- The personal link now also says which events the guest is invited to.
-- ---------------------------------------------------------------------------
drop function public.get_invitation_guest(text, text);

create function public.get_invitation_guest(p_slug text, p_access_token text)
returns table (
  guest_name text,
  rsvp_status public.rsvp_status,
  rsvp_pax smallint,
  rsvp_events text[],
  -- Null: every event.
  event_titles text[]
)
language sql
stable
security definer
set search_path = ''
as $$
  select g.name, g.rsvp_status, g.rsvp_pax, g.rsvp_events,
    coalesce(g.event_titles, gg.event_titles)
  from public.guests g
  join public.invitations i on i.id = g.invitation_id
  left join public.guest_groups gg on gg.invitation_id = g.invitation_id and gg.name = g.group_name
  where g.access_token = p_access_token
    and i.slug = p_slug
    and i.link_mode = 'per_guest'
    and i.published_layout is not null
    and i.status <> 'archived';
$$;

revoke execute on function public.get_invitation_guest(text, text) from public;
grant execute on function public.get_invitation_guest(text, text) to anon, authenticated;
