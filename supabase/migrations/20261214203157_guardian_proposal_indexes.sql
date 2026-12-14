begin;
create index if not exists aic_guardian_proposals_finding_idx on public.aic_guardian_proposals(finding_id);
create index if not exists aic_guardian_proposals_reviewed_by_idx on public.aic_guardian_proposals(reviewed_by);
commit;