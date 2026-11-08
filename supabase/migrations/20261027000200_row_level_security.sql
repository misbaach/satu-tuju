-- Row Level Security: customers see only their own data, admins see everything.
-- Column grants restrict which fields a signed-in user may write, so system-managed
-- fields (role, access tokens, open counters, delivery status) cannot be forged.
-- Guests and invitations are never readable by anon; public pages use the
-- functions in 20261027000300_public_invitation_access.sql.

alter table public.profiles enable row level security;
alter table public.packages enable row level security;
alter table public.orders enable row level security;
alter table public.order_addons enable row level security;
alter table public.library_items enable row level security;
alter table public.invitations enable row level security;
alter table public.guests enable row level security;
alter table public.blast_logs enable row level security;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create policy "profiles: read own or admin" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));

create policy "profiles: update own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (full_name, phone_number) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- packages (public catalogue, admin-managed)
-- ---------------------------------------------------------------------------
create policy "packages: read active or admin" on public.packages
  for select to anon, authenticated
  using (is_active or (select private.is_admin()));

create policy "packages: admin insert" on public.packages
  for insert to authenticated with check ((select private.is_admin()));
create policy "packages: admin update" on public.packages
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "packages: admin delete" on public.packages
  for delete to authenticated using ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- orders & order_addons (admin writes, customer reads own)
-- ---------------------------------------------------------------------------
create policy "orders: read own or admin" on public.orders
  for select to authenticated
  using (customer_id = (select auth.uid()) or (select private.is_admin()));

create policy "orders: admin insert" on public.orders
  for insert to authenticated with check ((select private.is_admin()));
create policy "orders: admin update" on public.orders
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "orders: admin delete" on public.orders
  for delete to authenticated using ((select private.is_admin()));

create policy "order_addons: read own or admin" on public.order_addons
  for select to authenticated
  using (
    (select private.is_admin())
    or order_id in (select id from public.orders where customer_id = (select auth.uid()))
  );

create policy "order_addons: admin insert" on public.order_addons
  for insert to authenticated with check ((select private.is_admin()));
create policy "order_addons: admin update" on public.order_addons
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "order_addons: admin delete" on public.order_addons
  for delete to authenticated using ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- library_items (gallery & editor read active items, admin manages)
-- ---------------------------------------------------------------------------
create policy "library_items: read available or admin" on public.library_items
  for select to anon, authenticated
  using ((is_active and available_to_customers) or (select private.is_admin()));

create policy "library_items: admin insert" on public.library_items
  for insert to authenticated with check ((select private.is_admin()));
create policy "library_items: admin update" on public.library_items
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "library_items: admin delete" on public.library_items
  for delete to authenticated using ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- invitations (created by admin with the order, edited by owner or admin)
-- ---------------------------------------------------------------------------
create policy "invitations: read own or admin" on public.invitations
  for select to authenticated
  using (owner_id = (select auth.uid()) or (select private.is_admin()));

create policy "invitations: admin insert" on public.invitations
  for insert to authenticated with check ((select private.is_admin()));

create policy "invitations: update own or admin" on public.invitations
  for update to authenticated
  using (owner_id = (select auth.uid()) or (select private.is_admin()))
  with check (owner_id = (select auth.uid()) or (select private.is_admin()));

create policy "invitations: admin delete" on public.invitations
  for delete to authenticated using ((select private.is_admin()));

revoke update on public.invitations from anon, authenticated;
grant update (
  slug,
  theme_id,
  event_name,
  event_date,
  event_time,
  event_location,
  greeting_text,
  countdown_enabled,
  cover_photo_path,
  draft_layout,
  published_layout,
  published_at,
  status
) on public.invitations to authenticated;

-- ---------------------------------------------------------------------------
-- guests (managed by the invitation owner or admin)
-- ---------------------------------------------------------------------------
create policy "guests: read own or admin" on public.guests
  for select to authenticated
  using (
    (select private.is_admin())
    or invitation_id in (select id from public.invitations where owner_id = (select auth.uid()))
  );

create policy "guests: insert own or admin" on public.guests
  for insert to authenticated
  with check (
    (select private.is_admin())
    or invitation_id in (select id from public.invitations where owner_id = (select auth.uid()))
  );

create policy "guests: update own or admin" on public.guests
  for update to authenticated
  using (
    (select private.is_admin())
    or invitation_id in (select id from public.invitations where owner_id = (select auth.uid()))
  )
  with check (
    (select private.is_admin())
    or invitation_id in (select id from public.invitations where owner_id = (select auth.uid()))
  );

create policy "guests: delete own or admin" on public.guests
  for delete to authenticated
  using (
    (select private.is_admin())
    or invitation_id in (select id from public.invitations where owner_id = (select auth.uid()))
  );

revoke insert, update on public.guests from anon, authenticated;
grant insert (invitation_id, name, phone_number, group_name) on public.guests to authenticated;
grant update (name, phone_number, group_name) on public.guests to authenticated;

-- ---------------------------------------------------------------------------
-- blast_logs (read-only for users; written only by the blast use case on the server)
-- ---------------------------------------------------------------------------
create policy "blast_logs: read own or admin" on public.blast_logs
  for select to authenticated
  using (
    (select private.is_admin())
    or invitation_id in (select id from public.invitations where owner_id = (select auth.uid()))
  );

revoke insert, update, delete on public.blast_logs from anon, authenticated;
