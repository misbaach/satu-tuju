-- "Informasi Acara": events get an icon, a description and the day's dress code; the first
-- event card can carry the section title. Editor fields for the team (block-schemas.ts).
update public.library_items
set props_schema = jsonb_set(
  props_schema,
  '{fields}',
  (props_schema -> 'fields') || jsonb_build_object(
    'icon', '{"type": "select", "label": "Ikon acara", "options": [{"label": "Tanpa ikon", "value": "none"}, {"label": "Cincin", "value": "rings"}, {"label": "Masjid", "value": "mosque"}, {"label": "Gereja", "value": "church"}, {"label": "Bersulang", "value": "cheers"}, {"label": "Bunga", "value": "flower"}]}'::jsonb,
    'description', '{"type": "textarea", "label": "Deskripsi acara"}'::jsonb,
    'sectionTitle', '{"type": "text", "label": "Judul bagian (opsional)", "placeholder": "Hari Pernikahan"}'::jsonb,
    'sectionIntro', '{"type": "textarea", "label": "Pengantar bagian (opsional)"}'::jsonb,
    'dresscodeNote', '{"type": "textarea", "label": "Dresscode"}'::jsonb,
    'dresscodeColors', '{"type": "array", "label": "Warna dresscode", "max": 6, "itemLabel": "color", "fields": {"color": {"type": "text", "label": "Warna (hex)", "placeholder": "#b08d57"}}}'::jsonb
  )
)
where kind = 'component' and code = 'event';
