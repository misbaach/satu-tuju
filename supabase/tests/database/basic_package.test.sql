-- Run with `pnpm db:test`. Everything runs in a transaction and is rolled back.
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000b0', 'admin-basic@test.local'),
  ('00000000-0000-0000-0000-0000000000b1', 'owner-basic@test.local');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000b0';

insert into public.packages (id, code, name, invitation_kind, link_mode, blast_quota, price_idr, active_months, max_photos)
values ('10000000-0000-0000-0000-0000000000b1', 'test_basic3', 'Uji Basic', 'static', 'public', 0, 0, 3, 9);
insert into public.orders (id, customer_id, package_id, total_blast_quota, total_price_idr, created_by, verified_by, verified_at)
values ('20000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000b1',
  '10000000-0000-0000-0000-0000000000b1', 0, 0, '00000000-0000-0000-0000-0000000000b0',
  '00000000-0000-0000-0000-0000000000b0', '2026-11-01 10:00:00+07');
insert into public.invitations (id, order_id, owner_id, slug, link_mode, published_layout, published_at)
values ('30000000-0000-0000-0000-0000000000b1', '20000000-0000-0000-0000-0000000000b1',
  '00000000-0000-0000-0000-0000000000b1', 'uji-basic-umum', 'public', '{}', now());
insert into public.guests (invitation_id, name) values
  ('30000000-0000-0000-0000-0000000000b1', 'Budi Santoso');

select is(
  (select active_until from public.invitations where id = '30000000-0000-0000-0000-0000000000b1'),
  '2027-02-01 10:00:00+07'::timestamptz,
  'masa aktif is three months from the payment being verified'
);

set local role anon;

select ok(
  public.submit_shared_rsvp('uji-basic-umum', '  budi   santoso ', 'attending', 2::smallint, array['Resepsi']),
  'a guest on the shared link answers under their name'
);
reset role;
select results_eq(
  $$ select name, rsvp_status, rsvp_pax, self_registered from public.guests
     where invitation_id = '30000000-0000-0000-0000-0000000000b1' $$,
  $$ values ('Budi Santoso', 'attending'::public.rsvp_status, 2::smallint, false) $$,
  'the answer goes to the guest of that name on the list'
);
set local role anon;

select ok(
  public.submit_shared_rsvp('uji-basic-umum', 'Sari', 'not_attending', 3::smallint),
  'an unknown name is welcome too'
);
reset role;
select results_eq(
  $$ select rsvp_status, rsvp_pax, self_registered from public.guests
     where invitation_id = '30000000-0000-0000-0000-0000000000b1' and name = 'Sari' $$,
  $$ values ('not_attending'::public.rsvp_status, null::smallint, true) $$,
  'they are added to the guest list, marked as filled in by themselves'
);
set local role anon;

select is(
  public.submit_shared_wish('uji-basic-umum', 'Sari', 'Selamat menempuh hidup baru'),
  'published',
  'a guest on the shared link sends a wish'
);
select results_eq(
  $$ select guest_name, message from public.list_invitation_wishes('30000000-0000-0000-0000-0000000000b1') $$,
  $$ values ('Sari', 'Selamat menempuh hidup baru') $$,
  'the wish shows with the name they typed'
);
select throws_ok(
  $$ select public.submit_shared_rsvp('uji-basic-umum', '   ', 'attending', 1::smallint) $$,
  '22023', null, 'a name is required'
);

reset role;
update public.invitations set active_until = now() - interval '1 day'
where id = '30000000-0000-0000-0000-0000000000b1';
set local role anon;
select ok(
  not public.submit_shared_rsvp('uji-basic-umum', 'Budi Santoso', 'attending', 1::smallint),
  'an invitation past its masa aktif takes no more answers'
);
select is(
  (select active_until < now() from public.get_published_invitation('uji-basic-umum')),
  true,
  'the page learns the invitation has ended'
);

select * from finish();
rollback;
