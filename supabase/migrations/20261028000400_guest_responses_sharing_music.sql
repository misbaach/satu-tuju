-- 1. "Bagikan": the customer's WhatsApp message template, with [nama] and [link-undangan].
-- 2. RSVP and "Ucapan & Doa" from guests. Only guests with a personal link can answer, so
--    every response belongs to a known guest (no spam from the open internet).
-- 3. Background music, uploaded by an admin per invitation.

alter table public.invitations
  add column share_message text check (char_length(share_message) <= 1000),
  add column music_path text check (
    music_path ~ '^invitation-audio/[0-9a-f-]{36}/[A-Za-z0-9_.-]+$'
  );

grant update (share_message) on public.invitations to authenticated;

create type public.rsvp_status as enum ('attending', 'not_attending');

alter table public.guests
  add column rsvp_status public.rsvp_status,
  add column rsvp_pax smallint check (rsvp_pax between 1 and 10),
  add column rsvp_at timestamptz,
  add constraint guests_rsvp_complete check (
    (rsvp_status is null) = (rsvp_at is null)
    and (rsvp_status = 'attending') = (rsvp_pax is not null)
  );

create table public.guest_wishes (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null,
  guest_id uuid not null,
  message text not null check (char_length(btrim(message)) between 1 and 500),
  created_at timestamptz not null default now(),
  constraint guest_wishes_guest_fkey foreign key (guest_id, invitation_id)
    references public.guests (id, invitation_id) on delete cascade
);
create index guest_wishes_invitation_idx on public.guest_wishes (invitation_id, created_at desc);
create index guest_wishes_guest_idx on public.guest_wishes (guest_id);

alter table public.guest_wishes enable row level security;

-- Owners and admins can read and moderate (delete); guests write through submit_wish().
create policy "guest_wishes: read own or admin" on public.guest_wishes
  for select to authenticated
  using (
    (select private.is_admin())
    or invitation_id in (select id from public.invitations where owner_id = (select auth.uid()))
  );

create policy "guest_wishes: delete own or admin" on public.guest_wishes
  for delete to authenticated
  using (
    (select private.is_admin())
    or invitation_id in (select id from public.invitations where owner_id = (select auth.uid()))
  );

revoke insert, update on public.guest_wishes from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Music bucket: public read (served to guests), admin-only writes.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('invitation-audio', 'invitation-audio', true, 10485760,
  array['audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/ogg', 'audio/x-m4a']);

create policy "invitation-audio: admin read" on storage.objects
  for select to authenticated
  using (bucket_id = 'invitation-audio' and (select private.is_admin()));

create policy "invitation-audio: admin insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'invitation-audio' and (select private.is_admin()));

create policy "invitation-audio: admin update" on storage.objects
  for update to authenticated
  using (bucket_id = 'invitation-audio' and (select private.is_admin()));

create policy "invitation-audio: admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'invitation-audio' and (select private.is_admin()));

-- Admin-only (customers cannot write music_path through the column grants); no path removes it.
create function public.set_invitation_music(p_invitation_id uuid, p_music_path text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Hanya admin yang dapat mengatur lagu undangan.' using errcode = '42501';
  end if;
  update public.invitations set music_path = p_music_path where id = p_invitation_id;
  if not found then
    raise exception 'Undangan tidak ditemukan.' using errcode = 'P0002';
  end if;
end;
$$;

revoke execute on function public.set_invitation_music(uuid, text) from public, anon;
grant execute on function public.set_invitation_music(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Public page entry points
-- ---------------------------------------------------------------------------
drop function public.get_published_invitation(text);

create function public.get_published_invitation(p_slug text)
returns table (
  id uuid,
  slug text,
  link_mode public.link_mode,
  countdown_enabled boolean,
  published_layout jsonb,
  published_at timestamptz,
  music_path text
)
language sql
stable
security definer
set search_path = ''
as $$
  select i.id, i.slug, i.link_mode, i.countdown_enabled, i.published_layout, i.published_at,
    i.music_path
  from public.invitations i
  where i.slug = p_slug
    and i.published_layout is not null
    and i.status <> 'archived';
$$;

revoke execute on function public.get_published_invitation(text) from public;
grant execute on function public.get_published_invitation(text) to anon, authenticated;

drop function public.get_invitation_guest(text, text);

-- The guest's own name and RSVP, only when the token belongs to this per-guest invitation.
create function public.get_invitation_guest(p_slug text, p_access_token text)
returns table (guest_name text, rsvp_status public.rsvp_status, rsvp_pax smallint)
language sql
stable
security definer
set search_path = ''
as $$
  select g.name, g.rsvp_status, g.rsvp_pax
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

-- Guests may change their answer until the day; false when the token is unknown.
create function public.submit_rsvp(p_access_token text, p_status public.rsvp_status, p_pax smallint)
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

-- At most five wishes per guest keeps a leaked link from flooding the page.
create function public.submit_wish(p_access_token text, p_message text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_guest record;
begin
  select g.id, g.invitation_id into v_guest
  from public.guests g
  join public.invitations i on i.id = g.invitation_id
  where g.access_token = p_access_token
    and i.link_mode = 'per_guest'
    and i.published_layout is not null
    and i.status <> 'archived';
  if not found then
    return false;
  end if;
  if (select count(*) from public.guest_wishes w where w.guest_id = v_guest.id) >= 5 then
    raise exception 'Batas ucapan untuk tamu ini sudah tercapai.' using errcode = 'P0001';
  end if;
  insert into public.guest_wishes (invitation_id, guest_id, message)
  values (v_guest.invitation_id, v_guest.id, btrim(p_message));
  return true;
end;
$$;

-- Shown on the invitation page: newest first, names only (no phone numbers or tokens).
create function public.list_invitation_wishes(p_invitation_id uuid)
returns table (guest_name text, message text, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select g.name, w.message, w.created_at
  from public.guest_wishes w
  join public.guests g on g.id = w.guest_id
  join public.invitations i on i.id = w.invitation_id
  where w.invitation_id = p_invitation_id
    and i.published_layout is not null
    and i.status <> 'archived'
  order by w.created_at desc
  limit 100;
$$;

revoke execute on function public.submit_rsvp(text, public.rsvp_status, smallint) from public;
revoke execute on function public.submit_wish(text, text) from public;
revoke execute on function public.list_invitation_wishes(uuid) from public;
grant execute on function public.submit_rsvp(text, public.rsvp_status, smallint) to anon, authenticated;
grant execute on function public.submit_wish(text, text) to anon, authenticated;
grant execute on function public.list_invitation_wishes(uuid) to anon, authenticated;
