-- Core tables for packages, orders, invitations, the editor library, guests and blast logs.
-- Business rules live in src/domain; constraints here are the last line of defence.

create extension if not exists pgcrypto with schema extensions;

-- Helpers that must not be exposed through the Data API live in `private`.
create schema if not exists private;
grant usage on schema private to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.app_role as enum ('customer', 'admin');
create type public.order_status as enum (
  'awaiting_payment',
  'awaiting_verification',
  'paid',
  'in_progress',
  'completed'
);
create type public.order_addon_type as enum ('blast_quota', 'customization');
create type public.invitation_kind as enum ('static', 'photo_web', 'custom');
create type public.link_mode as enum ('public', 'per_guest');
create type public.invitation_status as enum ('draft', 'active', 'archived');
create type public.library_item_kind as enum ('component', 'theme');
-- Extend with 'delivered' / 'read' when the WhatsApp Cloud API webhook is added.
create type public.delivery_status as enum ('pending', 'sent', 'failed');

-- ---------------------------------------------------------------------------
-- Shared functions
-- ---------------------------------------------------------------------------
create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 128-bit random, URL-safe (22 chars). Unguessable so a guest link only works for that guest.
create function private.generate_access_token()
returns text
language sql
volatile
set search_path = ''
as $$
  select translate(encode(extensions.gen_random_bytes(16), 'base64'), '+/=', '-_');
$$;
grant execute on function private.generate_access_token() to authenticated;

-- ---------------------------------------------------------------------------
-- Profiles (one per auth user; passwords stay in auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  phone_number text,
  role public.app_role not null default 'customer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- E.164 digits without '+', e.g. 6281234567890
  constraint profiles_phone_number_format check (phone_number ~ '^[1-9][0-9]{7,14}$')
);
-- Supabase Auth lower-cases emails, so a plain index serves exact lookups.
create index profiles_email_idx on public.profiles (email);

create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create function private.sync_user_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute function private.sync_user_email();

create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;
grant execute on function private.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Packages
-- ---------------------------------------------------------------------------
create table public.packages (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9_]+$'),
  name text not null,
  invitation_kind public.invitation_kind not null,
  link_mode public.link_mode not null,
  blast_quota integer not null check (blast_quota >= 0),
  includes_photos boolean not null default false,
  includes_countdown boolean not null default false,
  includes_advanced_media boolean not null default false,
  includes_full_editor boolean not null default false,
  price_idr bigint not null check (price_idr >= 0),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Orders (recorded by admin; payment verified manually)
-- ---------------------------------------------------------------------------
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles (id) on delete restrict,
  package_id uuid not null references public.packages (id) on delete restrict,
  status public.order_status not null default 'awaiting_payment',
  -- package quota + blast add-ons, computed by the domain (calculateTotalBlastQuota)
  total_blast_quota integer not null check (total_blast_quota >= 0),
  total_price_idr bigint not null check (total_price_idr >= 0),
  created_by uuid not null references public.profiles (id) on delete restrict,
  verified_by uuid references public.profiles (id) on delete restrict,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint orders_verification_complete check ((verified_by is null) = (verified_at is null)),
  -- target for invitations' composite FK, so an invitation's owner is always the order's customer
  constraint orders_id_customer_key unique (id, customer_id)
);
create index orders_customer_id_idx on public.orders (customer_id, created_at desc);
create index orders_status_idx on public.orders (status, created_at desc);
create index orders_package_id_idx on public.orders (package_id);

create table public.order_addons (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  type public.order_addon_type not null,
  blast_amount integer,
  customization_notes text,
  price_idr bigint not null check (price_idr >= 0),
  created_at timestamptz not null default now(),
  -- 100 mirrors BLAST_ADDON_STEP in src/domain/order/blast-quota.ts
  constraint order_addons_blast_amount_matches_type check (
    (type = 'blast_quota' and blast_amount > 0 and blast_amount % 100 = 0)
    or (type = 'customization' and blast_amount is null)
  )
);
create index order_addons_order_id_idx on public.order_addons (order_id);

-- ---------------------------------------------------------------------------
-- Editor library (components & themes, managed from the admin panel)
-- ---------------------------------------------------------------------------
create table public.library_items (
  id uuid primary key default gen_random_uuid(),
  kind public.library_item_kind not null,
  -- renderer key known by the frontend; unknown codes are treated as inactive
  code text not null check (code ~ '^[a-z0-9_-]+$'),
  name text not null,
  is_advanced_media boolean not null default false,
  default_props jsonb not null default '{}',
  props_schema jsonb not null default '{}',
  layout_template jsonb,
  available_to_customers boolean not null default true,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  schema_version integer not null default 1 check (schema_version > 0),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint library_items_theme_has_template check ((kind = 'theme') = (layout_template is not null))
);
create index library_items_listing_idx on public.library_items (kind, sort_order) where is_active;

-- ---------------------------------------------------------------------------
-- Invitations
-- ---------------------------------------------------------------------------
create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique,
  owner_id uuid not null,
  slug text not null unique check (
    slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 64
  ),
  link_mode public.link_mode not null,
  theme_id uuid references public.library_items (id) on delete set null,
  event_name text,
  event_date date,
  event_time time,
  event_location text,
  greeting_text text,
  countdown_enabled boolean not null default false,
  cover_photo_path text,
  -- Editor content (component tree + colour palette). Guests only ever see published_layout.
  draft_layout jsonb not null default '{}',
  published_layout jsonb,
  published_at timestamptz,
  last_edited_by uuid references public.profiles (id) on delete set null,
  status public.invitation_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint invitations_order_owner_fkey foreign key (order_id, owner_id)
    references public.orders (id, customer_id) on delete restrict,
  constraint invitations_publish_complete check ((published_layout is null) = (published_at is null))
);
create index invitations_owner_id_idx on public.invitations (owner_id, created_at desc);

create function private.set_last_edited_by()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.last_edited_by = coalesce((select auth.uid()), new.last_edited_by);
  return new;
end;
$$;

create trigger invitations_set_last_edited_by
  before update on public.invitations
  for each row execute function private.set_last_edited_by();

-- ---------------------------------------------------------------------------
-- Guests
-- ---------------------------------------------------------------------------
create table public.guests (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  name text not null check (char_length(btrim(name)) > 0),
  phone_number text check (phone_number ~ '^[1-9][0-9]{7,14}$'),
  group_name text,
  access_token text not null unique default private.generate_access_token(),
  first_opened_at timestamptz,
  last_opened_at timestamptz,
  open_count integer not null default 0 check (open_count >= 0),
  delivery_status public.delivery_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint guests_id_invitation_key unique (id, invitation_id)
);
create index guests_invitation_id_idx on public.guests (invitation_id, created_at);

-- ---------------------------------------------------------------------------
-- Blast logs (source of truth for quota usage)
-- ---------------------------------------------------------------------------
create table public.blast_logs (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  -- Nulled (not cascaded) when a guest is deleted, so deleting guests never refunds quota.
  guest_id uuid,
  status public.delivery_status not null check (status <> 'pending'),
  provider text not null,
  provider_message_id text,
  error_message text,
  sent_at timestamptz not null default now(),
  constraint blast_logs_guest_fkey foreign key (guest_id, invitation_id)
    references public.guests (id, invitation_id) on delete set null (guest_id)
);
create index blast_logs_invitation_id_idx on public.blast_logs (invitation_id, sent_at desc);
create index blast_logs_guest_id_idx on public.blast_logs (guest_id);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();
create trigger packages_set_updated_at before update on public.packages
  for each row execute function private.set_updated_at();
create trigger orders_set_updated_at before update on public.orders
  for each row execute function private.set_updated_at();
create trigger library_items_set_updated_at before update on public.library_items
  for each row execute function private.set_updated_at();
create trigger invitations_set_updated_at before update on public.invitations
  for each row execute function private.set_updated_at();
create trigger guests_set_updated_at before update on public.guests
  for each row execute function private.set_updated_at();
