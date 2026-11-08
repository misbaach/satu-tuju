-- Paket Basic baru (Rp125.000): countdown, galeri 9 foto, RSVP dan ucapan lewat link
-- bersama (tamu mengetik namanya sendiri), masa aktif 3 bulan sejak pembayaran lunas.

-- ---------------------------------------------------------------------------
-- Package limits: photos in the gallery and how long the invitation stays open.
-- ---------------------------------------------------------------------------
alter table public.packages
  -- Null: the app's general limit.
  add column max_photos smallint check (max_photos is null or max_photos between 0 and 100),
  -- Null: no end date.
  add column active_months smallint check (active_months is null or active_months between 1 and 120);

update public.packages
set includes_photos = true,
    includes_countdown = true,
    max_photos = 9,
    active_months = 3,
    price_idr = 125000
where code = 'basic';

-- ---------------------------------------------------------------------------
-- "Masa aktif": counted from the payment being verified (the invitation is created then).
-- ---------------------------------------------------------------------------
alter table public.invitations add column active_until timestamptz;

create function private.set_invitation_active_until()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.active_until is null then
    select coalesce(o.verified_at, now()) + make_interval(months => p.active_months)
    into new.active_until
    from public.orders o
    join public.packages p on p.id = o.package_id
    where o.id = new.order_id and p.active_months is not null;
  end if;
  return new;
end;
$$;

create trigger invitations_set_active_until
  before insert on public.invitations
  for each row execute function private.set_invitation_active_until();

update public.invitations i
set active_until = coalesce(o.verified_at, i.created_at) + make_interval(months => p.active_months)
from public.orders o
join public.packages p on p.id = o.package_id
where o.id = i.order_id and p.active_months is not null and i.active_until is null;

create function private.invitation_is_active(p_active_until timestamptz)
returns boolean
language sql
stable
set search_path = ''
as $$
  select p_active_until is null or p_active_until > now();
$$;

-- The page shows "masa aktif berakhir" instead of the invitation once it has passed.
drop function public.get_published_invitation(text);

create function public.get_published_invitation(p_slug text)
returns table (
  id uuid,
  slug text,
  link_mode public.link_mode,
  countdown_enabled boolean,
  published_layout jsonb,
  published_at timestamptz,
  music_path text,
  active_until timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select i.id, i.slug, i.link_mode, i.countdown_enabled, i.published_layout, i.published_at,
    i.music_path, i.active_until
  from public.invitations i
  where i.slug = p_slug
    and i.published_layout is not null
    and i.status <> 'archived';
$$;

revoke execute on function public.get_published_invitation(text) from public;
grant execute on function public.get_published_invitation(text) to anon, authenticated;

-- Personal links stop taking answers once the invitation has ended too.
create or replace function public.submit_rsvp(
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
      and private.invitation_is_active(i.active_until)
    returning g.id
  )
  select exists (select 1 from updated);
$$;

create or replace function public.submit_wish(p_access_token text, p_message text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_guest record;
begin
  select g.id, g.invitation_id, i.wishes_moderated into v_guest
  from public.guests g
  join public.invitations i on i.id = g.invitation_id
  where g.access_token = p_access_token
    and i.link_mode = 'per_guest'
    and i.published_layout is not null
    and i.status <> 'archived'
    and private.invitation_is_active(i.active_until);
  if not found then
    return null;
  end if;
  -- At most five wishes per guest keeps a leaked link from flooding the page.
  if (select count(*) from public.guest_wishes w where w.guest_id = v_guest.id) >= 5 then
    raise exception 'Batas ucapan untuk tamu ini sudah tercapai.' using errcode = 'P0001';
  end if;
  insert into public.guest_wishes (invitation_id, guest_id, message, is_published)
  values (v_guest.invitation_id, v_guest.id, btrim(p_message), not v_guest.wishes_moderated);
  return case when v_guest.wishes_moderated then 'pending' else 'published' end;
end;
$$;

-- ---------------------------------------------------------------------------
-- Shared link (Basic): guests answer under the name they type. The answer goes to the
-- guest of that name on the list, or to a new guest marked "isi sendiri".
-- ---------------------------------------------------------------------------
alter table public.guests add column self_registered boolean not null default false;

create function private.shared_link_guest(p_slug text, p_name text)
returns table (guest_id uuid, invitation_id uuid, wishes_moderated boolean)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_invitation record;
  v_name text := regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g');
  v_guest_id uuid;
begin
  select i.id, i.wishes_moderated into v_invitation
  from public.invitations i
  where i.slug = p_slug
    and i.link_mode = 'public'
    and i.published_layout is not null
    and i.status <> 'archived'
    and private.invitation_is_active(i.active_until);
  if not found then
    return;
  end if;
  if char_length(v_name) not between 1 and 120 then
    raise exception 'Nama wajib diisi (maksimal 120 karakter).' using errcode = '22023';
  end if;

  select g.id into v_guest_id
  from public.guests g
  where g.invitation_id = v_invitation.id and lower(g.name) = lower(v_name)
  order by g.created_at
  limit 1;

  if v_guest_id is null then
    -- A shared link can be passed around; cap what strangers can add.
    if (select count(*) from public.guests g
        where g.invitation_id = v_invitation.id and g.self_registered) >= 1000 then
      raise exception 'Batas tamu untuk undangan ini sudah tercapai.' using errcode = 'P0001';
    end if;
    insert into public.guests (invitation_id, name, self_registered)
    values (v_invitation.id, v_name, true)
    returning id into v_guest_id;
  end if;

  return query select v_guest_id, v_invitation.id, v_invitation.wishes_moderated;
end;
$$;

create function public.submit_shared_rsvp(
  p_slug text,
  p_name text,
  p_status public.rsvp_status,
  p_pax smallint,
  p_events text[] default '{}'
)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_guest record;
begin
  select * into v_guest from private.shared_link_guest(p_slug, p_name);
  if not found then
    return false;
  end if;
  update public.guests g
  set
    rsvp_status = p_status,
    rsvp_pax = case when p_status = 'attending' then p_pax end,
    rsvp_events = case
      when p_status = 'attending' then coalesce(p_events[1:10], '{}')
      else '{}'
    end,
    rsvp_at = now()
  where g.id = v_guest.guest_id;
  return true;
end;
$$;

create function public.submit_shared_wish(p_slug text, p_name text, p_message text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_guest record;
begin
  select * into v_guest from private.shared_link_guest(p_slug, p_name);
  if not found then
    return null;
  end if;
  if (select count(*) from public.guest_wishes w where w.guest_id = v_guest.guest_id) >= 5 then
    raise exception 'Batas ucapan untuk tamu ini sudah tercapai.' using errcode = 'P0001';
  end if;
  insert into public.guest_wishes (invitation_id, guest_id, message, is_published)
  values (v_guest.invitation_id, v_guest.guest_id, btrim(p_message), not v_guest.wishes_moderated);
  return case when v_guest.wishes_moderated then 'pending' else 'published' end;
end;
$$;

revoke execute on function private.shared_link_guest(text, text) from public;
revoke execute on function public.submit_shared_rsvp(text, text, public.rsvp_status, smallint, text[]) from public;
revoke execute on function public.submit_shared_wish(text, text, text) from public;
grant execute on function public.submit_shared_rsvp(text, text, public.rsvp_status, smallint, text[]) to anon, authenticated;
grant execute on function public.submit_shared_wish(text, text, text) to anon, authenticated;
