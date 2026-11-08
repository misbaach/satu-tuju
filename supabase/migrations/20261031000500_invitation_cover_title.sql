-- The cover is not always the first block. Keep its title as a generated column so the
-- admin list reads the right value without pulling the whole layout.
create function private.invitation_cover_title(layout jsonb)
returns text
language sql
immutable
set search_path = ''
as $$
  select block->'props'->>'title'
  from jsonb_array_elements(coalesce(layout->'content', '[]'::jsonb)) as block
  where block->>'type' = 'cover'
  limit 1;
$$;

alter table public.invitations
  add column cover_title text
  generated always as (private.invitation_cover_title(draft_layout)) stored;
