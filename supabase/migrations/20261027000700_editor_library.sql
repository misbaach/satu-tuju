-- Editor groundwork.
-- 1. Event details live in the layout (event components), so the per-invitation event
--    columns from the first draft of the schema are unused and removed.
-- 2. The component library: one row per renderer `code`, with the defaults and the
--    editable fields (props_schema) the editor shows. Admins can change these rows
--    without a deploy; a new `code` still needs a renderer in src/components/invitation.

drop function public.get_published_invitation(text);

alter table public.invitations
  drop column event_name,
  drop column event_date,
  drop column event_time,
  drop column event_location,
  drop column greeting_text,
  drop column cover_photo_path;

create function public.get_published_invitation(p_slug text)
returns table (
  id uuid,
  slug text,
  link_mode public.link_mode,
  countdown_enabled boolean,
  published_layout jsonb,
  published_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select i.id, i.slug, i.link_mode, i.countdown_enabled, i.published_layout, i.published_at
  from public.invitations i
  where i.slug = p_slug
    and i.published_layout is not null
    and i.status <> 'archived';
$$;

revoke execute on function public.get_published_invitation(text) from public;
grant execute on function public.get_published_invitation(text) to anon, authenticated;

insert into public.library_items (kind, code, name, default_props, props_schema, sort_order)
values
  ('component', 'cover', 'Sampul', $json$
    { "eyebrow": "The Wedding of", "title": "Nama & Nama", "dateText": "", "guestGreeting": "Kepada Yth. Bapak/Ibu/Saudara/i" }
  $json$, $json$
    { "fields": {
      "eyebrow": { "type": "text", "label": "Teks kecil di atas" },
      "title": { "type": "text", "label": "Nama mempelai", "placeholder": "Andi & Ani" },
      "dateText": { "type": "text", "label": "Tanggal (teks bebas)", "placeholder": "Sabtu, 12 Desember 2026" },
      "guestGreeting": { "type": "text", "label": "Sapaan tamu" },
      "backgroundImage": { "type": "image", "label": "Foto latar" }
    } }
  $json$, 1),
  ('component', 'text', 'Teks (Pembuka, Kata & Doa, Penutup)', $json$
    { "title": "Judul", "body": "Tulis teks di sini.", "variant": "plain", "align": "center" }
  $json$, $json$
    { "fields": {
      "title": { "type": "text", "label": "Judul" },
      "body": { "type": "textarea", "label": "Isi" },
      "variant": { "type": "radio", "label": "Gaya", "options": [
        { "label": "Biasa", "value": "plain" }, { "label": "Kutipan", "value": "quote" } ] },
      "align": { "type": "radio", "label": "Perataan", "options": [
        { "label": "Kiri", "value": "left" }, { "label": "Tengah", "value": "center" }, { "label": "Kanan", "value": "right" } ] }
    } }
  $json$, 2),
  ('component', 'couple', 'Mempelai', $json$
    { "separator": "&", "partners": [
      { "name": "Mempelai Pria", "fullName": "", "parents": "" },
      { "name": "Mempelai Wanita", "fullName": "", "parents": "" } ] }
  $json$, $json$
    { "fields": {
      "partners": { "type": "array", "label": "Mempelai", "itemLabel": "name", "min": 2, "max": 2, "fields": {
        "name": { "type": "text", "label": "Nama panggilan" },
        "fullName": { "type": "text", "label": "Nama lengkap & gelar" },
        "parents": { "type": "text", "label": "Orang tua", "placeholder": "Putra dari Bapak ... & Ibu ..." },
        "photo": { "type": "image", "label": "Foto" } } },
      "separator": { "type": "text", "label": "Pemisah" }
    } }
  $json$, 3),
  ('component', 'event', 'Acara & Lokasi', $json$
    { "title": "Akad Nikah", "date": "2027-01-01", "startTime": "09:00", "timeZone": "WIB", "venue": "Nama tempat", "address": "" }
  $json$, $json$
    { "fields": {
      "title": { "type": "text", "label": "Nama acara" },
      "date": { "type": "date", "label": "Tanggal" },
      "startTime": { "type": "time", "label": "Jam mulai" },
      "endTime": { "type": "time", "label": "Jam selesai (opsional)" },
      "timeZone": { "type": "radio", "label": "Zona waktu", "options": [
        { "label": "WIB", "value": "WIB" }, { "label": "WITA", "value": "WITA" }, { "label": "WIT", "value": "WIT" } ] },
      "venue": { "type": "text", "label": "Tempat" },
      "address": { "type": "textarea", "label": "Alamat" },
      "mapsUrl": { "type": "url", "label": "Link Google Maps" }
    } }
  $json$, 4),
  ('component', 'countdown', 'Hitung Mundur', $json$
    { "title": "Menuju Hari Bahagia", "target": "2027-01-01T09:00:00+07:00" }
  $json$, $json$
    { "fields": {
      "title": { "type": "text", "label": "Judul" },
      "target": { "type": "datetime", "label": "Waktu acara" }
    } }
  $json$, 5),
  ('component', 'gallery', 'Galeri Foto', $json$
    { "title": "Galeri", "photos": [] }
  $json$, $json$
    { "fields": {
      "title": { "type": "text", "label": "Judul" },
      "photos": { "type": "array", "label": "Foto", "max": 30, "fields": {
        "photo": { "type": "image", "label": "Foto" } } }
    } }
  $json$, 6);
