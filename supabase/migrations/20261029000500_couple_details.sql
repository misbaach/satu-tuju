-- "Informasi Mempelai": the customer fills the couple section on its own page, so their
-- data can be saved one part at a time before it is sent to the team.

-- A saved draft has data but no submission yet.
alter table public.invitations drop constraint invitations_brief_complete;

-- Customer: save the data so far without sending it to the team (status unchanged).
create function public.save_invitation_brief_draft(p_invitation_id uuid, p_brief jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.invitations
  set brief = p_brief, updated_at = now()
  where id = p_invitation_id
    and owner_id = (select auth.uid())
    and production_status <> 'approved';

  if not found then
    raise exception 'Data undangan tidak bisa diubah.' using errcode = 'P0001';
  end if;
end;
$$;

revoke execute on function public.save_invitation_brief_draft(uuid, jsonb) from public, anon;
grant execute on function public.save_invitation_brief_draft(uuid, jsonb) to authenticated;

-- Editor fields for the new couple options (block-schemas.ts: title, intro, order, photos,
-- and per person bio, parentsShown).
update public.library_items
set props_schema = jsonb_set(
  jsonb_set(
    props_schema,
    '{fields}',
    jsonb_build_object(
      'title', '{"type": "text", "label": "Judul", "placeholder": "Assalamu''alaikum Wr. Wb."}'::jsonb,
      'intro', '{"type": "textarea", "label": "Sub-judul"}'::jsonb,
      'order', '{"type": "radio", "label": "Urutan", "options": [{"label": "Pria dulu", "value": "groom_first"}, {"label": "Wanita dulu", "value": "bride_first"}]}'::jsonb,
      'photos', '{"type": "radio", "label": "Foto profil", "options": [{"label": "Tampilkan", "value": "show"}, {"label": "Sembunyikan", "value": "hide"}]}'::jsonb
    ) || (props_schema -> 'fields')
  ),
  '{fields,partners,fields}',
  (props_schema -> 'fields' -> 'partners' -> 'fields') || jsonb_build_object(
    'parentsShown', '{"type": "radio", "label": "Nama orang tua", "options": [{"label": "Tampilkan", "value": "show"}, {"label": "Sembunyikan", "value": "hide"}]}'::jsonb,
    'bio', '{"type": "textarea", "label": "Bio/deskripsi"}'::jsonb
  )
)
where kind = 'component'
  and code = 'couple'
  and props_schema -> 'fields' ? 'partners';
