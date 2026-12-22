alter table public.aic_guardian_proposals
  add column if not exists resolved_at timestamptz;

alter table public.aic_guardian_proposals
  drop constraint if exists aic_guardian_proposals_status_check;

alter table public.aic_guardian_proposals
  add constraint aic_guardian_proposals_status_check
  check (status = any (array['proposed','approved','rejected','resolved']::text[]));
