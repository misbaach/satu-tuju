-- The team fills in "Data undangan" from what the customer sends over WhatsApp; customers
-- no longer save it themselves. Customers only write their own guest list, and only on
-- Basic (shared-link) invitations, where they send the invitations themselves. Medium and
-- Pro guest lists are kept by the team.

drop function if exists public.save_my_invitation_brief(uuid, jsonb);

drop policy "guests: insert own or admin" on public.guests;
drop policy "guests: update own or admin" on public.guests;
drop policy "guests: delete own or admin" on public.guests;

create policy "guests: insert own basic or admin" on public.guests
for insert to authenticated
with check (
  (select private.is_admin())
  or invitation_id in (
    select id from public.invitations
    where owner_id = (select auth.uid()) and link_mode = 'public'
  )
);

create policy "guests: update own basic or admin" on public.guests
for update to authenticated
using (
  (select private.is_admin())
  or invitation_id in (
    select id from public.invitations
    where owner_id = (select auth.uid()) and link_mode = 'public'
  )
)
with check (
  (select private.is_admin())
  or invitation_id in (
    select id from public.invitations
    where owner_id = (select auth.uid()) and link_mode = 'public'
  )
);

create policy "guests: delete own basic or admin" on public.guests
for delete to authenticated
using (
  (select private.is_admin())
  or invitation_id in (
    select id from public.invitations
    where owner_id = (select auth.uid()) and link_mode = 'public'
  )
);
