create extension if not exists pg_trgm with schema extensions;

create index if not exists orders_created_at_idx
  on public.orders (created_at desc);

create index if not exists invitations_status_created_idx
  on public.invitations (status, created_at);

create index if not exists invitations_production_approved_idx
  on public.invitations (production_status, approved_at desc)
  where status <> 'archived';

create index if not exists guests_invitation_name_idx
  on public.guests (invitation_id, name);

create index if not exists guest_wishes_public_idx
  on public.guest_wishes (invitation_id, created_at desc)
  where is_published;

create index if not exists profiles_full_name_trgm_idx
  on public.profiles using gin (full_name extensions.gin_trgm_ops);

create index if not exists profiles_email_trgm_idx
  on public.profiles using gin (email extensions.gin_trgm_ops);

create index if not exists guests_name_trgm_idx
  on public.guests using gin (name extensions.gin_trgm_ops);

create index if not exists guests_email_trgm_idx
  on public.guests using gin (email extensions.gin_trgm_ops);

create index if not exists guests_phone_trgm_idx
  on public.guests using gin (phone_number extensions.gin_trgm_ops);

create index if not exists invitations_slug_trgm_idx
  on public.invitations using gin (slug extensions.gin_trgm_ops);
