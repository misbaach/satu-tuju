-- Customer self-service checkout was removed: the team records orders from the admin console.
-- The orders table, payment-proof columns and bucket stay for existing data.

drop function if exists public.create_own_order(uuid, text);
drop function if exists public.submit_payment_proof(uuid, text);
drop function if exists public.list_my_invitations();

-- Proofs are read by admins only; customers no longer upload them.
drop policy if exists "payment-proofs: customer insert" on storage.objects;
drop policy if exists "payment-proofs: owner or admin read" on storage.objects;

create policy "payment-proofs: admin read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'payment-proofs'
    and (select private.is_admin())
  );
