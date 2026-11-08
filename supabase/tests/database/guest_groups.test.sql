-- Run with `pnpm db:test`. Everything runs in a transaction and is rolled back.
begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000aa', 'admin-guest@test.local'),
  ('00000000-0000-0000-0000-0000000000a1', 'owner-guest@test.local'),
  ('00000000-0000-0000-0000-0000000000b1', 'other-guest@test.local');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000aa';

insert into public.packages (id, code, name, invitation_kind, link_mode, blast_quota, price_idr)
values ('10000000-0000-0000-0000-0000000000c1', 'test_groups', 'Test', 'static', 'public', 0, 0);
insert into public.orders (id, customer_id, package_id, total_blast_quota, total_price_idr, created_by)
values ('20000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000a1',
  '10000000-0000-0000-0000-0000000000c1', 0, 0, '00000000-0000-0000-0000-0000000000aa');
insert into public.invitations (id, order_id, owner_id, slug, link_mode)
values ('30000000-0000-0000-0000-0000000000c1', '20000000-0000-0000-0000-0000000000c1',
  '00000000-0000-0000-0000-0000000000a1', 'uji-grup', 'public');
insert into public.guests (invitation_id, name, group_name) values
  ('30000000-0000-0000-0000-0000000000c1', 'A', 'Keluarga Pria'),
  ('30000000-0000-0000-0000-0000000000c1', 'B', 'Keluarga Pria'),
  ('30000000-0000-0000-0000-0000000000c1', 'C', 'Teman Kerja'),
  ('30000000-0000-0000-0000-0000000000c1', 'D', null);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);

select results_eq(
  $$ select group_name, guest_count from public.list_guest_groups('30000000-0000-0000-0000-0000000000c1') $$,
  $$ values ('Keluarga Pria', 2), ('Teman Kerja', 1) $$,
  'the owner sees each group with its size, ungrouped guests excluded'
);

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select is_empty(
  $$ select 1 from public.list_guest_groups('30000000-0000-0000-0000-0000000000c1') $$,
  'another customer learns nothing about the guest list'
);

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000aa","role":"authenticated"}', true);
select is(
  (select count(*)::integer from public.list_guest_groups('30000000-0000-0000-0000-0000000000c1')),
  2,
  'admins can see the groups to tidy up the data'
);

select * from finish();
rollback;
