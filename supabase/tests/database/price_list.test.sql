-- Run with `pnpm db:test`. Everything runs in a transaction and is rolled back.
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

select results_eq(
  $$ select code from public.packages where is_active order by sort_order $$,
  $$ values ('basic'), ('basic_full_motion'), ('medium_standard'), ('medium_full_motion'), ('pro') $$,
  'the price list offers Basic (2), Medium (2) and Pro'
);

select results_eq(
  $$ select code, price_idr, price_max_idr, price_from, self_checkout, max_photos, active_months, blast_quota
     from public.packages where code in ('basic', 'medium_standard', 'pro') order by sort_order $$,
  $$ values
       ('basic', 125000::bigint, null::bigint, false, true, 10::smallint, 3::smallint, 0),
       ('medium_standard', 450000::bigint, 550000::bigint, false, false, 15::smallint, 6::smallint, 100),
       ('pro', 750000::bigint, null::bigint, true, false, 20::smallint, 12::smallint, 150) $$,
  'prices, photo limits, masa aktif and WhatsApp quota follow the price list'
);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000e1', 'pembeli-harga@test.local');

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000000e1", "role": "authenticated"}';

select isnt(
  public.create_own_order((select id from public.packages where code = 'basic_full_motion')),
  null,
  'a customer orders Basic Full Motion themselves'
);

select throws_ok(
  $$ select public.create_own_order((select id from public.packages where code = 'medium_standard')) $$,
  'P0002', null,
  'Medium is ordered through the admin, not self-checkout'
);

select throws_ok(
  $$ select public.create_own_order((select id from public.packages where code = 'pro')) $$,
  'P0002', null,
  'Pro is ordered through the admin, not self-checkout'
);

select * from finish();
rollback;
