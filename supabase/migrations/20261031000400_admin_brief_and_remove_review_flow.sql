-- The team now enters the customer's data from the admin console. Customers no longer send
-- the brief, review the invitation, or publish it.

create function public.save_invitation_brief(p_invitation_id uuid, p_brief jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select private.is_admin()) then
    raise exception 'Hanya admin yang dapat mengisi data undangan.' using errcode = '42501';
  end if;

  update public.invitations
  set
    brief = p_brief,
    brief_submitted_at = now(),
    production_status = case
      when production_status = 'awaiting_brief' then 'in_production'::public.invitation_production
      else production_status
    end,
    updated_at = now()
  where id = p_invitation_id
    and status <> 'archived';

  if not found then
    raise exception 'Undangan tidak ditemukan.' using errcode = 'P0002';
  end if;
end;
$$;

revoke execute on function public.save_invitation_brief(uuid, jsonb) from public, anon;
grant execute on function public.save_invitation_brief(uuid, jsonb) to authenticated;

drop function if exists public.save_invitation_brief_draft(uuid, jsonb);
drop function if exists public.submit_invitation_brief(uuid, jsonb);
drop function if exists public.request_invitation_review(uuid);
drop function if exists public.respond_invitation_review(uuid, boolean, text);

-- The approval bypass is gone: content and publishing stay admin-only.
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
     or new.theme_id is distinct from old.theme_id then
    raise exception 'Isi undangan dikerjakan oleh tim kami.' using errcode = '42501';
  end if;
  return new;
end;
$$;
