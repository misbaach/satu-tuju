-- Theme codes appear in gallery URLs (/contoh/<code>) and identify a theme, so they are unique.
-- Component codes are not: several rows may share a renderer code as variants
-- (same component, different defaults or labels).
create unique index library_items_theme_code_key
  on public.library_items (code)
  where kind = 'theme';
