-- submit_wish() now says whether the wish is shown right away ('published') or waits for
-- the couple's review ('pending'), so the guest is told; null for an unknown link.

drop function public.submit_wish(text, text);

create function public.submit_wish(p_access_token text, p_message text)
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
    and i.status <> 'archived';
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

revoke execute on function public.submit_wish(text, text) from public;
grant execute on function public.submit_wish(text, text) to anon, authenticated;
