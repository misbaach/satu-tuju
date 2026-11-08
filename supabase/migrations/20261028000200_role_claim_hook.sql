-- Custom Access Token Hook: puts the user's role into the JWT as `app_role`, so the app can
-- authorise pages without a `profiles` query on every request. The database never trusts
-- this claim: RLS keeps reading profiles.role (private.is_admin()), so a role change is
-- enforced immediately there and reaches the app on the next token refresh.
-- Enabled locally in supabase/config.toml; on the hosted project enable it under
-- Authentication → Hooks → Custom Access Token (Postgres function public.custom_access_token_hook).

create function public.custom_access_token_hook(event jsonb)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_role public.app_role;
begin
  select p.role into v_role
  from public.profiles p
  where p.id = (event ->> 'user_id')::uuid;

  return jsonb_set(
    event,
    '{claims,app_role}',
    to_jsonb(coalesce(v_role, 'customer')::text)
  );
end;
$$;

-- Only the auth server may run the hook and read roles for it.
grant usage on schema public to supabase_auth_admin;
grant execute on function public.custom_access_token_hook(jsonb) to supabase_auth_admin;
revoke execute on function public.custom_access_token_hook(jsonb) from public, anon, authenticated;

grant select on public.profiles to supabase_auth_admin;
create policy "profiles: auth server reads roles for the token hook" on public.profiles
  as permissive for select to supabase_auth_admin using (true);
