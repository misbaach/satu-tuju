-- Local development data only (applied by `pnpm db:reset`).
-- Prices are demo values; real prices are set by the business (admin panel later).

insert into public.packages (
  code, name, invitation_kind, link_mode, blast_quota,
  includes_photos, includes_countdown, includes_advanced_media, includes_full_editor,
  price_idr, sort_order, max_photos, active_months
)
values
  ('basic', 'Basic', 'static', 'public', 0, true, true, false, false, 125000, 1, 9, 3),
  ('assisted', 'Assisted', 'photo_web', 'per_guest', 100, true, false, false, false, 199000, 2, null, null),
  ('premium', 'Premium', 'custom', 'per_guest', 200, true, true, true, true, 349000, 3, null, null);

-- ---------------------------------------------------------------------------
-- Demo accounts (password for both: password123)
--   admin@contoh.local     -> admin
--   customer@contoh.local  -> customer
-- ---------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new
)
values
  ('00000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000001',
    'authenticated', 'authenticated', 'admin@contoh.local',
    extensions.crypt('password123', extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', '{"full_name":"Admin Demo"}',
    now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', 'c0000000-0000-0000-0000-000000000001',
    'authenticated', 'authenticated', 'customer@contoh.local',
    extensions.crypt('password123', extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', '{"full_name":"Customer Demo"}',
    now(), now(), '', '', '', '');

insert into auth.identities (id, user_id, provider_id, provider, identity_data, created_at, updated_at)
select gen_random_uuid(), id, id::text, 'email',
  jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true), now(), now()
from auth.users
where email in ('admin@contoh.local', 'customer@contoh.local');

update public.profiles set role = 'admin' where email = 'admin@contoh.local';

-- ---------------------------------------------------------------------------
-- Theme "Klasik" (its template doubles as the demo invitations' layout).
-- Section order follows common Indonesian invitations: opening screen, verse, greeting,
-- couple, countdown, akad & resepsi, story, digital gift, RSVP, wishes, closing.
-- ---------------------------------------------------------------------------
insert into public.library_items (kind, code, name, layout_template, sort_order)
values ('theme', 'klasik', 'Klasik', $layout$
{
  "root": {
    "props": {
      "palette": { "primary": "#9f1239", "secondary": "#b08d57", "background": "#fffaf5", "text": "#292524", "button": "#9f1239" },
      "fonts": { "heading": "serif", "accent": "script", "body": "sans" },
      "opening": "gate"
    }
  },
  "content": [
    { "type": "cover", "props": { "id": "cover-1", "title": "Andi & Ani", "dateText": "Sabtu, 12 Desember 2026" } },
    { "type": "text", "props": { "id": "quote-1", "variant": "quote",
      "body": "Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup dari jenismu sendiri, supaya kamu merasa tenteram kepadanya, dan dijadikan-Nya di antaramu rasa kasih dan sayang.\n\n(QS. Ar-Rum: 21)" } },
    { "type": "text", "props": { "id": "opening-1", "title": "Assalamu'alaikum Wr. Wb.",
      "body": "Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud menyelenggarakan pernikahan putra-putri kami." } },
    { "type": "couple", "props": { "id": "couple-1", "partners": [
      { "name": "Andi", "fullName": "Andi Pratama, S.T.", "parents": "Putra dari Bapak Budi & Ibu Sari", "instagram": "andipratama" },
      { "name": "Ani", "fullName": "Ani Lestari, S.Pd.", "parents": "Putri dari Bapak Joko & Ibu Rina", "instagram": "anilestari" }
    ] } },
    { "type": "countdown", "props": { "id": "countdown-1", "target": "2026-12-12T09:00:00+07:00" } },
    { "type": "event", "props": { "id": "event-akad", "title": "Akad Nikah", "date": "2026-12-12",
      "startTime": "09:00", "endTime": "10:00", "venue": "Masjid Agung Al-Falah",
      "address": "Jl. Merdeka No. 1, Bandung", "mapsUrl": "https://maps.google.com/?q=Masjid+Agung+Bandung",
      "streamUrl": "https://instagram.com/andipratama" } },
    { "type": "event", "props": { "id": "event-resepsi", "title": "Resepsi", "date": "2026-12-12",
      "startTime": "11:00", "endTime": "14:00", "venue": "Gedung Sate Ballroom",
      "address": "Jl. Diponegoro No. 22, Bandung", "mapsUrl": "https://maps.google.com/?q=Gedung+Sate" } },
    { "type": "story", "props": { "id": "story-1", "title": "Cerita Kami", "chapters": [
      { "title": "Awal Bertemu", "body": "Kami pertama kali bertemu sebagai teman satu kelas di bangku kuliah pada tahun 2018." },
      { "title": "Lamaran", "body": "Setelah lima tahun saling mengenal, Andi melamar Ani di hadapan kedua keluarga pada Juni 2026." },
      { "title": "Hari Bahagia", "body": "Dengan restu kedua orang tua, kami memutuskan untuk melangkah bersama ke jenjang pernikahan." }
    ] } },
    { "type": "gift", "props": { "id": "gift-1", "title": "Amplop Digital",
      "intro": "Doa restu Anda merupakan karunia yang sangat berarti bagi kami. Bagi yang ingin memberikan tanda kasih, dapat melalui:",
      "accounts": [
        { "bank": "BCA", "number": "1234567890", "holder": "Andi Pratama" },
        { "bank": "Mandiri", "number": "1300012345678", "holder": "Ani Lestari" }
      ],
      "recipient": "Ani Lestari", "address": "Jl. Melati No. 8, Bandung 40115" } },
    { "type": "rsvp", "props": { "id": "rsvp-1", "intro": "Mohon konfirmasi kehadiran Anda paling lambat 5 Desember 2026." } },
    { "type": "wishes", "props": { "id": "wishes-1", "intro": "Kirimkan ucapan dan doa terbaik untuk kedua mempelai." } },
    { "type": "text", "props": { "id": "closing-1", "title": "Terima Kasih",
      "body": "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.\n\nWassalamu'alaikum Wr. Wb." } }
  ]
}
$layout$::jsonb, 3);

insert into public.library_items (kind, code, name, layout_template, sort_order)
values
  ('theme', 'minimalis', 'Minimalis', $layout$
{
  "root": {
    "props": {
      "palette": { "primary": "#3f6212", "secondary": "#84a98c", "background": "#f7f7f2", "text": "#1c1917", "button": "#3f6212" },
      "fonts": { "heading": "sans", "accent": "serif", "body": "sans" },
      "opening": "none"
    }
  },
  "content": [
    { "type": "cover", "props": { "id": "cover-1", "eyebrow": "Undangan Pernikahan", "title": "Rama & Sinta", "dateText": "Minggu, 7 Februari 2027" } },
    { "type": "text", "props": { "id": "opening-1", "title": "Bismillahirrahmanirrahim",
      "body": "Tanpa mengurangi rasa hormat, kami mengundang Bapak/Ibu/Saudara/i untuk hadir di hari bahagia kami." } },
    { "type": "couple", "props": { "id": "couple-1", "separator": "dan", "partners": [
      { "name": "Rama", "parents": "Putra dari Bapak Wahyu & Ibu Dewi" },
      { "name": "Sinta", "parents": "Putri dari Bapak Agus & Ibu Ratna" }
    ] } },
    { "type": "event", "props": { "id": "event-akad", "title": "Akad Nikah", "date": "2027-02-07",
      "startTime": "08:00", "endTime": "09:00", "venue": "Rumah Mempelai Wanita", "address": "Jl. Melati No. 8, Yogyakarta" } },
    { "type": "event", "props": { "id": "event-resepsi", "title": "Resepsi", "date": "2027-02-07",
      "startTime": "10:00", "endTime": "13:00", "venue": "Rumah Mempelai Wanita", "address": "Jl. Melati No. 8, Yogyakarta" } },
    { "type": "gift", "props": { "id": "gift-1", "title": "Tanda Kasih",
      "intro": "Tanpa mengurangi rasa hormat, bagi yang ingin memberikan tanda kasih dapat melalui:",
      "accounts": [ { "bank": "BRI", "number": "0123 0100 1234 567", "holder": "Sinta Maharani" } ] } },
    { "type": "text", "props": { "id": "closing-1", "title": "Terima Kasih",
      "body": "Atas kehadiran dan doa restunya, kami ucapkan terima kasih." } }
  ]
}
$layout$::jsonb, 4),
  ('theme', 'senja', 'Senja', $layout$
{
  "root": {
    "props": {
      "palette": { "primary": "#9a3412", "secondary": "#d97706", "background": "#fff7ed", "text": "#431407", "button": "#c2410c" },
      "fonts": { "heading": "serif", "accent": "script", "body": "serif" },
      "opening": "gate"
    }
  },
  "content": [
    { "type": "cover", "props": { "id": "cover-1", "title": "Dimas & Laras", "dateText": "20 . 03 . 2027" } },
    { "type": "text", "props": { "id": "quote-1", "variant": "quote",
      "body": "Cinta tidak terdiri dari saling memandang, tetapi memandang bersama ke arah yang sama." } },
    { "type": "couple", "props": { "id": "couple-1", "partners": [
      { "name": "Dimas", "fullName": "Dimas Anggara", "parents": "Putra dari Bapak Hadi & Ibu Sri", "instagram": "dimasanggara" },
      { "name": "Laras", "fullName": "Larasati Putri", "parents": "Putri dari Bapak Bambang & Ibu Yuni", "instagram": "larasatiputri" }
    ] } },
    { "type": "countdown", "props": { "id": "countdown-1", "target": "2027-03-20T16:00:00+08:00" } },
    { "type": "event", "props": { "id": "event-1", "title": "Pemberkatan & Resepsi", "date": "2027-03-20",
      "startTime": "16:00", "endTime": "21:00", "timeZone": "WITA", "venue": "Pantai Jimbaran",
      "address": "Jimbaran, Bali", "mapsUrl": "https://maps.google.com/?q=Pantai+Jimbaran" } },
    { "type": "story", "props": { "id": "story-1", "title": "Perjalanan Kami", "chapters": [
      { "title": "2019 — Bertemu", "body": "Sebuah perjalanan kantor ke Bali mempertemukan kami di tepi pantai yang sama." },
      { "title": "2026 — Lamaran", "body": "Di bawah langit senja, Dimas bertanya dan Laras menjawab ya." }
    ] } },
    { "type": "gift", "props": { "id": "gift-1", "title": "Wedding Gift",
      "intro": "Kehadiranmu adalah hadiah terindah. Namun jika ingin memberi tanda kasih:",
      "accounts": [ { "bank": "DANA", "number": "0812 3456 7890", "holder": "Larasati Putri" } ] } },
    { "type": "rsvp", "props": { "id": "rsvp-1", "title": "Akankah Kamu Datang?" } },
    { "type": "wishes", "props": { "id": "wishes-1", "title": "Doa untuk Kami" } },
    { "type": "text", "props": { "id": "closing-1", "title": "Sampai Jumpa",
      "body": "Kami menantikan kehadiranmu saat matahari terbenam." } }
  ]
}
$layout$::jsonb, 5);

-- ---------------------------------------------------------------------------
-- Theme "Gunungan": Javanese style (dark brown & gold, gunungan, batik parang, jasmine),
-- bottom menu, opening screen. Section order: greeting & verse, couple, akad, ngunduh
-- mantu, countdown, story, wishes, RSVP, gift, closing.
-- ---------------------------------------------------------------------------
insert into public.library_items (kind, code, name, layout_template, sort_order)
values ('theme', 'gunungan', 'Gunungan', $layout$
{
  "root": {
    "props": {
      "palette": { "primary": "#603a2d", "secondary": "#f8bb63", "background": "#f3e6da", "text": "#3a2119", "button": "#f8bb63", "buttonText": "#500000" },
      "fonts": { "heading": "classic", "accent": "script", "body": "classic" },
      "decor": "javanese",
      "navigation": true,
      "opening": "gate"
    }
  },
  "content": [
    { "type": "cover", "props": { "id": "cover-1", "eyebrow": "The Wedding of", "title": "Bima & Ratri", "dateText": "05 . 12 . 2026", "guestGreeting": "Kepada YTH," } },
    { "type": "text", "props": { "id": "opening-1", "title": "Assalamu'alaikum Wr. Wb.",
      "body": "Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara pernikahan kami yang akan dilaksanakan pada:" } },
    { "type": "text", "props": { "id": "quote-1", "variant": "quote",
      "body": "Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup dari jenismu sendiri, supaya kamu merasa tenteram kepadanya, dan dijadikan-Nya di antaramu rasa kasih dan sayang.\n\n(Q.S. Ar-Rum: 21)" } },
    { "type": "couple", "props": { "id": "couple-1", "partners": [
      { "name": "Bima", "fullName": "Bima Adi Prasetyo", "parents": "Putra dari Bapak Hadi Santoso & Ibu Sri Lestari" },
      { "name": "Ratri", "fullName": "Ratri Ayu Wulandari", "parents": "Putri dari Bapak Joko Susilo & Ibu Endang Rahayu" }
    ] } },
    { "type": "event", "props": { "id": "event-akad", "title": "Akad Nikah", "date": "2026-11-26",
      "startTime": "08:00", "venue": "Kediaman Mempelai Wanita",
      "address": "Desa Sukamaju, Kec. Balen, Kab. Bojonegoro", "mapsUrl": "https://maps.google.com/?q=Bojonegoro" } },
    { "type": "event", "props": { "id": "event-ngunduh", "title": "Ngunduh Mantu", "date": "2026-12-05",
      "startTime": "19:00", "venue": "Pendopo Ageng",
      "address": "Jl. Raya Darmo No. 10, Surabaya", "mapsUrl": "https://maps.google.com/?q=Surabaya" } },
    { "type": "countdown", "props": { "id": "countdown-1", "title": "Wedding Day", "target": "2026-12-05T19:00:00+07:00" } },
    { "type": "story", "props": { "id": "story-1", "title": "Love Story", "chapters": [
      { "title": "Awal Bertemu", "body": "Kami bertemu sebagai teman satu kelas di bangku SMA, berawal dari tugas kelompok yang mempertemukan kami setiap sore." },
      { "title": "Menjalin Kasih", "body": "Setelah lulus, jarak justru mendekatkan kami. Pesan singkat setiap malam menjadi awal dari cerita yang lebih panjang." },
      { "title": "Menuju Halal", "body": "Dengan restu kedua orang tua, kami memutuskan untuk melangkah bersama dalam ikatan pernikahan." }
    ] } },
    { "type": "wishes", "props": { "id": "wishes-1", "title": "Doa & Ucapan", "intro": "Kirimkan doa dan ucapan terbaik untuk kedua mempelai." } },
    { "type": "rsvp", "props": { "id": "rsvp-1", "title": "RSVP", "intro": "Mohon konfirmasi kehadiran Bapak/Ibu/Saudara/i." } },
    { "type": "gift", "props": { "id": "gift-1", "title": "Hadiah Spesial",
      "intro": "Tanpa mengurangi rasa hormat, bagi Bapak/Ibu/Saudara/i yang ingin memberikan tanda kasih untuk kami, dapat melalui:",
      "accounts": [ { "bank": "BCA", "number": "1234 5678 90", "holder": "Ratri Ayu Wulandari" } ],
      "recipient": "Ratri Ayu Wulandari", "address": "Desa Sukamaju RT 02 RW 01, Kec. Balen, Kab. Bojonegoro" } },
    { "type": "text", "props": { "id": "closing-1", "title": "Terima Kasih",
      "body": "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.\n\nSampai jumpa di hari bahagia kami.\n\nBima & Ratri" } }
  ]
}
$layout$::jsonb, 1);

-- ---------------------------------------------------------------------------
-- Theme "Hydrangea": dusty-blue florals, Italiana and a signature script, arch photo
-- frames, opening screen. Section order: verse & greeting, couple, save the date,
-- akad, resepsi, story, wishes, RSVP, gift, closing.
-- ---------------------------------------------------------------------------
insert into public.library_items (kind, code, name, layout_template, sort_order)
values ('theme', 'hydrangea', 'Hydrangea', $layout$
{
  "root": {
    "props": {
      "palette": { "primary": "#506684", "secondary": "#a9bddb", "background": "#f7f8fa", "text": "#3f4f66", "button": "#506684", "buttonText": "#ffffff" },
      "fonts": { "heading": "italiana", "accent": "signature", "body": "sans" },
      "decor": "floral",
      "navigation": false,
      "opening": "gate"
    }
  },
  "content": [
    { "type": "cover", "props": { "id": "cover-1", "eyebrow": "The Wedding of", "title": "Raka & Nadia", "dateText": "Minggu, 01 November 2026", "guestGreeting": "Kepada YTH" } },
    { "type": "text", "props": { "id": "quote-1", "variant": "quote",
      "body": "Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup dari jenismu sendiri, supaya kamu merasa tenteram kepadanya.\n\n(Q.S. Ar-Rum: 21)" } },
    { "type": "text", "props": { "id": "opening-1", "title": "Assalamu'alaikum",
      "body": "Maha Suci Allah yang telah menciptakan makhluk-Nya berpasang-pasangan. Dengan memohon rahmat dan ridho-Nya, kami mengundang Bapak/Ibu/Saudara/i untuk hadir di hari bahagia kami." } },
    { "type": "couple", "props": { "id": "couple-1", "partners": [
      { "name": "Raka", "fullName": "dr. Raka Pratama", "parents": "Putra dari Bapak H. Suryanto & Ibu Hj. Rina Marlina" },
      { "name": "Nadia", "fullName": "dr. Nadia Putri", "parents": "Putri dari Bapak H. Arif Budiman & Ibu Hj. Sinta Dewi" }
    ] } },
    { "type": "countdown", "props": { "id": "countdown-1", "title": "Save The Date", "target": "2026-11-01T07:00:00+07:00" } },
    { "type": "event", "props": { "id": "event-akad", "title": "Akad Nikah", "date": "2026-11-01",
      "startTime": "07:00", "endTime": "09:00", "venue": "Auditorium Graha Utama",
      "address": "Jl. Pahlawan No. 21, Sidoarjo", "mapsUrl": "https://maps.google.com/?q=Sidoarjo" } },
    { "type": "event", "props": { "id": "event-resepsi", "title": "Resepsi", "date": "2026-11-01",
      "startTime": "10:00", "endTime": "12:30", "venue": "Auditorium Graha Utama",
      "address": "Jl. Pahlawan No. 21, Sidoarjo", "mapsUrl": "https://maps.google.com/?q=Sidoarjo" } },
    { "type": "story", "props": { "id": "story-1", "title": "Our Story", "chapters": [
      { "title": "2015", "body": "Kami pertama kali bertemu sebagai teman satu sekolah dan tumbuh bersama sebagai sahabat." },
      { "title": "2026", "body": "Setelah perjalanan panjang, kami memutuskan untuk saling menggenapkan dalam ikatan pernikahan." }
    ] } },
    { "type": "wishes", "props": { "id": "wishes-1", "title": "Wedding Wish", "intro": "Kirimkan ucapan dan doa untuk kami." } },
    { "type": "rsvp", "props": { "id": "rsvp-1", "title": "RSVP", "intro": "Mohon konfirmasi kehadiran Anda." } },
    { "type": "gift", "props": { "id": "gift-1", "title": "Wedding Gift",
      "intro": "Doa restu Anda merupakan karunia yang sangat berarti bagi kami. Namun jika ingin memberikan tanda kasih, dapat melalui:",
      "accounts": [
        { "bank": "Bank Mandiri", "number": "1400 0123 4567 8", "holder": "Raka Pratama" },
        { "bank": "DANA", "number": "0812 3456 7890", "holder": "Nadia Putri" }
      ],
      "recipient": "Nadia Putri", "address": "Jl. Melati No. 5, Sidoarjo" } },
    { "type": "text", "props": { "id": "closing-1", "title": "Join Our Wedding",
      "body": "Merupakan suatu kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.\n\nRaka & Nadia" } }
  ]
}
$layout$::jsonb, 2);

-- ---------------------------------------------------------------------------
-- Demo invitations
--   /u/contoh-basic?to=Bapak+Hendra             Basic, shared link (countdown hidden by package)
--   /u/contoh-premium/DemoTamuToken000000001     Premium, personal link for "Bapak Hendra"
--   contoh-editor-basic / contoh-editor-premium   used only by the editor e2e tests
-- ---------------------------------------------------------------------------
with demo_orders as (
  insert into public.orders (id, customer_id, package_id, status, total_blast_quota, total_price_idr, created_by, verified_by, verified_at, theme_code)
  select o.id, 'c0000000-0000-0000-0000-000000000001', p.id, 'completed', p.blast_quota, 0,
    'a0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', now(), 'klasik'
  from (values
    ('b0000000-0000-0000-0000-000000000001'::uuid, 'basic'),
    ('b0000000-0000-0000-0000-000000000002'::uuid, 'premium'),
    ('b0000000-0000-0000-0000-000000000003'::uuid, 'basic'),
    ('b0000000-0000-0000-0000-000000000004'::uuid, 'premium')
  ) as o (id, package_code)
  join public.packages p on p.code = o.package_code
  returning id
)
insert into public.invitations (
  id, order_id, owner_id, slug, link_mode, countdown_enabled, theme_id,
  draft_layout, published_layout, published_at, status, production_status, approved_at
)
select i.id, i.order_id, 'c0000000-0000-0000-0000-000000000001', i.slug, i.link_mode::public.link_mode,
  i.countdown_enabled, t.id, l.layout, l.layout, now(), 'active', 'approved', now()
from (values
  ('d0000000-0000-0000-0000-000000000001'::uuid, 'b0000000-0000-0000-0000-000000000001'::uuid, 'contoh-basic', 'public', true),
  ('d0000000-0000-0000-0000-000000000002'::uuid, 'b0000000-0000-0000-0000-000000000002'::uuid, 'contoh-premium', 'per_guest', true),
  ('d0000000-0000-0000-0000-000000000003'::uuid, 'b0000000-0000-0000-0000-000000000003'::uuid, 'contoh-editor-basic', 'public', true),
  ('d0000000-0000-0000-0000-000000000004'::uuid, 'b0000000-0000-0000-0000-000000000004'::uuid, 'contoh-editor-premium', 'per_guest', true)
) as i (id, order_id, slug, link_mode, countdown_enabled)
cross join (select id, layout_template from public.library_items where code = 'klasik') t
cross join lateral (select t.layout_template as layout) l
where i.order_id in (select id from demo_orders);

insert into public.guests (invitation_id, name, phone_number, group_name, access_token)
values
  ('d0000000-0000-0000-0000-000000000002', 'Bapak Hendra', '6281234567890', 'Teman Kerja', 'DemoTamuToken000000001'),
  ('d0000000-0000-0000-0000-000000000002', 'Ibu Wulan', '6281234567891', 'Keluarga Wanita', 'DemoTamuToken000000002'),
  ('d0000000-0000-0000-0000-000000000004', 'Tamu Editor', '6281234567892', null, 'DemoTamuToken000000003');
