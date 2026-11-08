-- "Galeri Foto & Video": the gallery gets an intro, and a YouTube video component is
-- added (advanced media: only packages with "Video & animasi" can use it).

update public.library_items
set props_schema = jsonb_set(
  props_schema,
  '{fields}',
  (props_schema -> 'fields') || jsonb_build_object(
    'intro', '{"type": "textarea", "label": "Deskripsi"}'::jsonb
  )
)
where kind = 'component' and code = 'gallery';

insert into public.library_items (kind, code, name, is_advanced_media, default_props, props_schema, sort_order)
values (
  'component', 'video', 'Galeri Video', true,
  $json$ { "title": "Galeri Video", "intro": "", "videos": [{ "title": "", "url": "https://youtu.be/dQw4w9WgXcQ" }] } $json$,
  $json$ {
    "fields": {
      "title": { "type": "text", "label": "Judul" },
      "intro": { "type": "textarea", "label": "Deskripsi" },
      "videos": {
        "type": "array", "label": "Video", "min": 1, "max": 6, "itemLabel": "title",
        "fields": {
          "title": { "type": "text", "label": "Judul video" },
          "url": { "type": "url", "label": "Link YouTube", "placeholder": "https://youtu.be/..." }
        }
      }
    }
  } $json$,
  6
);
