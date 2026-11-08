-- Components seen on common Indonesian wedding invitations: love story, digital gift
-- (amplop digital), RSVP and wishes. Couple gets Instagram handles, events a live stream.
-- RSVP and wishes only work on personal (per-guest) links; the editor hides them elsewhere.

update public.library_items
set props_schema = $json$
  { "fields": {
    "partners": { "type": "array", "label": "Mempelai", "itemLabel": "name", "min": 2, "max": 2, "fields": {
      "name": { "type": "text", "label": "Nama panggilan" },
      "fullName": { "type": "text", "label": "Nama lengkap & gelar" },
      "parents": { "type": "text", "label": "Orang tua", "placeholder": "Putra dari Bapak ... & Ibu ..." },
      "instagram": { "type": "text", "label": "Instagram (opsional)", "placeholder": "username" },
      "photo": { "type": "image", "label": "Foto" } } },
    "separator": { "type": "text", "label": "Pemisah" }
  } }
$json$
where kind = 'component' and code = 'couple';

update public.library_items
set props_schema = jsonb_set(
  props_schema,
  '{fields,streamUrl}',
  '{ "type": "url", "label": "Link siaran langsung (opsional)", "placeholder": "https://instagram.com/..." }'
)
where kind = 'component' and code = 'event';

insert into public.library_items (kind, code, name, default_props, props_schema, sort_order)
values
  ('component', 'story', 'Cerita Cinta', $json$
    { "title": "Cerita Kami", "chapters": [
      { "title": "Awal Bertemu", "body": "Ceritakan bagaimana kalian pertama kali bertemu." },
      { "title": "Lamaran", "body": "Ceritakan momen lamaran." } ] }
  $json$, $json$
    { "fields": {
      "title": { "type": "text", "label": "Judul" },
      "chapters": { "type": "array", "label": "Bagian cerita", "itemLabel": "title", "min": 1, "max": 6, "fields": {
        "title": { "type": "text", "label": "Judul bagian" },
        "body": { "type": "textarea", "label": "Cerita" },
        "photo": { "type": "image", "label": "Foto (opsional)" } } }
    } }
  $json$, 7),
  ('component', 'gift', 'Amplop Digital & Kado', $json$
    { "title": "Amplop Digital", "intro": "Doa restu Anda merupakan karunia yang sangat berarti bagi kami. Bagi yang ingin memberikan tanda kasih, dapat melalui:",
      "accounts": [ { "bank": "BCA", "number": "1234567890", "holder": "Nama Pemilik" } ],
      "recipient": "", "address": "" }
  $json$, $json$
    { "fields": {
      "title": { "type": "text", "label": "Judul" },
      "intro": { "type": "textarea", "label": "Kata pengantar" },
      "accounts": { "type": "array", "label": "Rekening / e-wallet", "itemLabel": "bank", "max": 4, "fields": {
        "bank": { "type": "text", "label": "Bank / e-wallet", "placeholder": "BCA, Mandiri, DANA, ..." },
        "number": { "type": "text", "label": "Nomor" },
        "holder": { "type": "text", "label": "Atas nama" } } },
      "recipient": { "type": "text", "label": "Penerima kado (opsional)" },
      "address": { "type": "textarea", "label": "Alamat kirim kado (opsional)" }
    } }
  $json$, 8),
  ('component', 'rsvp', 'RSVP (Konfirmasi Kehadiran)', $json$
    { "title": "Konfirmasi Kehadiran", "intro": "Mohon konfirmasi kehadiran Anda." }
  $json$, $json$
    { "fields": {
      "title": { "type": "text", "label": "Judul" },
      "intro": { "type": "textarea", "label": "Keterangan" }
    } }
  $json$, 9),
  ('component', 'wishes', 'Ucapan & Doa', $json$
    { "title": "Ucapan & Doa", "intro": "Kirimkan ucapan dan doa terbaik untuk kami." }
  $json$, $json$
    { "fields": {
      "title": { "type": "text", "label": "Judul" },
      "intro": { "type": "textarea", "label": "Keterangan" }
    } }
  $json$, 10);
