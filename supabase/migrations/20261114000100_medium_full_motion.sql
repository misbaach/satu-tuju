-- "Medium Full Motion" is the Medium package with Full Motion (price list), like Basic
-- Full Motion. It was created without the flag, so the editor refused Full Motion for it.
update public.packages
set includes_full_motion = true
where code = 'medium_full_motion';
