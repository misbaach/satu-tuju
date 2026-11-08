-- "Terkirim" has one source of truth: invitation_sent_at.
update public.guests
set invitation_sent_at = updated_at
where delivery_status = 'sent' and invitation_sent_at is null;

alter table public.guests drop column delivery_status;

-- The unique (invitation_id, name) constraint already indexes these columns.
drop index if exists public.guest_groups_invitation_idx;
