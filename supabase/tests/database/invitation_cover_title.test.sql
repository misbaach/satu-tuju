-- Run with `pnpm db:test`. Everything runs in a transaction and is rolled back.
begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

select is(
  private.invitation_cover_title(
    '{"content":[{"type":"countdown","props":{"id":"cd"}},{"type":"cover","props":{"id":"c","title":"Rama & Shinta"}}]}'::jsonb
  ),
  'Rama & Shinta',
  'the cover title is found wherever the cover block is'
);

select is(
  private.invitation_cover_title('{"content":[]}'::jsonb),
  null::text,
  'no cover means no title'
);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000d1', 'cover@test.local');
insert into public.packages (id, code, name, invitation_kind, link_mode, blast_quota, price_idr)
values ('10000000-0000-0000-0000-0000000000d1', 'test_cover', 'Uji Cover', 'custom', 'per_guest', 0, 100000);
insert into public.orders (id, customer_id, package_id, total_blast_quota, total_price_idr, created_by, status)
values ('20000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000d1',
        '10000000-0000-0000-0000-0000000000d1', 0, 100000, '00000000-0000-0000-0000-0000000000d1', 'paid');
insert into public.invitations (id, order_id, owner_id, slug, link_mode, draft_layout)
values ('30000000-0000-0000-0000-0000000000d1', '20000000-0000-0000-0000-0000000000d1',
        '00000000-0000-0000-0000-0000000000d1', 'uji-cover', 'per_guest',
        '{"root":{"props":{}},"content":[{"type":"countdown","props":{"id":"cd"}},{"type":"cover","props":{"id":"c","title":"Rama & Shinta"}}]}');
select is(
  (select cover_title from public.invitations where id = '30000000-0000-0000-0000-0000000000d1'),
  'Rama & Shinta',
  'the generated column stores the cover title'
);

select * from finish();
rollback;
