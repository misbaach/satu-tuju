-- Saving a schedule is an upsert (insert ... on conflict do update), which also sets the
-- conflict columns; the team's role needs update on them too. RLS still limits it to admins.
grant update (invitation_id, guest_id, kind) on public.scheduled_messages to authenticated;
