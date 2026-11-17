-- Least privilege for customers on their own invitation. Besides the content (layout,
-- theme, publishing), the status and the countdown are set by the team too; the app never
-- changes them on a customer's behalf. A customer still changes what is theirs: their
-- link (slug), the message they send (share_message) and wish moderation.
create or replace function private.guard_customer_invitation_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select private.is_admin()) then
    return new;
  end if;
  if new.draft_layout is distinct from old.draft_layout
     or new.published_layout is distinct from old.published_layout
     or new.published_at is distinct from old.published_at
     or new.theme_id is distinct from old.theme_id
     or new.status is distinct from old.status
     or new.countdown_enabled is distinct from old.countdown_enabled then
    raise exception 'Isi undangan dikerjakan oleh tim kami.' using errcode = '42501';
  end if;
  return new;
end;
$$;
