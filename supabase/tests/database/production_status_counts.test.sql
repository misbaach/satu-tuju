-- Run with `pnpm db:test`. Everything runs in a transaction and is rolled back.
begin;
create extension if not exists pgtap with schema extensions;
select plan(2);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000e1', 'counts@test.local');
insert into public.packages (id, code, name, invitation_kind, link_mode, blast_quota, price_idr)
values ('10000000-0000-0000-0000-0000000000e1', 'test_counts', 'Uji Hitung', 'custom', 'per_guest', 0, 100000);
insert into public.orders (id, customer_id, package_id, total_blast_quota, total_price_idr, created_by, status)
values ('20000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000e1',
        '10000000-0000-0000-0000-0000000000e1', 0, 100000, '00000000-0000-0000-0000-0000000000e1', 'paid');
insert into public.invitations (id, order_id, owner_id, slug, link_mode, production_status, status)
values ('30000000-0000-0000-0000-0000000000e1', '20000000-0000-0000-0000-0000000000e1',
        '00000000-0000-0000-0000-0000000000e1', 'uji-hitung-arsip', 'per_guest', 'approved', 'archived');

select results_eq(
  $$ select status::text, total from public.production_status_counts() order by status $$,
  $$ select production_status::text, count(*)::bigint
     from public.invitations where status <> 'archived'
     group by production_status order by production_status $$,
  'the counts match the non-archived invitations'
);

select isnt(
  (select total from public.production_status_counts() where status = 'approved'),
  (select count(*)::bigint from public.invitations where production_status = 'approved'),
  'archived invitations are left out'
);

select * from finish();
rollback;
