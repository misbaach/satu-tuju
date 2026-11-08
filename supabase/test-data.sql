begin;

create temp table test_accounts (
  idx integer primary key,
  full_name text not null,
  email text not null unique,
  phone text not null,
  role public.app_role not null,
  city text not null
) on commit drop;

insert into test_accounts (idx, full_name, email, phone, role, city)
values
  (0, 'Admin Data Uji', 'admin.uji@data-uji.test', '6281200000000', 'admin', 'Jakarta'),
  (1, 'Raka Pratama', 'raka.pratama@data-uji.test', '6281210000001', 'customer', 'Surabaya'),
  (2, 'Nadia Putri', 'nadia.putri@data-uji.test', '6281210000002', 'customer', 'Denpasar'),
  (3, 'Fajar Nugroho', 'fajar.nugroho@data-uji.test', '6281210000003', 'customer', 'Bandung'),
  (4, 'Intan Maharani', 'intan.maharani@data-uji.test', '6281210000004', 'customer', 'Yogyakarta'),
  (5, 'Bagas Saputra', 'bagas.saputra@data-uji.test', '6281210000005', 'customer', 'Jakarta'),
  (6, 'Sekar Ayu', 'sekar.ayu@data-uji.test', '6281210000006', 'customer', 'Semarang'),
  (7, 'Rizky Ramadhan', 'rizky.ramadhan@data-uji.test', '6281210000007', 'customer', 'Bekasi'),
  (8, 'Putri Amelia', 'putri.amelia@data-uji.test', '6281210000008', 'customer', 'Malang'),
  (9, 'Arif Setiawan', 'arif.setiawan@data-uji.test', '6281210000009', 'customer', 'Makassar'),
  (10, 'Maya Anggraini', 'maya.anggraini@data-uji.test', '6281210000010', 'customer', 'Medan'),
  (11, 'Hendra Wijaya', 'hendra.wijaya@data-uji.test', '6281210000011', 'customer', 'Solo'),
  (12, 'Wulan Sari', 'wulan.sari@data-uji.test', '6281210000012', 'customer', 'Tangerang'),
  (13, 'Yoga Pratama', 'yoga.pratama@data-uji.test', '6281210000013', 'customer', 'Bogor'),
  (14, 'Citra Dewi', 'citra.dewi@data-uji.test', '6281210000014', 'customer', 'Depok'),
  (15, 'Bima Aditya', 'bima.aditya@data-uji.test', '6281210000015', 'customer', 'Bandung'),
  (16, 'Ayu Lestari', 'ayu.lestari@data-uji.test', '6281210000016', 'customer', 'Jakarta'),
  (17, 'Doni Kurniawan', 'doni.kurniawan@data-uji.test', '6281210000017', 'customer', 'Palembang'),
  (18, 'Rina Marlina', 'rina.marlina@data-uji.test', '6281210000018', 'customer', 'Tasikmalaya'),
  (19, 'Arief Hidayat', 'arief.hidayat@data-uji.test', '6281210000019', 'customer', 'Balikpapan'),
  (20, 'Sinta Wulandari', 'sinta.wulandari@data-uji.test', '6281210000020', 'customer', 'Surabaya'),
  (21, 'Galih Permana', 'galih.permana@data-uji.test', '6281210000021', 'customer', 'Yogyakarta'),
  (22, 'Ratna Sari', 'ratna.sari@data-uji.test', '6281210000022', 'customer', 'Jakarta'),
  (23, 'Aditya Nugraha', 'aditya.nugraha@data-uji.test', '6281210000023', 'customer', 'Bandung'),
  (24, 'Dinda Aprilia', 'dinda.aprilia@data-uji.test', '6281210000024', 'customer', 'Semarang'),
  (25, 'Reza Fahlevi', 'reza.fahlevi@data-uji.test', '6281210000025', 'customer', 'Jakarta'),
  (26, 'Nabila Zahra', 'nabila.zahra@data-uji.test', '6281210000026', 'customer', 'Bandung'),
  (27, 'Ilham Maulana', 'ilham.maulana@data-uji.test', '6281210000027', 'customer', 'Surabaya'),
  (28, 'Zahra Aulia', 'zahra.aulia@data-uji.test', '6281210000028', 'customer', 'Makassar'),
  (29, 'Kevin Hartono', 'kevin.hartono@data-uji.test', '6281210000029', 'customer', 'Jakarta'),
  (30, 'Jessica Wijaya', 'jessica.wijaya@data-uji.test', '6281210000030', 'customer', 'Tangerang'),
  (31, 'Taufik Rahman', 'taufik.rahman@data-uji.test', '6281210000031', 'customer', 'Medan'),
  (32, 'Fitri Handayani', 'fitri.handayani@data-uji.test', '6281210000032', 'customer', 'Yogyakarta'),
  (33, 'Bayu Prakoso', 'bayu.prakoso@data-uji.test', '6281210000033', 'customer', 'Semarang'),
  (34, 'Lestari Ningsih', 'lestari.ningsih@data-uji.test', '6281210000034', 'customer', 'Malang'),
  (35, 'Farhan Maulana', 'farhan.maulana@data-uji.test', '6281210000035', 'customer', 'Bandung'),
  (36, 'Alya Safitri', 'alya.safitri@data-uji.test', '6281210000036', 'customer', 'Jakarta');

create temp table test_profile_ids on commit drop as
select id from public.profiles where email like '%@data-uji.test';

delete from public.scheduled_messages
where invitation_id in (
  select id from public.invitations
  where owner_id in (select id from test_profile_ids)
);

delete from public.guest_wishes
where invitation_id in (
  select id from public.invitations
  where owner_id in (select id from test_profile_ids)
);

delete from public.blast_logs
where invitation_id in (
  select id from public.invitations
  where owner_id in (select id from test_profile_ids)
);

delete from public.guests
where invitation_id in (
  select id from public.invitations
  where owner_id in (select id from test_profile_ids)
);

delete from public.guest_groups
where invitation_id in (
  select id from public.invitations
  where owner_id in (select id from test_profile_ids)
);

delete from public.message_templates
where invitation_id in (
  select id from public.invitations
  where owner_id in (select id from test_profile_ids)
);

delete from public.invitations
where owner_id in (select id from test_profile_ids);

delete from public.order_addons
where order_id in (
  select id from public.orders
  where customer_id in (select id from test_profile_ids)
     or created_by in (select id from test_profile_ids)
     or verified_by in (select id from test_profile_ids)
);

delete from public.orders
where customer_id in (select id from test_profile_ids)
   or created_by in (select id from test_profile_ids)
   or verified_by in (select id from test_profile_ids);

delete from public.library_items
where code in ('uji_arsip_2025', 'uji_premium_lama', 'cover_arsip');

delete from public.packages where code = 'legacy_basic';

delete from auth.identities
where user_id in (select id from test_profile_ids);

delete from auth.users where email like '%@data-uji.test';

insert into public.packages (
  code, name, invitation_kind, link_mode, blast_quota,
  includes_photos, includes_countdown, includes_advanced_media, includes_full_editor,
  price_idr, sort_order, is_active
)
values (
  'legacy_basic', 'Basic 2025', 'static', 'public', 0,
  false, false, false, false, 89000, 9, false
);

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new
)
select
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  a.email,
  extensions.crypt('password123', extensions.gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}',
  jsonb_build_object('full_name', a.full_name),
  now() - (a.idx || ' days')::interval,
  now(),
  '', '', '', ''
from test_accounts a;

insert into auth.identities (
  id, user_id, provider_id, provider, identity_data, created_at, updated_at
)
select
  gen_random_uuid(), u.id, u.id::text, 'email',
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
  now(), now()
from auth.users u
where u.email like '%@data-uji.test';

update public.profiles p
set phone_number = a.phone, role = a.role
from test_accounts a
where p.email = a.email;

insert into public.library_items (
  kind, code, name, is_advanced_media, default_props, props_schema,
  layout_template, available_to_customers, sort_order, is_active, created_by
)
select
  'theme', 'uji_arsip_2025', 'Arsip 2025', false, '{}'::jsonb, '{}'::jsonb,
  layout_template, false, 90, false,
  (select id from public.profiles where email = 'admin.uji@data-uji.test')
from public.library_items
where kind = 'theme' and code = 'minimalis';

insert into public.library_items (
  kind, code, name, is_advanced_media, default_props, props_schema,
  layout_template, available_to_customers, sort_order, is_active, created_by
)
select
  'theme', 'uji_premium_lama', 'Premium 2025', true, '{}'::jsonb, '{}'::jsonb,
  layout_template, false, 91, true,
  (select id from public.profiles where email = 'admin.uji@data-uji.test')
from public.library_items
where kind = 'theme' and code = 'klasik';

insert into public.library_items (
  kind, code, name, is_advanced_media, default_props, props_schema,
  layout_template, available_to_customers, sort_order, is_active, created_by
)
values (
  'component', 'cover_arsip', 'Sampul Arsip', false, '{}'::jsonb, '{}'::jsonb,
  null, false, 92, false,
  (select id from public.profiles where email = 'admin.uji@data-uji.test')
);

insert into public.orders (
  customer_id, package_id, status, total_blast_quota, total_price_idr,
  created_by, verified_by, verified_at, unique_code, theme_code, created_at, updated_at
)
select
  c.id,
  p.id,
  (array['paid', 'in_progress', 'completed'])[1 + ((a.idx - 1) % 3)]::public.order_status,
  p.blast_quota,
  p.price_idr,
  case when a.idx % 3 = 0 then c.id else admin.id end,
  admin.id,
  now() - ((a.idx * 6 - 1) || ' days')::interval,
  100 + a.idx,
  (array['klasik', 'minimalis', 'senja', 'gunungan', 'hydrangea'])[1 + ((a.idx - 1) % 5)],
  now() - ((a.idx * 6) || ' days')::interval,
  now()
from test_accounts a
join public.profiles c on c.email = a.email
join public.packages p
  on p.code = (array['basic', 'assisted', 'premium'])[1 + ((a.idx - 1) % 3)]
cross join (select id from public.profiles where email = 'admin.uji@data-uji.test') admin
where a.idx between 1 and 24;

insert into public.orders (
  customer_id, package_id, status, total_blast_quota, total_price_idr,
  created_by, verified_by, verified_at, unique_code, theme_code, created_at, updated_at
)
select
  c.id,
  p.id,
  case when a.idx % 2 = 1
    then 'awaiting_verification'::public.order_status
    else 'awaiting_payment'::public.order_status
  end,
  p.blast_quota,
  p.price_idr,
  case when a.idx % 2 = 0 then c.id else admin.id end,
  null,
  null,
  200 + a.idx,
  (array['senja', 'klasik', 'minimalis', 'hydrangea', 'gunungan'])[1 + ((a.idx - 1) % 5)],
  now() - ((a.idx * 2) || ' days')::interval,
  now()
from test_accounts a
join public.profiles c on c.email = a.email
join public.packages p
  on p.code = (array['assisted', 'premium', 'basic'])[1 + ((a.idx - 1) % 3)]
cross join (select id from public.profiles where email = 'admin.uji@data-uji.test') admin
where a.idx between 1 and 33;

insert into public.order_addons (order_id, type, blast_amount, customization_notes, price_idr)
select o.id, 'blast_quota', 100, null, 50000
from public.orders o
join test_accounts a on o.unique_code = 100 + a.idx
where a.idx between 1 and 24 and a.idx % 4 = 0;

insert into public.order_addons (order_id, type, blast_amount, customization_notes, price_idr)
select o.id, 'customization', null, 'Tambahan desain cover dan animasi pembuka.', 75000
from public.orders o
join test_accounts a on o.unique_code = 100 + a.idx
where a.idx between 1 and 24 and a.idx % 5 = 0;

insert into public.order_addons (order_id, type, blast_amount, customization_notes, price_idr)
select o.id, 'blast_quota', 100, null, 50000
from public.orders o
join test_accounts a on o.unique_code = 200 + a.idx
where a.idx between 1 and 33 and a.idx % 6 = 0;

update public.orders o
set
  total_blast_quota = p.blast_quota + coalesce((
    select sum(a.blast_amount)::integer
    from public.order_addons a
    where a.order_id = o.id and a.type = 'blast_quota'
  ), 0),
  total_price_idr = p.price_idr + coalesce((
    select sum(a.price_idr)
    from public.order_addons a
    where a.order_id = o.id
  ), 0)
from public.packages p
where p.id = o.package_id
  and o.customer_id in (
    select id from public.profiles where email like '%@data-uji.test'
  );

update public.orders
set
  payment_proof_path = id::text || '/bukti-transfer.jpg',
  proof_submitted_at = created_at + interval '2 hours'
where status = 'awaiting_verification'
  and customer_id in (
    select id from public.profiles where email like '%@data-uji.test'
  );

create temp table test_couples on commit drop as
select
  v.idx,
  lower(v.groom || '-' || v.bride) as slug,
  v.groom,
  v.bride,
  v.city,
  (array[
    'Hotel Grand Tjokro', 'Gedung Graha Wedding', 'Balai Kartini',
    'Hotel Santika', 'Pendopo Agung'
  ])[1 + ((v.idx - 1) % 5)] || ', ' || v.city as venue,
  date '2026-11-07' + ((v.idx - 1) * 11) as event_date,
  case
    when v.idx <= 4 then 'awaiting_brief'
    when v.idx <= 10 then 'in_production'
    when v.idx <= 14 then 'awaiting_approval'
    when v.idx <= 17 then 'revision_requested'
    else 'approved'
  end::public.invitation_production as production_status,
  v.idx in (18, 19, 20, 21, 22, 23, 24) as should_publish,
  v.idx = 23 as should_archive
from (values
  (1, 'Raka', 'Nadia', 'Surabaya'),
  (2, 'Dimas', 'Laras', 'Denpasar'),
  (3, 'Fajar', 'Intan', 'Bandung'),
  (4, 'Bagas', 'Sekar', 'Yogyakarta'),
  (5, 'Rizky', 'Putri', 'Jakarta'),
  (6, 'Arif', 'Maya', 'Semarang'),
  (7, 'Hendra', 'Wulan', 'Bekasi'),
  (8, 'Yoga', 'Citra', 'Malang'),
  (9, 'Bima', 'Ayu', 'Makassar'),
  (10, 'Doni', 'Rina', 'Medan'),
  (11, 'Arief', 'Sinta', 'Solo'),
  (12, 'Galih', 'Ratna', 'Tangerang'),
  (13, 'Aditya', 'Dinda', 'Bogor'),
  (14, 'Reza', 'Nabila', 'Depok'),
  (15, 'Ilham', 'Zahra', 'Bandung'),
  (16, 'Kevin', 'Jessica', 'Jakarta'),
  (17, 'Taufik', 'Fitri', 'Palembang'),
  (18, 'Wawan', 'Neng', 'Tasikmalaya'),
  (19, 'Bayu', 'Lestari', 'Balikpapan'),
  (20, 'Farhan', 'Alya', 'Surabaya'),
  (21, 'Gilang', 'Mega', 'Yogyakarta'),
  (22, 'Rama', 'Sinta', 'Jakarta'),
  (23, 'Andi', 'Ani', 'Bandung'),
  (24, 'Eko', 'Tiwi', 'Semarang')
) as v (idx, groom, bride, city);

create or replace function pg_temp.test_brief(
  p_groom text,
  p_bride text,
  p_date date,
  p_venue text,
  p_city text,
  p_story text
)
returns jsonb
language sql
immutable
as $$
  select jsonb_build_object(
    'groom', jsonb_build_object(
      'nickname', p_groom,
      'fullName', p_groom || ' Pratama',
      'parents', 'Putra dari Bapak ' || p_groom || ' dan Ibu Sari',
      'showParents', true,
      'instagram', lower(p_groom),
      'bio', '',
      'photo', null
    ),
    'bride', jsonb_build_object(
      'nickname', p_bride,
      'fullName', p_bride || ' Lestari',
      'parents', 'Putri dari Bapak ' || p_bride || ' dan Ibu Dewi',
      'showParents', true,
      'instagram', lower(p_bride),
      'bio', '',
      'photo', null
    ),
    'couple', jsonb_build_object(
      'title', '',
      'subtitle', 'Dengan memohon rahmat dan ridho Allah, kami mengundang Anda.',
      'brideFirst', false,
      'showPhotos', true
    ),
    'eventsSection', jsonb_build_object(
      'title', 'Hari Bahagia',
      'description', 'Merupakan suatu kehormatan apabila Anda berkenan hadir.'
    ),
    'events', jsonb_build_array(
      jsonb_build_object(
        'title', 'Akad Nikah',
        'date', p_date::text,
        'startTime', '08:00',
        'endTime', '10:00',
        'timeZone', 'WIB',
        'venue', p_venue,
        'address', 'Jl. Merdeka No. 10, ' || p_city,
        'mapsUrl', '',
        'description', '',
        'main', true,
        'private', false,
        'icon', 'mosque'
      ),
      jsonb_build_object(
        'title', 'Resepsi',
        'date', p_date::text,
        'startTime', '11:00',
        'endTime', '14:00',
        'timeZone', 'WIB',
        'venue', p_venue,
        'address', 'Jl. Merdeka No. 10, ' || p_city,
        'mapsUrl', '',
        'description', '',
        'main', false,
        'private', false,
        'icon', 'rings'
      )
    ),
    'days', '[]'::jsonb,
    'rsvp', jsonb_build_object(
      'show', true,
      'question', 'Apakah kamu akan hadir?',
      'attendLabel', 'Hadir',
      'declineLabel', 'Tidak hadir',
      'paxQuestion', 'Jumlah tamu yang datang termasuk kamu?',
      'maxPax', 2,
      'showEventChoice', true,
      'attendMessage', '',
      'declineMessage', ''
    ),
    'gallery', jsonb_build_object('show', true, 'title', '', 'description', ''),
    'cover', jsonb_build_object(
      'showLogo', false,
      'logo', null,
      'title', p_groom || ' & ' || p_bride,
      'topText', 'Undangan Pernikahan',
      'bottomText', '#' || lower(p_groom) || lower(p_bride),
      'desktopPhoto', null,
      'mobilePhoto', null
    ),
    'opening', jsonb_build_object(
      'show', true,
      'title', '',
      'greeting', 'Kepada Yth.',
      'buttonText', 'Buka Undangan',
      'showGuestName', true,
      'effect', 'rose',
      'effectIntensity', 3,
      'effectSpeed', 'normal',
      'desktopPhoto', null,
      'mobilePhoto', null,
      'loading', jsonb_build_object(
        'show', false,
        'background', '#ffffff',
        'content', 'text',
        'logo', null,
        'text', '',
        'textColor', '#1c1917',
        'loadingText', '',
        'loadingTextColor', '#1c1917'
      )
    ),
    'wishes', jsonb_build_object(
      'title', 'Ucapan & Doa',
      'description', 'Kirimkan doa terbaik untuk kedua mempelai.'
    ),
    'videos', jsonb_build_object(
      'show', false,
      'title', '',
      'description', '',
      'items', '[]'::jsonb
    ),
    'story', p_story,
    'giftAccounts', jsonb_build_array(
      jsonb_build_object(
        'bank', 'BCA',
        'number', '1234567890',
        'holder', p_groom || ' Pratama'
      )
    ),
    'giftAddress', 'Jl. Melati No. 8, ' || p_city,
    'photos', '[]'::jsonb,
    'guestList', '',
    'music', '',
    'notes', ''
  )
$$;

create or replace function pg_temp.test_layout(
  p_base jsonb,
  p_couple text,
  p_date_text text,
  p_venue text
)
returns jsonb
language sql
immutable
as $$
  select jsonb_set(
    p_base,
    '{content}',
    coalesce((
      select jsonb_agg(
        case block ->> 'type'
          when 'cover' then jsonb_set(
            jsonb_set(block, '{props,title}', to_jsonb(p_couple)),
            '{props,dateText}', to_jsonb(p_date_text)
          )
          when 'couple' then jsonb_set(
            jsonb_set(
              jsonb_set(
                block,
                '{props,partners,0,name}',
                to_jsonb(split_part(p_couple, ' & ', 1))
              ),
              '{props,partners,1,name}',
              to_jsonb(split_part(p_couple, ' & ', 2))
            ),
            '{props,partners,0,fullName}',
            to_jsonb(split_part(p_couple, ' & ', 1) || ' Pratama')
          )
          when 'event' then jsonb_set(
            block, '{props,venue}', to_jsonb(p_venue)
          )
          else block
        end
        order by position
      )
      from jsonb_array_elements(coalesce(p_base -> 'content', '[]'::jsonb))
        with ordinality as content (block, position)
    ), '[]'::jsonb)
  )
$$;

insert into public.invitations (
  order_id, owner_id, slug, link_mode, theme_id, countdown_enabled,
  draft_layout, published_layout, published_at, last_edited_by, status,
  share_message, production_status, brief, brief_submitted_at, revision_note,
  review_requested_at, approved_at, wishes_moderated, created_at, updated_at
)
select
  o.id,
  o.customer_id,
  c.slug,
  p.link_mode,
  t.id,
  p.includes_countdown,
  l.layout,
  case when c.should_publish then l.layout end,
  case when c.should_publish then now() - ((c.idx * 2) || ' days')::interval end,
  admin.id,
  case
    when c.should_archive then 'archived'::public.invitation_status
    when c.should_publish then 'active'::public.invitation_status
    else 'draft'::public.invitation_status
  end,
  'Halo {{nama}}, kami mengundang Anda ke pernikahan {{pasangan}} pada {{tanggal}}. Buka undangan: {{link}}',
  c.production_status,
  case
    when c.production_status = 'awaiting_brief' then null
    else pg_temp.test_brief(
      c.groom, c.bride, c.event_date, c.venue, c.city,
      'Kami dipertemukan di ' || c.city ||
      ' dan memutuskan untuk melangkah bersama. Terima kasih atas doa dan restu Anda.'
    )
  end,
  case
    when c.production_status = 'awaiting_brief' then null
    else now() - ((c.idx + 1) || ' days')::interval
  end,
  case
    when c.production_status = 'revision_requested'
    then 'Mohon lengkapi alamat resepsi dan konfirmasi jumlah tamu.'
  end,
  case
    when c.production_status in ('awaiting_approval', 'revision_requested')
    then now() - ((c.idx + 2) || ' days')::interval
  end,
  case
    when c.production_status = 'approved'
    then now() - ((c.idx + 1) || ' days')::interval
  end,
  c.idx % 3 = 0,
  now() - ((c.idx * 3) || ' days')::interval,
  now()
from public.orders o
join test_couples c on c.idx = o.unique_code - 100
join public.packages p on p.id = o.package_id
join public.library_items t on t.code = o.theme_code
cross join (select id from public.profiles where email = 'admin.uji@data-uji.test') admin
cross join lateral (
  select pg_temp.test_layout(
    t.layout_template,
    c.groom || ' & ' || c.bride,
    to_char(c.event_date, 'DD Mon YYYY'),
    c.venue
  ) as layout
) l
where o.unique_code between 101 and 124;

insert into public.guest_groups (
  invitation_id, name, description, event_titles, primary_event_title, rsvp_settings
)
select
  i.id,
  g.name,
  g.description,
  array['Akad Nikah', 'Resepsi'],
  'Akad Nikah',
  '{}'::jsonb
from public.invitations i
join test_couples c on c.slug = i.slug
cross join (values
  ('Keluarga Pria', 'Keluarga besar dari mempelai pria'),
  ('Keluarga Wanita', 'Keluarga besar dari mempelai wanita'),
  ('Teman Kerja', 'Rekan kerja dan mitra bisnis'),
  ('Teman Kuliah', 'Sahabat semasa kuliah'),
  ('Tetangga', 'Tetangga dan kerabat dekat')
) as g (name, description);

insert into public.guests (
  invitation_id, name, phone_number, group_name, email, description,
  category, sort_code, event_titles, rsvp_status, rsvp_pax, rsvp_at,
  rsvp_events, first_opened_at, last_opened_at, open_count,
  invitation_sent_at, created_at
)
select
  i.id,
  n.first_name || ' ' || n.last_name,
  '62812' || lpad(((c.idx * 1000 + gs) % 100000000)::text, 8, '0'),
  (array['Keluarga Pria', 'Keluarga Wanita', 'Teman Kerja', 'Teman Kuliah', 'Tetangga'])[1 + ((gs + c.idx) % 5)],
  case
    when gs % 4 = 0 then null
    else lower(n.first_name) || '.' || lower(n.last_name) || gs || '@tamu.data-uji.test'
  end,
  case gs % 5
    when 0 then 'Keluarga besar'
    when 1 then 'Sahabat'
    when 2 then 'Rekan kerja'
    when 3 then 'Teman kuliah'
    else 'Tetangga'
  end,
  (array['regular', 'regular', 'regular', 'vip', 'vvip'])[1 + (gs % 5)]::public.guest_category,
  case when gs % 6 = 0 then null else 'A-' || lpad(gs::text, 3, '0') end,
  case when i.link_mode = 'per_guest' then array['Akad Nikah', 'Resepsi'] end,
  r.status,
  r.pax,
  r.at,
  r.events,
  case when o.opens > 0 then now() - ((o.opens * 24) || ' hours')::interval end,
  case when o.opens > 0 then now() - (o.opens || ' hours')::interval end,
  o.opens,
  case when gs % 7 <> 0 and gs % 4 <> 0 then now() - (gs || ' hours')::interval end,
  now() - (((c.idx * 2) + gs) || ' days')::interval
from public.invitations i
join test_couples c on c.slug = i.slug
cross join lateral generate_series(
  1,
  case
    when c.idx = 1 then 300
    when c.idx = 10 then 0
    else 18 + ((c.idx * 7) % 35)
  end
) gs
cross join lateral (
  select
    (array[
      'Adi', 'Agus', 'Aisyah', 'Andi', 'Anisa', 'Arif', 'Ayu', 'Bagas',
      'Bayu', 'Bima', 'Citra', 'Dewi', 'Dinda', 'Doni', 'Eka', 'Fajar',
      'Farah', 'Fitri', 'Galih', 'Hendra', 'Ilham', 'Intan', 'Kevin',
      'Lestari', 'Maya', 'Nabila', 'Putri', 'Raka', 'Rina', 'Rizky'
    ])[1 + ((gs - 1) % 30)] as first_name,
    (array[
      'Santoso', 'Wijaya', 'Pratama', 'Lestari', 'Nugroho', 'Saputra',
      'Ramadhan', 'Amelia', 'Setiawan', 'Anggraini', 'Hidayat', 'Permana',
      'Nugraha', 'Aprilia', 'Fahlevi', 'Zahra', 'Maulana', 'Aulia',
      'Hartono', 'Safitri'
    ])[1 + ((((gs - 1) / 30) + c.idx * 3) % 20)] as last_name
) n
cross join lateral (
  select
    case
      when i.link_mode = 'per_guest' and gs % 10 = 0 then 'attending'::public.rsvp_status
      when i.link_mode = 'per_guest' and gs % 10 = 1 then 'not_attending'::public.rsvp_status
    end as status
) rr
cross join lateral (
  select
    rr.status,
    case when rr.status = 'attending' then (1 + (gs % 3))::smallint end as pax,
    case when rr.status is not null then now() - (gs || ' hours')::interval end as at,
    case
      when rr.status = 'attending' then array['Akad Nikah']::text[]
      else '{}'::text[]
    end as events
) r
cross join lateral (
  select case when gs % 4 = 0 then 0 else 1 + (gs % 8) end as opens
) o;

create temp table test_attending on commit drop as
select
  g.id as guest_id,
  g.invitation_id,
  c.idx,
  row_number() over (partition by g.invitation_id order by g.name, g.id) as rn
from public.guests g
join public.invitations i on i.id = g.invitation_id
join test_couples c on c.slug = i.slug
where i.link_mode = 'per_guest'
  and g.rsvp_status = 'attending';

with ranked as (
  select
    g.id,
    g.invitation_id,
    c.groom,
    c.bride,
    row_number() over (partition by g.invitation_id order by g.created_at, g.id) as rn
  from public.guests g
  join public.invitations i on i.id = g.invitation_id
  join test_couples c on c.slug = i.slug
  where i.link_mode = 'per_guest'
    and c.idx between 18 and 24
)
insert into public.guest_wishes (
  invitation_id, guest_id, message, created_at, is_published
)
select
  r.invitation_id,
  r.id,
  case r.rn % 6
    when 0 then 'Selamat ' || r.groom || ' dan ' || r.bride || '! Semoga menjadi keluarga yang sakinah, mawaddah, warahmah.'
    when 1 then 'Barakallahu lakuma wa baraka alaikuma wa jama''a bainakuma fii khair.'
    when 2 then 'Selamat menempuh hidup baru, semoga selalu diberi kebahagiaan dan kesehatan.'
    when 3 then 'Turut berbahagia atas pernikahan ' || r.groom || ' dan ' || r.bride || '. Semoga langgeng sampai akhir hayat.'
    when 4 then 'Semoga acara berjalan lancar dan menjadi kenangan indah untuk keluarga baru.'
    else 'Selamat ya! Semoga cinta kalian tumbuh semakin kuat setiap hari.'
  end,
  now() - (r.rn || ' days')::interval,
  r.rn % 4 <> 0
from ranked r
where r.rn <= 8;

insert into public.blast_logs (
  invitation_id, guest_id, status, provider, provider_message_id,
  error_message, sent_at
)
select
  g.invitation_id,
  g.id,
  case when g.invitation_sent_at is null
    then 'failed'::public.delivery_status
    else 'sent'::public.delivery_status
  end,
  case when g.invitation_sent_at is null
    then 'whatsapp_cloud'
    else 'whatsapp_manual'
  end,
  case when g.invitation_sent_at is not null
    then 'wamid.' || replace(g.id::text, '-', '')
  end,
  case when g.invitation_sent_at is null
    then 'Nomor tidak aktif atau tidak terdaftar di WhatsApp.'
  end,
  now() - (g.open_count || ' hours')::interval
from public.guests g
join public.invitations i on i.id = g.invitation_id
join test_couples c on c.slug = i.slug
where g.invitation_sent_at is not null
   or right(g.phone_number, 1) = '0';

insert into public.message_templates (
  invitation_id, kind, title, body, edit_count
)
select
  i.id,
  t.kind,
  t.title,
  t.body,
  c.idx % 4
from public.invitations i
join test_couples c on c.slug = i.slug
cross join (values
  (
    'invitation'::public.message_template_kind,
    'Undangan {{pasangan}}',
    'Halo {{nama}}, kami mengundang Anda ke pernikahan {{pasangan}} pada {{tanggal}} di {{acara}}. Buka undangan: {{link}}'
  ),
  (
    'reminder'::public.message_template_kind,
    'Pengingat Acara',
    'Halo {{nama}}, acara {{pasangan}} akan segera berlangsung. Kami menantikan kehadiran Anda pada {{tanggal}}.'
  ),
  (
    'thank_you'::public.message_template_kind,
    'Terima Kasih',
    'Terima kasih {{nama}} atas doa dan kehadirannya di pernikahan {{pasangan}}. Semoga kebaikan Anda dibalas berlipat.'
  )
) as t (kind, title, body);

insert into public.scheduled_messages (
  invitation_id, guest_id, kind, offset_days, send_time, template_key, sent_at
)
select
  a.invitation_id,
  a.guest_id,
  'reminder'::public.scheduled_message_kind,
  case when a.rn % 3 = 0 then 7 else 3 end,
  '19:30',
  'builtin:formal',
  case when a.rn % 5 = 0 then now() - ((a.rn * 2) || ' hours')::interval end
from test_attending a
where a.rn <= 6;

insert into public.scheduled_messages (
  invitation_id, guest_id, kind, offset_days, send_time, template_key, sent_at
)
select
  a.invitation_id,
  a.guest_id,
  'thank_you'::public.scheduled_message_kind,
  1,
  '10:00',
  'builtin:thank-you',
  case when a.rn % 2 = 0 then now() - ((a.rn * 3) || ' hours')::interval end
from test_attending a
where a.rn <= 3;

do $$
declare
  v_profiles integer;
  v_orders integer;
  v_active_orders integer;
  v_invitations integer;
  v_guests integer;
  v_groups integer;
  v_templates integer;
  v_wishes integer;
  v_scheduled integer;
  v_blasts integer;
begin
  select count(*) into v_profiles
  from public.profiles where email like '%@data-uji.test';

  select count(*) into v_orders
  from public.orders o
  join public.profiles p on p.id = o.customer_id
  where p.email like '%@data-uji.test';

  select count(*) into v_active_orders
  from public.orders o
  join public.profiles p on p.id = o.customer_id
  where p.email like '%@data-uji.test'
    and o.status in ('paid', 'in_progress', 'completed');

  select count(*) into v_invitations
  from public.invitations i
  join public.profiles p on p.id = i.owner_id
  where p.email like '%@data-uji.test';

  select count(*) into v_guests
  from public.guests g
  join public.invitations i on i.id = g.invitation_id
  join public.profiles p on p.id = i.owner_id
  where p.email like '%@data-uji.test';

  select count(*) into v_groups
  from public.guest_groups g
  join public.invitations i on i.id = g.invitation_id
  join public.profiles p on p.id = i.owner_id
  where p.email like '%@data-uji.test';

  select count(*) into v_templates
  from public.message_templates m
  join public.invitations i on i.id = m.invitation_id
  join public.profiles p on p.id = i.owner_id
  where p.email like '%@data-uji.test';

  select count(*) into v_wishes
  from public.guest_wishes w
  join public.invitations i on i.id = w.invitation_id
  join public.profiles p on p.id = i.owner_id
  where p.email like '%@data-uji.test';

  select count(*) into v_scheduled
  from public.scheduled_messages s
  join public.invitations i on i.id = s.invitation_id
  join public.profiles p on p.id = i.owner_id
  where p.email like '%@data-uji.test';

  select count(*) into v_blasts
  from public.blast_logs b
  join public.invitations i on i.id = b.invitation_id
  join public.profiles p on p.id = i.owner_id
  where p.email like '%@data-uji.test';

  if v_profiles <> 37 then
    raise exception 'Expected 37 test profiles, got %', v_profiles;
  end if;
  if v_orders <> 57 then
    raise exception 'Expected 57 test orders, got %', v_orders;
  end if;
  if v_active_orders <> 24 or v_invitations <> 24 then
    raise exception 'Expected 24 active orders and invitations, got % and %', v_active_orders, v_invitations;
  end if;
  if v_guests < 1000 then
    raise exception 'Expected at least 1000 test guests, got %', v_guests;
  end if;
  if v_groups <> 120 then
    raise exception 'Expected 120 guest groups, got %', v_groups;
  end if;
  if v_templates <> 72 then
    raise exception 'Expected 72 message templates, got %', v_templates;
  end if;
  if v_wishes < 40 then
    raise exception 'Expected at least 40 test wishes, got %', v_wishes;
  end if;
  if v_scheduled < 50 then
    raise exception 'Expected at least 50 scheduled messages, got %', v_scheduled;
  end if;
  if v_blasts < 600 then
    raise exception 'Expected at least 600 blast logs, got %', v_blasts;
  end if;
end $$;

select entity, total
from (
  select 'profiles' as entity, count(*)::integer as total
  from public.profiles where email like '%@data-uji.test'
  union all
  select 'orders', count(*)::integer
  from public.orders o
  join public.profiles p on p.id = o.customer_id
  where p.email like '%@data-uji.test'
  union all
  select 'invitations', count(*)::integer
  from public.invitations i
  join public.profiles p on p.id = i.owner_id
  where p.email like '%@data-uji.test'
  union all
  select 'guests', count(*)::integer
  from public.guests g
  join public.invitations i on i.id = g.invitation_id
  join public.profiles p on p.id = i.owner_id
  where p.email like '%@data-uji.test'
  union all
  select 'guest_groups', count(*)::integer
  from public.guest_groups g
  join public.invitations i on i.id = g.invitation_id
  join public.profiles p on p.id = i.owner_id
  where p.email like '%@data-uji.test'
  union all
  select 'guest_wishes', count(*)::integer
  from public.guest_wishes w
  join public.invitations i on i.id = w.invitation_id
  join public.profiles p on p.id = i.owner_id
  where p.email like '%@data-uji.test'
  union all
  select 'blast_logs', count(*)::integer
  from public.blast_logs b
  join public.invitations i on i.id = b.invitation_id
  join public.profiles p on p.id = i.owner_id
  where p.email like '%@data-uji.test'
  union all
  select 'message_templates', count(*)::integer
  from public.message_templates m
  join public.invitations i on i.id = m.invitation_id
  join public.profiles p on p.id = i.owner_id
  where p.email like '%@data-uji.test'
  union all
  select 'scheduled_messages', count(*)::integer
  from public.scheduled_messages s
  join public.invitations i on i.id = s.invitation_id
  join public.profiles p on p.id = i.owner_id
  where p.email like '%@data-uji.test'
) counts
order by entity;

commit;
