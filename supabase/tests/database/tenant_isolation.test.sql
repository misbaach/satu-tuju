-- Run with `pnpm db:test`. Everything runs in a transaction and is rolled back.
-- One customer must never read or change another customer's data, nor anything only the
-- team may touch; anonymous visitors only reach what a guest page needs.
begin;
create extension if not exists pgtap with schema extensions;
select plan(46);

-- ---------------------------------------------------------------------------
-- Fixtures (as the postgres superuser): an admin, customers A and B. A owns a Basic
-- (shared link) and a Pro (personal links) invitation; B owns one Pro invitation.
-- ---------------------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000e0', 'admin-iso@test.local'),
  ('00000000-0000-0000-0000-0000000000e1', 'a-iso@test.local'),
  ('00000000-0000-0000-0000-0000000000e2', 'b-iso@test.local');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000e0';

insert into public.packages (id, code, name, invitation_kind, link_mode, blast_quota, price_idr) values
  ('10000000-0000-0000-0000-0000000000e1', 'test_iso_basic', 'Uji Basic', 'custom', 'public', 0, 0),
  ('10000000-0000-0000-0000-0000000000e2', 'test_iso_pro', 'Uji Pro', 'custom', 'per_guest', 150, 0);

insert into public.orders (id, customer_id, package_id, total_blast_quota, total_price_idr, created_by, status) values
  ('20000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000e1',
    '10000000-0000-0000-0000-0000000000e1', 0, 0, '00000000-0000-0000-0000-0000000000e0', 'paid'),
  ('20000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-0000000000e1',
    '10000000-0000-0000-0000-0000000000e2', 150, 0, '00000000-0000-0000-0000-0000000000e0', 'paid'),
  ('20000000-0000-0000-0000-0000000000e3', '00000000-0000-0000-0000-0000000000e2',
    '10000000-0000-0000-0000-0000000000e2', 150, 0, '00000000-0000-0000-0000-0000000000e0', 'paid'),
  -- Unpaid orders, waiting for a transfer proof.
  ('20000000-0000-0000-0000-0000000000e4', '00000000-0000-0000-0000-0000000000e1',
    '10000000-0000-0000-0000-0000000000e1', 0, 0, '00000000-0000-0000-0000-0000000000e1', 'awaiting_payment'),
  ('20000000-0000-0000-0000-0000000000e5', '00000000-0000-0000-0000-0000000000e2',
    '10000000-0000-0000-0000-0000000000e1', 0, 0, '00000000-0000-0000-0000-0000000000e2', 'awaiting_payment');

insert into public.order_addons (order_id, type, blast_amount, price_idr) values
  ('20000000-0000-0000-0000-0000000000e3', 'blast_quota', 50, 0);

insert into public.invitations (id, order_id, owner_id, slug, link_mode, published_layout, published_at) values
  ('30000000-0000-0000-0000-0000000000e1', '20000000-0000-0000-0000-0000000000e1',
    '00000000-0000-0000-0000-0000000000e1', 'iso-a-basic', 'public', '{}', now()),
  ('30000000-0000-0000-0000-0000000000e2', '20000000-0000-0000-0000-0000000000e2',
    '00000000-0000-0000-0000-0000000000e1', 'iso-a-pro', 'per_guest', '{}', now()),
  ('30000000-0000-0000-0000-0000000000e3', '20000000-0000-0000-0000-0000000000e3',
    '00000000-0000-0000-0000-0000000000e2', 'iso-b-pro', 'per_guest', '{}', now());

insert into public.guests (id, invitation_id, name, group_name, access_token) values
  ('40000000-0000-0000-0000-0000000000e1', '30000000-0000-0000-0000-0000000000e2', 'Tamu A', null, 'IsoTokenTamuA000000001'),
  ('40000000-0000-0000-0000-0000000000e3', '30000000-0000-0000-0000-0000000000e3', 'Tamu B', 'Keluarga B', 'IsoTokenTamuB000000001');
insert into public.guest_wishes (invitation_id, guest_id, message, is_published) values
  ('30000000-0000-0000-0000-0000000000e3', '40000000-0000-0000-0000-0000000000e3', 'Ucapan B (menunggu)', false);
insert into public.message_templates (invitation_id, kind, title, body) values
  ('30000000-0000-0000-0000-0000000000e3', 'reminder', 'Template B', 'Halo {{nama}} {{link_undangan}}');
insert into public.blast_logs (invitation_id, guest_id, status, provider) values
  ('30000000-0000-0000-0000-0000000000e3', '40000000-0000-0000-0000-0000000000e3', 'sent', 'manual');

insert into public.library_items (kind, code, name, is_active, available_to_customers) values
  ('component', 'cover', 'Sampul khusus tim (uji)', true, false);

insert into storage.objects (bucket_id, name) values
  ('payment-proofs', '20000000-0000-0000-0000-0000000000e5/bukti-b.jpg'),
  ('invitation-media', '30000000-0000-0000-0000-0000000000e3/foto-b.webp'),
  ('invitation-audio', '30000000-0000-0000-0000-0000000000e3/lagu-b.mp3');

-- ---------------------------------------------------------------------------
-- Customer A reading
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}', true);

select results_eq(
  $$ select id from public.orders order by id $$,
  $$ values ('20000000-0000-0000-0000-0000000000e1'::uuid), ('20000000-0000-0000-0000-0000000000e2'::uuid),
            ('20000000-0000-0000-0000-0000000000e4'::uuid) $$,
  'a customer sees only their own orders'
);
select is_empty(
  $$ select 1 from public.order_addons where order_id = '20000000-0000-0000-0000-0000000000e3' $$,
  'a customer cannot read another customer''s order add-ons'
);
select is_empty(
  $$ select 1 from public.guest_groups where invitation_id = '30000000-0000-0000-0000-0000000000e3' $$,
  'a customer cannot read another customer''s guest groups'
);
select is_empty(
  $$ select 1 from public.guest_wishes where invitation_id = '30000000-0000-0000-0000-0000000000e3' $$,
  'a customer cannot read another customer''s wishes'
);
select is_empty(
  $$ select 1 from public.message_templates where invitation_id = '30000000-0000-0000-0000-0000000000e3' $$,
  'a customer cannot read another customer''s message templates'
);
select is_empty(
  $$ select 1 from public.blast_logs where invitation_id = '30000000-0000-0000-0000-0000000000e3' $$,
  'a customer cannot read another customer''s sending log'
);
select results_eq(
  $$ select id from public.profiles $$,
  $$ values ('00000000-0000-0000-0000-0000000000e1'::uuid) $$,
  'a customer reads only their own profile'
);
select is_empty(
  $$ select 1 from public.library_items where name = 'Sampul khusus tim (uji)' $$,
  'a customer cannot read library items meant for the team only'
);
select is_empty(
  $$ select 1 from public.list_guest_groups('30000000-0000-0000-0000-0000000000e3') $$,
  'another customer''s guest groups stay hidden behind the listing function too'
);
select is(
  (select total from public.invitation_rsvp_summary('30000000-0000-0000-0000-0000000000e3')),
  0,
  'another customer''s RSVP summary counts nothing'
);

-- ---------------------------------------------------------------------------
-- Customer A writing other people's rows (RLS filters them out: nothing changes)
-- ---------------------------------------------------------------------------
select results_eq(
  $$ with changed as (
       update public.invitations set share_message = 'diambil alih'
       where id = '30000000-0000-0000-0000-0000000000e3' returning 1)
     select count(*)::int from changed $$,
  $$ values (0) $$,
  'a customer cannot change another customer''s invitation'
);
select results_eq(
  $$ with removed as (
       delete from public.guests where invitation_id = '30000000-0000-0000-0000-0000000000e3' returning 1)
     select count(*)::int from removed $$,
  $$ values (0) $$,
  'a customer cannot delete another customer''s guests'
);
select results_eq(
  $$ with changed as (
       update public.guest_wishes set is_published = true
       where invitation_id = '30000000-0000-0000-0000-0000000000e3' returning 1)
     select count(*)::int from changed $$,
  $$ values (0) $$,
  'a customer cannot publish another customer''s wishes'
);
select results_eq(
  $$ with changed as (
       update public.orders set status = 'paid'
       where id = '20000000-0000-0000-0000-0000000000e4' returning 1)
     select count(*)::int from changed $$,
  $$ values (0) $$,
  'a customer cannot mark their own order as paid'
);
select results_eq(
  $$ with changed as (
       update public.profiles set full_name = 'Diambil alih'
       where id = '00000000-0000-0000-0000-0000000000e2' returning 1)
     select count(*)::int from changed $$,
  $$ values (0) $$,
  'a customer cannot change another customer''s profile'
);

-- ---------------------------------------------------------------------------
-- Customer A writing their own rows beyond what customers may do
-- ---------------------------------------------------------------------------
select throws_ok(
  $$ update public.invitations set published_layout = '{"content":[]}'
     where id = '30000000-0000-0000-0000-0000000000e1' $$,
  '42501', null,
  'a customer cannot publish a layout themselves (the team builds invitations)'
);
select throws_ok(
  $$ update public.invitations set status = 'archived'
     where id = '30000000-0000-0000-0000-0000000000e1' $$,
  '42501', null,
  'a customer cannot change their invitation''s status'
);
select throws_ok(
  $$ update public.invitations set countdown_enabled = not countdown_enabled
     where id = '30000000-0000-0000-0000-0000000000e1' $$,
  '42501', null,
  'a customer cannot switch the countdown'
);
select lives_ok(
  $$ update public.invitations set share_message = 'Halo {{nama}} {{link_undangan}}', wishes_moderated = true
     where id = '30000000-0000-0000-0000-0000000000e1' $$,
  'a customer still writes their message and moderates wishes'
);
select throws_ok(
  $$ update public.invitations set active_until = now() + interval '10 years'
     where id = '30000000-0000-0000-0000-0000000000e1' $$,
  '42501', null,
  'a customer cannot extend their invitation''s active period'
);
select throws_ok(
  $$ update public.invitations set owner_id = '00000000-0000-0000-0000-0000000000e2'
     where id = '30000000-0000-0000-0000-0000000000e1' $$,
  '42501', null,
  'a customer cannot hand their invitation to someone else'
);
select throws_ok(
  $$ update public.invitations set music_path = 'invitation-audio/x/y.mp3'
     where id = '30000000-0000-0000-0000-0000000000e1' $$,
  '42501', null,
  'a customer cannot set the song themselves'
);
select throws_ok(
  $$ update public.profiles set email = 'b-iso@test.local'
     where id = '00000000-0000-0000-0000-0000000000e1' $$,
  '42501', null,
  'a customer cannot change the email an order is matched by'
);
select throws_ok(
  $$ insert into public.guests (invitation_id, name)
     values ('30000000-0000-0000-0000-0000000000e2', 'Tamu sendiri') $$,
  '42501', null,
  'on personal-link packages the guest list is the team''s'
);
select lives_ok(
  $$ insert into public.guests (invitation_id, name)
     values ('30000000-0000-0000-0000-0000000000e1', 'Tamu Basic') $$,
  'on Basic the customer writes their own guest list'
);
select throws_ok(
  $$ insert into public.message_templates (invitation_id, kind, title, body)
     values ('30000000-0000-0000-0000-0000000000e2', 'reminder', 'Sendiri', 'x {{link_undangan}}') $$,
  '42501', null,
  'a customer cannot write message templates'
);
select throws_ok(
  $$ insert into public.packages (code, name, invitation_kind, link_mode, blast_quota, price_idr)
     values ('gratis', 'Gratis', 'custom', 'per_guest', 1000, 0) $$,
  '42501', null,
  'a customer cannot create packages'
);
select throws_ok(
  $$ insert into public.library_items (kind, code, name) values ('component', 'cover', 'Punya saya') $$,
  '42501', null,
  'a customer cannot add to the library'
);

-- Team-only functions.
select throws_ok(
  $$ select public.save_invitation_brief('30000000-0000-0000-0000-0000000000e1', '{}') $$,
  '42501', null,
  'a customer cannot save the invitation data (the team does)'
);
select throws_ok(
  $$ select public.set_invitation_music('30000000-0000-0000-0000-0000000000e1', null) $$,
  '42501', null,
  'a customer cannot change the song'
);
select throws_ok(
  $$ select public.create_order('00000000-0000-0000-0000-0000000000e1',
       '10000000-0000-0000-0000-0000000000e2', 9999, 0, '[]') $$,
  '42501', null,
  'a customer cannot record an order at a price of their choosing'
);
select throws_ok(
  $$ select public.submit_my_payment_proof('20000000-0000-0000-0000-0000000000e5',
       '20000000-0000-0000-0000-0000000000e5/palsu.jpg') $$,
  'P0001', null,
  'a customer cannot send a transfer proof for another customer''s order'
);

-- ---------------------------------------------------------------------------
-- Storage
-- ---------------------------------------------------------------------------
select is_empty(
  $$ select 1 from storage.objects where bucket_id = 'payment-proofs' $$,
  'a customer cannot read transfer proofs, not even their own folder''s neighbours'
);
select is_empty(
  $$ select 1 from storage.objects where bucket_id in ('invitation-media', 'invitation-audio')
       and name like '30000000-0000-0000-0000-0000000000e3/%' $$,
  'a customer cannot list another customer''s photos or song'
);
select lives_ok(
  $$ insert into storage.objects (bucket_id, name)
     values ('payment-proofs', '20000000-0000-0000-0000-0000000000e4/bukti-a.jpg') $$,
  'a customer uploads a transfer proof for their own unpaid order'
);
select throws_ok(
  $$ insert into storage.objects (bucket_id, name)
     values ('payment-proofs', '20000000-0000-0000-0000-0000000000e5/bukti-palsu.jpg') $$,
  '42501', null,
  'a customer cannot upload into another customer''s order folder'
);
select throws_ok(
  $$ insert into storage.objects (bucket_id, name)
     values ('invitation-media', '30000000-0000-0000-0000-0000000000e3/susup.webp') $$,
  '42501', null,
  'a customer cannot upload photos into another customer''s invitation'
);
select throws_ok(
  $$ insert into storage.objects (bucket_id, name)
     values ('invitation-audio', '30000000-0000-0000-0000-0000000000e1/lagu.mp3') $$,
  '42501', null,
  'a customer cannot upload a song (the team does)'
);
select throws_ok(
  $$ insert into storage.objects (bucket_id, name) values ('library-assets', 'punya-saya.webp') $$,
  '42501', null,
  'a customer cannot upload library assets'
);

-- ---------------------------------------------------------------------------
-- Anonymous visitors
-- ---------------------------------------------------------------------------
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select is_empty($$ select 1 from public.orders $$, 'anon cannot read orders');
select is_empty($$ select 1 from public.invitations $$, 'anon cannot read invitations directly');
select is_empty($$ select 1 from public.profiles $$, 'anon cannot read profiles');
select is_empty($$ select 1 from public.guest_wishes $$, 'anon cannot read wishes directly');
select throws_ok(
  $$ insert into public.orders (customer_id, package_id, total_blast_quota, total_price_idr, created_by)
     values ('00000000-0000-0000-0000-0000000000e1', '10000000-0000-0000-0000-0000000000e2', 9999, 0,
             '00000000-0000-0000-0000-0000000000e1') $$,
  '42501', null,
  'anon cannot create orders'
);
select is_empty(
  $$ select 1 from public.list_invitation_wishes('30000000-0000-0000-0000-0000000000e3') $$,
  'wishes waiting for review are not listed publicly'
);
select isnt_empty(
  $$ select 1 from public.packages where code = 'test_iso_basic' $$,
  'anon can read active packages (the price list is public)'
);

select * from finish();
rollback;
