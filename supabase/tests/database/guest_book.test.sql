-- Run with `pnpm db:test`. Everything runs in a transaction and is rolled back.
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000d0', 'admin-book@test.local'),
  ('00000000-0000-0000-0000-0000000000d1', 'owner-book@test.local'),
  ('00000000-0000-0000-0000-0000000000d2', 'other-book@test.local');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000d0';

insert into public.packages (id, code, name, invitation_kind, link_mode, blast_quota, price_idr)
values ('10000000-0000-0000-0000-0000000000d1', 'test_book', 'Uji', 'custom', 'per_guest', 0, 0);
insert into public.orders (id, customer_id, package_id, total_blast_quota, total_price_idr, created_by)
values ('20000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000d1',
  '10000000-0000-0000-0000-0000000000d1', 0, 0, '00000000-0000-0000-0000-0000000000d0');
insert into public.invitations (id, order_id, owner_id, slug, link_mode, published_layout, published_at)
values ('30000000-0000-0000-0000-0000000000d1', '20000000-0000-0000-0000-0000000000d1',
  '00000000-0000-0000-0000-0000000000d1', 'uji-buku-tamu', 'per_guest', '{}', now());

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d0","role":"authenticated"}', true);

insert into public.guests (invitation_id, name, group_name, category, email) values
  ('30000000-0000-0000-0000-0000000000d1', 'Budi', 'Keluarga', 'vip', 'budi@contoh.id'),
  ('30000000-0000-0000-0000-0000000000d1', 'Sari', 'Keluarga', 'regular', null);
-- Known tokens for the personal-link checks below (normally generated).
reset role;
update public.guests set access_token = 'UjiBukuTamuToken000001' where name = 'Budi' and invitation_id = '30000000-0000-0000-0000-0000000000d1';
update public.guests set access_token = 'UjiBukuTamuToken000002' where name = 'Sari' and invitation_id = '30000000-0000-0000-0000-0000000000d1';
set local role authenticated;
select is(
  (select count(*)::int from public.guest_groups where invitation_id = '30000000-0000-0000-0000-0000000000d1'),
  1,
  'adding guests with a new group creates the group once'
);
select throws_ok(
  $$ insert into public.guests (invitation_id, name, email) values
     ('30000000-0000-0000-0000-0000000000d1', 'X', 'bukan-email') $$,
  '23514', null, 'an email must look like one'
);

update public.guest_groups set name = 'Keluarga Besar', event_titles = array['Resepsi']
where invitation_id = '30000000-0000-0000-0000-0000000000d1' and name = 'Keluarga';
select is(
  (select count(*)::int from public.guests
   where invitation_id = '30000000-0000-0000-0000-0000000000d1' and group_name = 'Keluarga Besar'),
  2,
  'renaming a group renames it on its guests'
);

-- Manual RSVP by the team.
update public.guests set rsvp_status = 'attending', rsvp_pax = 3, rsvp_events = array['Resepsi'], rsvp_at = now()
where access_token = 'UjiBukuTamuToken000001';
select results_eq(
  $$ select group_name, guest_count, attending, not_attending
     from public.list_guest_groups('30000000-0000-0000-0000-0000000000d1') $$,
  $$ values ('Keluarga Besar', 2, 1, 0) $$,
  'groups come with their size and answers'
);
select throws_ok(
  $$ update public.guests set rsvp_status = 'attending', rsvp_pax = null, rsvp_at = now()
     where access_token = 'UjiBukuTamuToken000002' $$,
  '23514', null, 'an attending answer needs a head count'
);

-- Sesi acara: the guest's own choice wins over the group's.
update public.guests set event_titles = array['Akad', 'Resepsi'] where access_token = 'UjiBukuTamuToken000002';
reset role;
set local role anon;
select is(
  (select event_titles from public.get_invitation_guest('uji-buku-tamu', 'UjiBukuTamuToken000001')),
  array['Resepsi'],
  'a guest follows their group''s events'
);
select is(
  (select event_titles from public.get_invitation_guest('uji-buku-tamu', 'UjiBukuTamuToken000002')),
  array['Akad', 'Resepsi'],
  'a guest''s own events override the group'
);
select throws_ok(
  $$ select count(*) from public.guest_groups $$,
  '42501', null, 'visitors cannot read groups'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d2","role":"authenticated"}', true);
select is(
  (select count(*)::int from public.guest_groups where invitation_id = '30000000-0000-0000-0000-0000000000d1'),
  0,
  'other customers do not see the groups'
);

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d1","role":"authenticated"}', true);
insert into public.guest_groups (invitation_id, name) values ('30000000-0000-0000-0000-0000000000d1', 'Teman Kantor');
select is(
  (select guest_count from public.list_guest_groups('30000000-0000-0000-0000-0000000000d1') where group_name = 'Teman Kantor'),
  0,
  'an empty group is listed'
);

delete from public.guest_groups where name = 'Keluarga Besar';
select is(
  (select count(*)::int from public.guests where invitation_id = '30000000-0000-0000-0000-0000000000d1' and group_name is null),
  2,
  'deleting a group keeps its guests, without a group'
);
select is(
  (select event_titles from public.get_invitation_guest('uji-buku-tamu', 'UjiBukuTamuToken000001')),
  null::text[],
  'without a group the guest sees every event'
);

select * from finish();
rollback;
