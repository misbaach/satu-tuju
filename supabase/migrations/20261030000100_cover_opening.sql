-- "Cover" and "Cover Pembuka": the cover gets a logo, a line under the date and a
-- portrait photo for phones. The opening screen settings live in the theme (root props).

update public.library_items
set props_schema = jsonb_set(
  props_schema,
  '{fields}',
  (props_schema -> 'fields') || jsonb_build_object(
    'bottomText', '{"type": "text", "label": "Teks bawah"}'::jsonb,
    'logo', '{"type": "image", "label": "Logo"}'::jsonb,
    'backgroundImageMobile', '{"type": "image", "label": "Foto latar (HP)"}'::jsonb
  )
)
where kind = 'component' and code = 'cover';
