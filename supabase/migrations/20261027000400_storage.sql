-- Storage buckets.
-- Both are public-read so invitation pages can be CDN-cached; privacy for customer
-- photos comes from unguessable object names (<invitation_id>/<uuid>.webp) and from
-- having no SELECT policy for anon, so the bucket cannot be listed.
-- Images are resized to WebP in the browser before upload (image transforms are a paid feature).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('invitation-media', 'invitation-media', true, 2097152,
    array['image/webp', 'image/jpeg', 'image/png', 'image/avif']),
  ('library-assets', 'library-assets', true, 5242880,
    array['image/webp', 'image/jpeg', 'image/png', 'image/avif']);

-- invitation-media: first path segment is the invitation id; owner or admin may write.
create policy "invitation-media: owner or admin read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'invitation-media'
    and (
      (select private.is_admin())
      or (storage.foldername(name))[1] in (
        select id::text from public.invitations where owner_id = (select auth.uid())
      )
    )
  );

create policy "invitation-media: owner or admin insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'invitation-media'
    and (
      (select private.is_admin())
      or (storage.foldername(name))[1] in (
        select id::text from public.invitations where owner_id = (select auth.uid())
      )
    )
  );

create policy "invitation-media: owner or admin update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'invitation-media'
    and (
      (select private.is_admin())
      or (storage.foldername(name))[1] in (
        select id::text from public.invitations where owner_id = (select auth.uid())
      )
    )
  );

create policy "invitation-media: owner or admin delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'invitation-media'
    and (
      (select private.is_admin())
      or (storage.foldername(name))[1] in (
        select id::text from public.invitations where owner_id = (select auth.uid())
      )
    )
  );

-- library-assets: theme & component assets, admin only.
create policy "library-assets: admin read" on storage.objects
  for select to authenticated
  using (bucket_id = 'library-assets' and (select private.is_admin()));

create policy "library-assets: admin insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'library-assets' and (select private.is_admin()));

create policy "library-assets: admin update" on storage.objects
  for update to authenticated
  using (bucket_id = 'library-assets' and (select private.is_admin()));

create policy "library-assets: admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'library-assets' and (select private.is_admin()));
