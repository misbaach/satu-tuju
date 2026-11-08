-- "Pengaturan RSVP": the customer's wording and limits on the RSVP section. Editor fields
-- for the team (block-schemas.ts rsvp).
update public.library_items
set props_schema = jsonb_set(
  props_schema,
  '{fields}',
  (props_schema -> 'fields') || jsonb_build_object(
    'question', '{"type": "text", "label": "Pertanyaan RSVP", "placeholder": "Apakah kamu akan hadir?"}'::jsonb,
    'attendLabel', '{"type": "text", "label": "Teks tombol datang"}'::jsonb,
    'declineLabel', '{"type": "text", "label": "Teks tombol tidak datang"}'::jsonb,
    'paxQuestion', '{"type": "text", "label": "Pertanyaan jumlah tamu"}'::jsonb,
    'maxPax', '{"type": "select", "label": "Maksimal orang per undangan", "options": [{"label": "1", "value": "1"}, {"label": "2", "value": "2"}, {"label": "3", "value": "3"}, {"label": "4", "value": "4"}, {"label": "5", "value": "5"}, {"label": "6", "value": "6"}, {"label": "7", "value": "7"}, {"label": "8", "value": "8"}, {"label": "9", "value": "9"}, {"label": "10", "value": "10"}]}'::jsonb,
    'eventChoice', '{"type": "radio", "label": "Pilihan acara", "options": [{"label": "Tampilkan", "value": "show"}, {"label": "Sembunyikan", "value": "hide"}]}'::jsonb,
    'attendMessage', '{"type": "textarea", "label": "Ucapan untuk tamu hadir"}'::jsonb,
    'declineMessage', '{"type": "textarea", "label": "Ucapan untuk tamu tidak hadir"}'::jsonb
  )
)
where kind = 'component' and code = 'rsvp';
