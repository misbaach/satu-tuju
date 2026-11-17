-- Only Safir is offered. The earlier example themes (Klasik, Minimalis, Senja, Hydrangea,
-- Gunungan and test themes) are removed for good; new themes are added by migration when
-- they are designed. Invitations built from a removed theme keep their own layout
-- (invitations.theme_id is set to null).
delete from public.library_items
where kind = 'theme' and code <> 'safir';

-- Packages that are no longer offered (Assisted, Premium and older ones) and that no
-- order uses. Packages behind existing orders stay, inactive.
delete from public.packages p
where not p.is_active
  and not exists (select 1 from public.orders o where o.package_id = p.id);
