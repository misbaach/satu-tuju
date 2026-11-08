-- Run with `pnpm db:test`. Everything runs in a transaction and is rolled back.
begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000c9', 'public@test.local');
insert into public.packages (id, code, name, invitation_kind, link_mode, blast_quota, price_idr)
values ('10000000-0000-0000-0000-0000000000f8', 'test_public', 'Uji Publik', 'custom', 'per_guest', 0, 100000);
insert into public.orders (id, customer_id, package_id, total_blast_quota, total_price_idr, created_by, status)
values
  ('20000000-0000-0000-0000-0000000000c9', '00000000-0000-0000-0000-0000000000c9',
   '10000000-0000-0000-0000-0000000000f8', 0, 100000, '00000000-0000-0000-0000-0000000000c9', 'paid'),
  ('20000000-0000-0000-0000-0000000000ca', '00000000-0000-0000-0000-0000000000c9',
   '10000000-0000-0000-0000-0000000000f8', 0, 100000, '00000000-0000-0000-0000-0000000000c9', 'paid');

insert into public.invitations (id, order_id, owner_id, slug, link_mode, countdown_enabled,
  draft_layout, published_layout, published_at, status, music_path)
values
  ('30000000-0000-0000-0000-0000000000c9', '20000000-0000-0000-0000-0000000000c9',
   '00000000-0000-0000-0000-0000000000c9', 'uji-publik', 'per_guest', true,
   '{"root":{"props":{}},"content":[]}',
   '{"root":{"props":{}},"content":[{"type":"cover","props":{"id":"c","title":"A & B"}}]}',
   now(), 'active', 'invitation-audio/30000000-0000-0000-0000-0000000000c9/lagu.mp3'),
  ('30000000-0000-0000-0000-0000000000ca', '20000000-0000-0000-0000-0000000000ca',
   '00000000-0000-0000-0000-0000000000c9', 'uji-draf', 'per_guest', false,
   '{"root":{"props":{}},"content":[]}', null, null, 'active', null);

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select results_eq(
  $$ select slug, link_mode::text, countdown_enabled, music_path
     from public.get_published_invitation('uji-publik') $$,
  $$ values ('uji-publik', 'per_guest', true,
             'invitation-audio/30000000-0000-0000-0000-0000000000c9/lagu.mp3') $$,
  'the public page gets the published invitation and its music'
);

select is(
  (select count(*)::integer from public.get_published_invitation('tidak-ada')),
  0,
  'unknown slugs return nothing'
);

select is(
  (select count(*)::integer from public.get_published_invitation('uji-draf')),
  0,
  'drafts are not public'
);

select * from finish();
rollback;
