begin;
create table if not exists public.aic_guardian_runs (
  id uuid primary key default gen_random_uuid(),
  trigger_source text not null check (trigger_source in ('hourly','manual')),
  status text not null default 'running' check (status in ('running','completed','warning','failed')),
  summary jsonb not null default '{}'::jsonb,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);
create table if not exists public.aic_guardian_findings (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.aic_guardian_runs(id) on delete cascade,
  severity text not null check (severity in ('info','warning','critical')),
  category text not null,
  title text not null check (char_length(title) between 3 and 160),
  detail text not null check (char_length(detail) between 3 and 1200),
  recommendation text not null check (char_length(recommendation) between 3 and 1200),
  fingerprint text not null,
  created_at timestamptz not null default now(),
  unique (run_id,fingerprint)
);
create table if not exists public.aic_guardian_proposals (
  id uuid primary key default gen_random_uuid(),
  finding_id uuid not null references public.aic_guardian_findings(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 160),
  description text not null check (char_length(description) between 3 and 1200),
  proposed_action jsonb not null default '{}'::jsonb,
  status text not null default 'proposed' check (status in ('proposed','approved','rejected')),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists aic_guardian_runs_started_idx on public.aic_guardian_runs(started_at desc);
create index if not exists aic_guardian_findings_run_idx on public.aic_guardian_findings(run_id,created_at desc);
create index if not exists aic_guardian_proposals_status_idx on public.aic_guardian_proposals(status,created_at desc);
alter table public.aic_guardian_runs enable row level security;
alter table public.aic_guardian_findings enable row level security;
alter table public.aic_guardian_proposals enable row level security;
revoke all on public.aic_guardian_runs,public.aic_guardian_findings,public.aic_guardian_proposals from public,anon,authenticated;
commit;