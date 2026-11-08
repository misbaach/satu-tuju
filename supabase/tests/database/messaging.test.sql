-- Run with `pnpm db:test`. Everything runs in a transaction and is rolled back.
begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000f0', 'admin-msg@test.local'),
  ('00000000-0000-0000-0000-0000000000f1', 'owner-msg@test.local');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000f0';

insert into public.packages (id, code, name, invitation_kind, link_mode, blast_quota, price_idr)
values ('10000000-0000-0000-0000-0000000000f1', 'test_msg', 'Uji', 'custom', 'per_guest', 0, 0);
insert into public.orders (id, customer_id, package_id, total_blast_quota, total_price_idr, created_by)
values ('20000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000f1',
  '10000000-0000-0000-0000-0000000000f1', 0, 0, '00000000-0000-0000-0000-0000000000f0');
insert into public.invitations (id, order_id, owner_id, slug, link_mode)
values ('30000000-0000-0000-0000-0000000000f1', '20000000-0000-0000-0000-0000000000f1',
  '00000000-0000-0000-0000-0000000000f1', 'uji-pesan', 'per_guest');
insert into public.guests (id, invitation_id, name) values
  ('40000000-0000-0000-0000-0000000000f1', '30000000-0000-0000-0000-0000000000f1', 'Budi');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f0","role":"authenticated"}', true);

select lives_ok(
  $$ insert into public.message_templates (invitation_id, kind, title, body)
     values ('30000000-0000-0000-0000-0000000000f1', 'reminder', 'Pengingat', 'Halo {{nama}}') $$,
  'the team adds a template'
);
select throws_ok(
  $$ insert into public.message_templates (invitation_id, kind, title, body)
     values ('30000000-0000-0000-0000-0000000000f1', 'reminder', 'Panjang',
       '1' || repeat(E'\nbaris', 10)) $$,
  '23514', null, 'a template has at most 10 lines'
);
select lives_ok(
  $$ insert into public.scheduled_messages (invitation_id, guest_id, kind, offset_days, send_time, template_key)
     values ('30000000-0000-0000-0000-0000000000f1', '40000000-0000-0000-0000-0000000000f1',
       'reminder', 3, '20:45', 'builtin:formal') $$,
  'the team schedules a reminder'
);
select throws_ok(
  $$ insert into public.scheduled_messages (invitation_id, guest_id, kind, offset_days, send_time, template_key)
     values ('30000000-0000-0000-0000-0000000000f1', '40000000-0000-0000-0000-0000000000f1',
       'reminder', 1, '08:00', 'builtin:formal') $$,
  '23505', null, 'one reminder per guest'
);
select lives_ok(
  $$ insert into public.scheduled_messages (invitation_id, guest_id, kind, offset_days, send_time, template_key)
     values ('30000000-0000-0000-0000-0000000000f1', '40000000-0000-0000-0000-0000000000f1',
       'reminder', 1, '08:00', 'builtin:formal')
     on conflict (guest_id, kind) do update set
       invitation_id = excluded.invitation_id, guest_id = excluded.guest_id, kind = excluded.kind,
       offset_days = excluded.offset_days, send_time = excluded.send_time,
       template_key = excluded.template_key $$,
  'the team changes a schedule by saving it again (upsert)'
);

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f1","role":"authenticated"}', true);
select is(
  (select count(*)::int from public.message_templates),
  1,
  'the owner can read the templates'
);
update public.message_templates set title = 'Diubah';
select is(
  (select title from public.message_templates),
  'Pengingat',
  'the owner cannot change templates (the team sends messages)'
);

reset role;
delete from public.guests where id = '40000000-0000-0000-0000-0000000000f1';
select is(
  (select count(*)::int from public.scheduled_messages
   where invitation_id = '30000000-0000-0000-0000-0000000000f1'),
  0,
  'deleting a guest drops their schedule'
);

set local role anon;
select throws_ok(
  $$ select count(*) from public.message_templates $$,
  '42501', null, 'visitors cannot read templates'
);

select * from finish();
rollback;
