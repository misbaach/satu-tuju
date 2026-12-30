-- Theme "Safir" now follows the editor's colours and fonts ("Desain"). Until now it drew
-- its own and ignored them, so its template stored values the design never used (a
-- duller gold, Playfair). The template takes the design's real ones: the palette, Angelle
-- for titles, Poppins for text and Alex Brush for the handwritten accents.
--
-- Invitations made from the template still hold the old, unused values; shown as they
-- are, Playfair would replace Angelle. Those never customised (exactly the old palette and
-- fonts, in the draft and the published version separately) take the new values, so they
-- look the same as before. Any invitation whose colours or fonts were changed keeps them.

update public.library_items
set layout_template = jsonb_set(
  jsonb_set(
    layout_template,
    '{root,props,palette}',
    '{ "text": "#061536", "primary": "#1f68ba", "secondary": "#eba902", "background": "#f7eadc", "button": "#0b1f3b", "buttonText": "#f9e6d3" }'
  ),
  '{root,props,fonts}',
  '{ "heading": "angelle", "body": "poppins", "accent": "brush" }'
)
where kind = 'theme' and code = 'safir';

-- The customer guard blocks layout changes; this one is the team's, made here.
alter table public.invitations disable trigger invitations_guard_customer_update;

-- The old template values, as stored in every invitation copied from it.
with o as (
  select
    '{ "text": "#1d2c55", "button": "#1d3a78", "primary": "#2b56a5", "secondary": "#c9a14f", "background": "#f6ece0", "buttonText": "#f6ece0" }'::jsonb as palette,
    '{ "body": "sans", "accent": "script", "heading": "serif" }'::jsonb as fonts
)
update public.invitations i
set draft_layout = jsonb_set(
  jsonb_set(i.draft_layout, '{root,props,palette}', t.layout_template -> 'root' -> 'props' -> 'palette'),
  '{root,props,fonts}',
  t.layout_template -> 'root' -> 'props' -> 'fonts'
)
from o, public.library_items t
where t.kind = 'theme' and t.code = 'safir'
  and i.draft_layout -> 'root' -> 'props' ->> 'decor' = 'safir'
  and i.draft_layout -> 'root' -> 'props' -> 'palette' = o.palette
  and i.draft_layout -> 'root' -> 'props' -> 'fonts' = o.fonts;

with o as (
  select
    '{ "text": "#1d2c55", "button": "#1d3a78", "primary": "#2b56a5", "secondary": "#c9a14f", "background": "#f6ece0", "buttonText": "#f6ece0" }'::jsonb as palette,
    '{ "body": "sans", "accent": "script", "heading": "serif" }'::jsonb as fonts
)
update public.invitations i
set published_layout = jsonb_set(
  jsonb_set(i.published_layout, '{root,props,palette}', t.layout_template -> 'root' -> 'props' -> 'palette'),
  '{root,props,fonts}',
  t.layout_template -> 'root' -> 'props' -> 'fonts'
)
from o, public.library_items t
where t.kind = 'theme' and t.code = 'safir'
  and i.published_layout -> 'root' -> 'props' ->> 'decor' = 'safir'
  and i.published_layout -> 'root' -> 'props' -> 'palette' = o.palette
  and i.published_layout -> 'root' -> 'props' -> 'fonts' = o.fonts;

alter table public.invitations enable trigger invitations_guard_customer_update;
