-- Run with `pnpm db:test`. Everything runs in a transaction and is rolled back.
begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000a0a0', 'hook-admin@test.local'),
  ('00000000-0000-0000-0000-00000000c0c0', 'hook-customer@test.local');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-00000000a0a0';

select is(
  public.custom_access_token_hook(
    '{"user_id":"00000000-0000-0000-0000-00000000a0a0","claims":{"sub":"x","role":"authenticated"}}'
  ) -> 'claims' ->> 'app_role',
  'admin',
  'the token carries the role from profiles'
);

select is(
  public.custom_access_token_hook(
    '{"user_id":"00000000-0000-0000-0000-0000000fffff","claims":{"sub":"x"}}'
  ) -> 'claims' ->> 'app_role',
  'customer',
  'a user without a profile row gets the customer role'
);

set local role authenticated;
select throws_ok(
  $$ select public.custom_access_token_hook('{"user_id":"00000000-0000-0000-0000-00000000c0c0","claims":{}}') $$,
  '42501', null,
  'signed-in users cannot call the hook to mint claims'
);

select * from finish();
rollback;
