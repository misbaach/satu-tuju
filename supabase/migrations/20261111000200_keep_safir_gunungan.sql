-- The theme gallery offers only Safir and Gunungan for now. The other themes are archived
-- (is_active = false), the same as "Arsipkan" in the admin library: they disappear from
-- /contoh, the editor's theme list and ordering, while invitations already built from
-- them keep their layout. Reactivate one from the admin library to offer it again.

update public.library_items
set is_active = false, updated_at = now()
where kind = 'theme'
  and code not in ('safir', 'gunungan')
  and is_active;

update public.library_items
set sort_order = case code when 'safir' then 0 else 1 end, updated_at = now()
where kind = 'theme' and code in ('safir', 'gunungan');
