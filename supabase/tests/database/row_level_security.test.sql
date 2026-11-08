-- Run with `pnpm db:test`. Everything runs in a transaction and is rolled back.
begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

-- ---------------------------------------------------------------------------
-- Fixtures (as the postgres superuser)
-- ---------------------------------------------------------------------------
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@test.local', '{"full_name":"Admin"}'),
  ('00000000-0000-0000-0000-0000000000a1', 'a@test.local', '{"full_name":"Customer A"}'),
  ('00000000-0000-0000-0000-0000000000b1', 'b@test.local', '{"name":"Customer B"}');

update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-00000000000a';

insert into public.packages (id, code, name, invitation_kind, link_mode, blast_quota, price_idr)
values ('10000000-0000-0000-0000-000000000001', 'test_premium', 'Test', 'custom', 'per_guest', 200, 0);

insert into public.orders (id, customer_id, package_id, total_blast_quota, total_price_idr, created_by) values
  ('20000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a1',
    '10000000-0000-0000-0000-000000000001', 200, 0, '00000000-0000-0000-0000-00000000000a'),
  ('20000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000b1',
    '10000000-0000-0000-0000-000000000001', 200, 0, '00000000-0000-0000-0000-00000000000a'),
  -- second order for A with no invitation yet
  ('20000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-0000000000a1',
    '10000000-0000-0000-0000-000000000001', 200, 0, '00000000-0000-0000-0000-00000000000a');

insert into public.invitations (id, order_id, owner_id, slug, link_mode, published_layout, published_at) values
  ('30000000-0000-0000-0000-0000000000a1', '20000000-0000-0000-0000-0000000000a1',
    '00000000-0000-0000-0000-0000000000a1', 'andi-dan-ani', 'per_guest', '{}', now()),
  ('30000000-0000-0000-0000-0000000000b1', '20000000-0000-0000-0000-0000000000b1',
    '00000000-0000-0000-0000-0000000000b1', 'budi-dan-bela', 'per_guest', '{}', now());

insert into public.guests (invitation_id, name, phone_number, access_token) values
  ('30000000-0000-0000-0000-0000000000a1', 'Tamu A', '6281111111111', 'token-guest-a'),
  ('30000000-0000-0000-0000-0000000000b1', 'Tamu B', '6282222222222', 'token-guest-b');

-- ---------------------------------------------------------------------------
-- Schema invariants
-- ---------------------------------------------------------------------------
select is(
  (select full_name from public.profiles where id = '00000000-0000-0000-0000-0000000000b1'),
  'Customer B',
  'signup creates a profile, reading the name from OAuth metadata'
);

select is(
  (select role::text from public.profiles where id = '00000000-0000-0000-0000-0000000000a1'),
  'customer',
  'new users default to the customer role'
);

select throws_ok(
  $$ insert into public.invitations (order_id, owner_id, slug, link_mode)
     values ('20000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-0000000000b1',
             'salah-pemilik', 'public') $$,
  '23503', null,
  'an invitation owner must be the customer of its order'
);

select throws_ok(
  $$ insert into public.order_addons (order_id, type, blast_amount, price_idr)
     values ('20000000-0000-0000-0000-0000000000a1', 'blast_quota', 150, 0) $$,
  '23514', null,
  'blast add-ons must be a multiple of 100'
);

select matches(
  private.generate_access_token(),
  '^[A-Za-z0-9_-]{22}$',
  'generated access tokens are 22 URL-safe characters'
);

-- ---------------------------------------------------------------------------
-- Customer A
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);

select results_eq(
  'select name from public.guests',
  $$ values ('Tamu A') $$,
  'a customer sees only the guests of their own invitation'
);

select is_empty(
  $$ select 1 from public.invitations where slug = 'budi-dan-bela' $$,
  'a customer cannot read another customer''s invitation'
);

select throws_ok(
  $$ update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000a1' $$,
  '42501', null,
  'a customer cannot promote themselves to admin'
);

select throws_ok(
  $$ insert into public.guests (invitation_id, name, access_token)
     values ('30000000-0000-0000-0000-0000000000a1', 'Palsu', 'chosen-token') $$,
  '42501', null,
  'a customer cannot choose a guest access token'
);

select throws_ok(
  $$ insert into public.guests (invitation_id, name)
     values ('30000000-0000-0000-0000-0000000000b1', 'Penyusup') $$,
  '42501', null,
  'a customer cannot add guests to another customer''s invitation'
);

select throws_ok(
  $$ insert into public.blast_logs (invitation_id, status, provider)
     values ('30000000-0000-0000-0000-0000000000a1', 'sent', 'manual') $$,
  '42501', null,
  'a customer cannot write blast logs (quota is consumed server-side only)'
);

select throws_ok(
  $$ insert into public.orders (customer_id, package_id, total_blast_quota, total_price_idr, created_by)
     values ('00000000-0000-0000-0000-0000000000a1', '10000000-0000-0000-0000-000000000001',
             9999, 0, '00000000-0000-0000-0000-0000000000a1') $$,
  '42501', null,
  'a customer cannot create orders'
);

-- ---------------------------------------------------------------------------
-- Anonymous visitor (guest opening a link)
-- ---------------------------------------------------------------------------
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select is_empty(
  'select 1 from public.guests',
  'anon cannot read the guest table'
);

select results_eq(
  $$ select guest_name from public.get_invitation_guest('andi-dan-ani', 'token-guest-a') $$,
  $$ values ('Tamu A') $$,
  'a valid token shows its own guest name'
);

select is_empty(
  $$ select 1 from public.get_invitation_guest('andi-dan-ani', 'token-guest-b') $$,
  'a token from another invitation is rejected'
);

select public.record_guest_open('token-guest-a');
select public.record_guest_open('token-guest-a');
reset role;

select is(
  (select open_count from public.guests where access_token = 'token-guest-a'),
  2,
  'a guest link can be opened repeatedly and each open is counted'
);

select * from finish();
rollback;
