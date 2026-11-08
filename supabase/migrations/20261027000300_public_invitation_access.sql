-- Narrow, read-only entry points for the public invitation page.
-- Guests never get table access: each function returns only what one page needs,
-- so a token can reveal its own guest's name and nothing else.

create function public.get_published_invitation(p_slug text)
returns table (
  id uuid,
  slug text,
  link_mode public.link_mode,
  event_name text,
  event_date date,
  event_time time,
  event_location text,
  greeting_text text,
  countdown_enabled boolean,
  cover_photo_path text,
  published_layout jsonb,
  published_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    i.id,
    i.slug,
    i.link_mode,
    i.event_name,
    i.event_date,
    i.event_time,
    i.event_location,
    i.greeting_text,
    i.countdown_enabled,
    i.cover_photo_path,
    i.published_layout,
    i.published_at
  from public.invitations i
  where i.slug = p_slug
    and i.published_layout is not null
    and i.status <> 'archived';
$$;

-- Returns the guest's name only when the token belongs to this per-guest invitation.
create function public.get_invitation_guest(p_slug text, p_access_token text)
returns table (guest_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select g.name
  from public.guests g
  join public.invitations i on i.id = g.invitation_id
  where g.access_token = p_access_token
    and i.slug = p_slug
    and i.link_mode = 'per_guest'
    and i.published_layout is not null
    and i.status <> 'archived';
$$;

-- Links may be opened any number of times; we only track first/last open and a counter.
create function public.record_guest_open(p_access_token text)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  update public.guests
  set
    open_count = open_count + 1,
    last_opened_at = now(),
    first_opened_at = coalesce(first_opened_at, now())
  where access_token = p_access_token;
$$;

revoke execute on function public.get_published_invitation(text) from public;
revoke execute on function public.get_invitation_guest(text, text) from public;
revoke execute on function public.record_guest_open(text) from public;
grant execute on function public.get_published_invitation(text) to anon, authenticated;
grant execute on function public.get_invitation_guest(text, text) to anon, authenticated;
grant execute on function public.record_guest_open(text) to anon, authenticated;
