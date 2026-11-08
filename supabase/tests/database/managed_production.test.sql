-- Run with `pnpm db:test`. Everything runs in a transaction and is rolled back.
begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000c7', 'couple@test.local');

insert into public.packages (id, code, name, invitation_kind, link_mode, blast_quota, price_idr)
values ('10000000-0000-0000-0000-0000000000f7', 'test_production', 'Uji Produksi', 'custom', 'per_guest', 0, 100000);
insert into public.orders (id, customer_id, package_id, total_blast_quota, total_price_idr, created_by, status)
values ('20000000-0000-0000-0000-0000000000f7', '00000000-0000-0000-0000-0000000000c7',
        '10000000-0000-0000-0000-0000000000f7', 0, 100000, '00000000-0000-0000-0000-0000000000c7', 'paid');
insert into public.invitations (id, order_id, owner_id, slug, link_mode, draft_layout)
values ('30000000-0000-0000-0000-0000000000f7', '20000000-0000-0000-0000-0000000000f7',
        '00000000-0000-0000-0000-0000000000c7', 'uji-produksi', 'per_guest',
        '{"root":{"props":{}},"content":[{"type":"cover","props":{"id":"c","title":"A & B"}}]}');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c7","role":"authenticated"}', true);

-- Customers keep their link, but not the content or publishing -------------------
select throws_ok(
  $$ update public.invitations set draft_layout = '{}' where id = '30000000-0000-0000-0000-0000000000f7' $$,
  '42501', null,
  'customers cannot change the invitation content'
);
select throws_ok(
  $$ update public.invitations set published_layout = draft_layout, published_at = now()
     where id = '30000000-0000-0000-0000-0000000000f7' $$,
  '42501', null,
  'customers cannot publish on their own'
);
select lives_ok(
  $$ update public.invitations set slug = 'andi-dan-ani' where id = '30000000-0000-0000-0000-0000000000f7' $$,
  'customers can still choose their link'
);

select * from finish();
rollback;
