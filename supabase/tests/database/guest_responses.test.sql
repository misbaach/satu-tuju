-- Run with `pnpm db:test`. Everything runs in a transaction and is rolled back.
begin;
create extension if not exists pgtap with schema extensions;
select plan(21);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000ac', 'admin-resp@test.local'),
  ('00000000-0000-0000-0000-0000000000a3', 'owner-resp@test.local');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000ac';

insert into public.packages (id, code, name, invitation_kind, link_mode, blast_quota, price_idr) values
  ('10000000-0000-0000-0000-0000000000e1', 'test_resp', 'Uji', 'custom', 'per_guest', 0, 0),
  ('10000000-0000-0000-0000-0000000000e2', 'test_resp_basic', 'Uji Basic', 'static', 'public', 0, 0);
insert into public.orders (id, customer_id, package_id, total_blast_quota, total_price_idr, created_by) values
  ('20000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000a3',
   '10000000-0000-0000-0000-0000000000e1', 0, 0, '00000000-0000-0000-0000-0000000000ac'),
  ('20000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000000a3',
   '10000000-0000-0000-0000-0000000000e2', 0, 0, '00000000-0000-0000-0000-0000000000ac');
insert into public.invitations (id, order_id, owner_id, slug, link_mode, published_layout, published_at) values
  ('30000000-0000-0000-0000-0000000000e1', '20000000-0000-0000-0000-0000000000e1',
   '00000000-0000-0000-0000-0000000000a3', 'uji-respons', 'per_guest', '{}', now()),
  ('30000000-0000-0000-0000-0000000000e2', '20000000-0000-0000-0000-0000000000e2',
   '00000000-0000-0000-0000-0000000000a3', 'uji-respons-umum', 'public', '{}', now());
insert into public.guests (invitation_id, name, access_token) values
  ('30000000-0000-0000-0000-0000000000e1', 'Budi', 'UjiResponsToken0000001'),
  ('30000000-0000-0000-0000-0000000000e2', 'Sari', 'UjiResponsToken0000002');

set local role anon;

select ok(
  public.submit_rsvp('UjiResponsToken0000001', 'attending', 2::smallint),
  'a guest with a personal link can RSVP'
);
select results_eq(
  $$ select guest_name, rsvp_status, rsvp_pax from public.get_invitation_guest('uji-respons', 'UjiResponsToken0000001') $$,
  $$ values ('Budi', 'attending'::public.rsvp_status, 2::smallint) $$,
  'the guest sees their own answer'
);
select ok(
  public.submit_rsvp('UjiResponsToken0000001', 'not_attending', 3::smallint),
  'the guest can change their answer'
);
select is(
  (select rsvp_pax from public.get_invitation_guest('uji-respons', 'UjiResponsToken0000001')),
  null::smallint,
  'the head count is dropped when not attending'
);
select ok(
  not public.submit_rsvp('UjiResponsToken0000002', 'attending', 1::smallint),
  'shared-link invitations do not take RSVPs'
);

-- RSVP per acara -------------------------------------------------------------
select ok(
  public.submit_rsvp('UjiResponsToken0000001', 'attending', 3::smallint, array['Akad', 'Resepsi']),
  'an attending guest can pick the events they come to'
);
select is(
  (select rsvp_events from public.get_invitation_guest('uji-respons', 'UjiResponsToken0000001')),
  array['Akad', 'Resepsi'],
  'the guest sees the events they picked'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
select results_eq(
  $$ select e->>'title', (e->>'guests')::integer, (e->>'pax')::integer
     from public.invitation_rsvp_summary('30000000-0000-0000-0000-0000000000e1') s,
          jsonb_array_elements(s.events) e $$,
  $$ values ('Akad', 1, 3), ('Resepsi', 1, 3) $$,
  'the owner sees guests and people per event'
);
reset role;
set local role anon;

select is(public.submit_wish('UjiResponsToken0000001', '  Selamat menempuh hidup baru!  '), 'published',
  'a guest can send a wish, shown right away');
select results_eq(
  $$ select guest_name, message from public.list_invitation_wishes('30000000-0000-0000-0000-0000000000e1') $$,
  $$ values ('Budi', 'Selamat menempuh hidup baru!') $$,
  'wishes are public with the guest name, trimmed'
);
select is(public.submit_wish('TokenYangTidakAda00000', 'Halo'), null, 'unknown tokens cannot send wishes');

select public.submit_wish('UjiResponsToken0000001', 'dua');
select public.submit_wish('UjiResponsToken0000001', 'tiga');
select public.submit_wish('UjiResponsToken0000001', 'empat');
select public.submit_wish('UjiResponsToken0000001', 'lima');
select throws_ok(
  $$ select public.submit_wish('UjiResponsToken0000001', 'enam') $$,
  'P0001', null, 'a guest can send at most five wishes'
);

select throws_ok(
  $$ insert into public.guest_wishes (invitation_id, guest_id, message)
     select invitation_id, id, 'langsung' from public.guests limit 1 $$,
  '42501', null, 'wishes cannot be written directly'
);

-- Ucapan ditinjau dulu ---------------------------------------------------------
reset role;
insert into public.guests (invitation_id, name, access_token) values
  ('30000000-0000-0000-0000-0000000000e1', 'Citra', 'UjiResponsToken0000003');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
update public.invitations set wishes_moderated = true where id = '30000000-0000-0000-0000-0000000000e1';
select ok(
  (select wishes_moderated from public.invitations where id = '30000000-0000-0000-0000-0000000000e1'),
  'the owner can turn on reviewing wishes'
);
reset role;
set local role anon;
select is(public.submit_wish('UjiResponsToken0000003', 'Menunggu ditinjau'), 'pending', 'the guest is told the wish waits for review');
select is(
  (select count(*)::int from public.list_invitation_wishes('30000000-0000-0000-0000-0000000000e1') where message = 'Menunggu ditinjau'),
  0,
  'a wish waiting for review is not shown'
);
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}', true);
update public.guest_wishes set is_published = true where message = 'Menunggu ditinjau';
select is(
  (select count(*)::int from public.list_invitation_wishes('30000000-0000-0000-0000-0000000000e1') where message = 'Menunggu ditinjau'),
  1,
  'once shown by the owner, guests see it'
);
select throws_ok(
  $$ update public.guest_wishes set message = 'diubah' where message = 'Menunggu ditinjau' $$,
  '42501', null, 'the owner cannot rewrite a wish'
);
select is(
  (select count(*)::int from public.guest_wishes where message = 'Menunggu ditinjau' and is_published),
  1,
  'the owner reads their wishes with the review state'
);

select throws_ok(
  $$ select public.set_invitation_music('30000000-0000-0000-0000-0000000000e1',
       'invitation-audio/30000000-0000-0000-0000-0000000000e1/lagu.mp3') $$,
  '42501', null, 'customers cannot set the music'
);

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ac","role":"authenticated"}', true);
select lives_ok(
  $$ select public.set_invitation_music('30000000-0000-0000-0000-0000000000e1',
       'invitation-audio/30000000-0000-0000-0000-0000000000e1/lagu.mp3') $$,
  'admins can set the music'
);

select * from finish();
rollback;
