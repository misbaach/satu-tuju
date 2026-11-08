-- "Ucapan Pernikahan": the customer can review wishes before guests see them.
-- With "Setiap ucapan ditinjau" on, new wishes wait (not published) until the customer
-- shows them; deleting stays as before (owner or admin).

alter table public.invitations
  add column wishes_moderated boolean not null default false;
grant update (wishes_moderated) on public.invitations to authenticated;

alter table public.guest_wishes
  add column is_published boolean not null default true;

create policy "guest_wishes: publish own or admin" on public.guest_wishes
  for update to authenticated
  using (
    (select private.is_admin())
    or invitation_id in (select id from public.invitations where owner_id = (select auth.uid()))
  )
  with check (
    (select private.is_admin())
    or invitation_id in (select id from public.invitations where owner_id = (select auth.uid()))
  );
grant update (is_published) on public.guest_wishes to authenticated;

-- Same as before, but a moderated invitation keeps the wish back for review.
create or replace function public.submit_wish(p_access_token text, p_message text)
returns boolean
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
    and i.status <> 'archived';
  if not found then
    return false;
  end if;
  if (select count(*) from public.guest_wishes w where w.guest_id = v_guest.id) >= 5 then
    raise exception 'Batas ucapan untuk tamu ini sudah tercapai.' using errcode = 'P0001';
  end if;
  insert into public.guest_wishes (invitation_id, guest_id, message, is_published)
  values (v_guest.invitation_id, v_guest.id, btrim(p_message), not v_guest.wishes_moderated);
  return true;
end;
$$;

-- Only published wishes are shown on the invitation.
create or replace function public.list_invitation_wishes(p_invitation_id uuid)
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
    and w.is_published
    and i.published_layout is not null
    and i.status <> 'archived'
  order by w.created_at desc
  limit 100;
$$;
