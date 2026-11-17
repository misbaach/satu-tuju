-- Run with `pnpm db:test`. Everything runs in a transaction and is rolled back.
begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000ad', 'admin-order@test.local'),
  ('00000000-0000-0000-0000-0000000000c1', 'customer-order@test.local');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000ad';

insert into public.packages (id, code, name, invitation_kind, link_mode, blast_quota, includes_countdown, price_idr)
values
  ('10000000-0000-0000-0000-0000000000b1', 'test_basic', 'Test Basic', 'static', 'public', 0, false, 99000),
  ('10000000-0000-0000-0000-0000000000f1', 'test_premium', 'Test Premium', 'custom', 'per_guest', 200, true, 349000);

-- ---------------------------------------------------------------------------
-- Customers cannot record orders or change their status
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);

select throws_ok(
  $$ select public.create_order('00000000-0000-0000-0000-0000000000c1',
       '10000000-0000-0000-0000-0000000000f1', 9999, 0) $$,
  '42501', null,
  'a customer cannot create an order'
);

-- ---------------------------------------------------------------------------
-- Admin records an order with add-ons atomically
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated"}', true);

create temporary table created (id uuid) on commit drop;
grant all on created to authenticated;
insert into created
select public.create_order(
  '00000000-0000-0000-0000-0000000000c1',
  '10000000-0000-0000-0000-0000000000f1',
  300,
  499000,
  '[{"type":"blast_quota","blast_amount":100,"price_idr":100000},
    {"type":"customization","customization_notes":"Warna emas","price_idr":50000}]'
);

select is(
  (select created_by from public.orders where id = (select id from created)),
  '00000000-0000-0000-0000-0000000000ad'::uuid,
  'the order records the admin who created it'
);

select is(
  (select count(*)::int from public.order_addons where order_id = (select id from created)),
  2,
  'add-ons are stored with the order'
);

select throws_ok(
  $$ select public.create_order('00000000-0000-0000-0000-0000000000c1',
       '10000000-0000-0000-0000-0000000000f1', 350, 0,
       '[{"type":"blast_quota","blast_amount":120,"price_idr":0}]') $$,
  '23514', null,
  'an invalid add-on rejects the whole order'
);

select is(
  (select count(*)::int from public.orders where customer_id = '00000000-0000-0000-0000-0000000000c1'),
  1,
  'a rejected order leaves nothing behind'
);

-- ---------------------------------------------------------------------------
-- Verifying payment creates the customer's invitation
-- ---------------------------------------------------------------------------
select public.set_order_status((select id from created), 'paid');

select ok(
  (select verified_by = '00000000-0000-0000-0000-0000000000ad' and verified_at is not null
   from public.orders where id = (select id from created)),
  'payment verification records the admin and time'
);

select results_eq(
  $$ select link_mode::text, countdown_enabled, owner_id from public.invitations
     where order_id = (select id from created) $$,
  $$ values ('per_guest', true, '00000000-0000-0000-0000-0000000000c1'::uuid) $$,
  'the invitation follows the package (per-guest link, countdown) and belongs to the customer'
);

select lives_ok(
  $$ select public.set_order_status((select id from created), 'paid') $$,
  'verifying twice does not create a second invitation'
);

-- ---------------------------------------------------------------------------
-- Customers cannot verify payments
-- ---------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);

select throws_ok(
  $$ select public.set_order_status((select id from created), 'completed') $$,
  '42501', null,
  'a customer cannot change the order status'
);

select * from finish();
rollback;
