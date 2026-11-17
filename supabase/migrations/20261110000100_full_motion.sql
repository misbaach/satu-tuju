-- "Full Motion": the invitation animates (sections reveal on scroll, the cover photo
-- drifts, ornaments sway, the opening screen lifts away). Standard Motion stays still.
-- For now only Basic Full Motion includes it; Medium/Pro follow when their tiers are final.

alter table public.packages
  add column includes_full_motion boolean not null default false;

comment on column public.packages.includes_full_motion is
  'The editor may set the invitation theme to motion = full (see src/domain/invitation/motion.ts).';

update public.packages
set includes_full_motion = true, updated_at = now()
where code = 'basic_full_motion';
