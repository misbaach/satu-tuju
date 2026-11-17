-- Price list "Satu Tuju": three tiers (Basic, Medium, Pro). Basic comes in Standard Motion
-- and Full Motion (same features, different motion design); Medium in Standard and Full
-- Motion with a price range; Pro starts from a price. Medium and Pro prices are not final,
-- so they are ordered through WhatsApp instead of self-checkout.

alter table public.packages
  add column tier text check (tier in ('basic', 'medium', 'pro')),
  add column price_max_idr bigint,
  add column price_from boolean not null default false,
  add column self_checkout boolean not null default true,
  add column feature_keys text[] not null default '{}',
  add column note text check (char_length(note) <= 300),
  add constraint packages_price_range check (price_max_idr is null or price_max_idr >= price_idr);

comment on column public.packages.tier is 'Group shown as one card on /paket; null: shown on its own.';
comment on column public.packages.price_max_idr is 'Upper end of a price range (Rp450.000–Rp550.000); null: one price.';
comment on column public.packages.price_from is 'Shown as "Mulai Rp…".';
comment on column public.packages.self_checkout is 'Customers can order it themselves; false: consult via WhatsApp.';
comment on column public.packages.feature_keys is 'Ordered feature list for the catalogue (see src/domain/catalog/package-catalog.ts).';
comment on column public.packages.note is 'Small print under the tier, e.g. what the price depends on.';

insert into public.packages (
  code, name, tier, invitation_kind, link_mode, blast_quota,
  includes_photos, includes_countdown, includes_advanced_media, includes_full_editor,
  price_idr, price_max_idr, price_from, self_checkout, sort_order, max_photos, active_months,
  feature_keys, note, is_active
)
values
  ('basic', 'Basic Standard Motion', 'basic', 'static', 'public', 0,
   true, true, false, false,
   125000, null, false, true, 1, 10, 3,
   array['maps', 'countdown', 'calendar', 'music', 'instagram', 'rsvp', 'wishes', 'gift',
         'gallery', 'active_period', 'greet_guest'],
   'Perbedaan Standard dan Full Motion hanya pada kualitas & kompleksitas motion desain.', true),
  ('basic_full_motion', 'Basic Full Motion', 'basic', 'static', 'public', 0,
   true, true, false, false,
   250000, null, false, true, 2, 10, 3,
   array['maps', 'countdown', 'calendar', 'music', 'instagram', 'rsvp', 'wishes', 'gift',
         'gallery', 'active_period', 'greet_guest'],
   'Perbedaan Standard dan Full Motion hanya pada kualitas & kompleksitas motion desain.', true),
  ('medium_standard', 'Medium Standard', 'medium', 'photo_web', 'per_guest', 100,
   true, true, true, false,
   450000, 550000, false, false, 3, 15, 6,
   array['all_basic_designs', 'wa_blast', 'rsvp_monitoring', 'gallery', 'love_story',
         'guest_entry', 'gift', 'maps', 'wishes', 'active_period', 'greet_guest',
         'instagram', 'countdown', 'video_gallery'],
   'Harga dipengaruhi metode input data tamu: otomatis atau manual.', true),
  ('medium_full_motion', 'Medium Full Motion', 'medium', 'photo_web', 'per_guest', 100,
   true, true, true, false,
   575000, 675000, false, false, 4, 15, 6,
   array['all_basic_designs', 'wa_blast', 'rsvp_monitoring', 'gallery', 'love_story',
         'guest_entry', 'gift', 'maps', 'wishes', 'active_period', 'greet_guest',
         'instagram', 'countdown', 'video_gallery'],
   'Harga dipengaruhi metode input data tamu: otomatis atau manual.', true),
  ('pro', 'Premium Guest Management', 'pro', 'custom', 'per_guest', 150,
   true, true, true, true,
   750000, null, true, false, 5, 20, 12,
   array['all_basic_designs', 'wa_blast', 'rsvp_monitoring_full', 'gallery', 'love_story',
         'guest_entry', 'smart_reminder', 'gift', 'maps', 'active_period', 'greet_guest',
         'instagram', 'countdown', 'video_gallery', 'video_wishes'],
   null, true)
on conflict (code) do update set
  name = excluded.name,
  tier = excluded.tier,
  invitation_kind = excluded.invitation_kind,
  link_mode = excluded.link_mode,
  blast_quota = excluded.blast_quota,
  includes_photos = excluded.includes_photos,
  includes_countdown = excluded.includes_countdown,
  includes_advanced_media = excluded.includes_advanced_media,
  includes_full_editor = excluded.includes_full_editor,
  price_idr = excluded.price_idr,
  price_max_idr = excluded.price_max_idr,
  price_from = excluded.price_from,
  self_checkout = excluded.self_checkout,
  sort_order = excluded.sort_order,
  max_photos = excluded.max_photos,
  active_months = excluded.active_months,
  feature_keys = excluded.feature_keys,
  note = excluded.note,
  is_active = excluded.is_active,
  updated_at = now();

-- The old packages stay for existing orders but are no longer offered.
update public.packages
set is_active = false, updated_at = now()
where code in ('assisted', 'premium');

-- WhatsApp add-on is sold per 50 recipients ("Add-on WA: +50 penerima").
-- 50 mirrors BLAST_ADDON_STEP in src/domain/order/blast-quota.ts.
alter table public.order_addons drop constraint order_addons_blast_amount_matches_type;
alter table public.order_addons add constraint order_addons_blast_amount_matches_type check (
  (type = 'blast_quota' and blast_amount > 0 and blast_amount % 50 = 0)
  or (type = 'customization' and blast_amount is null)
);

-- Self-checkout only for packages with a final price.
create or replace function public.create_own_order(p_package_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_customer_id uuid := (select auth.uid());
  v_package public.packages%rowtype;
  v_code smallint;
  v_order_id uuid;
begin
  if v_customer_id is null then
    raise exception 'Masuk dulu untuk memesan.' using errcode = '42501';
  end if;
  if (select private.is_admin()) then
    raise exception 'Akun admin tidak bisa memesan.' using errcode = '42501';
  end if;

  select * into v_package
  from public.packages
  where id = p_package_id and is_active and self_checkout;
  if not found then
    raise exception 'Paket tidak tersedia.' using errcode = 'P0002';
  end if;

  if (
    select count(*) from public.orders
    where customer_id = v_customer_id and status = 'awaiting_payment'
  ) >= 3 then
    raise exception 'Selesaikan pembayaran pesanan sebelumnya dulu.' using errcode = 'P0001';
  end if;

  for attempt in 1..20 loop
    v_code := (1 + floor(random() * 999))::smallint;
    exit when not exists (
      select 1 from public.orders
      where unique_code = v_code and status in ('awaiting_payment', 'awaiting_verification')
    );
  end loop;

  insert into public.orders (
    customer_id, package_id, total_blast_quota, total_price_idr, created_by, unique_code
  )
  values (
    v_customer_id, v_package.id, v_package.blast_quota, v_package.price_idr,
    v_customer_id, v_code
  )
  returning id into v_order_id;

  return v_order_id;
end;
$$;
