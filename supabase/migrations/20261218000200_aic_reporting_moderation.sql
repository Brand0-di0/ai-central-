-- User reporting and private moderation audit foundation.
-- This migration is intentionally repository-only until reviewed and applied.
begin;

create table if not exists public.aic_content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  target_type text not null check (target_type in ('post','project','profile','direct_message','server','server_message')),
  target_id text not null check (char_length(target_id) between 1 and 180),
  reason text not null check (reason in ('spam','harassment','hate','impersonation','unsafe','copyright','other')),
  details text not null default '' check (char_length(details) <= 1500),
  status text not null default 'pending' check (status in ('pending','reviewing','actioned','dismissed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (reporter_id, target_type, target_id)
);

create index if not exists aic_content_reports_status_created_idx
  on public.aic_content_reports (status, created_at desc);
create index if not exists aic_content_reports_reporter_created_idx
  on public.aic_content_reports (reporter_id, created_at desc);

alter table public.aic_content_reports enable row level security;
revoke all on public.aic_content_reports from anon, authenticated;
grant insert, select on public.aic_content_reports to authenticated;
grant all on public.aic_content_reports to service_role;

drop policy if exists "reporters can create their own reports" on public.aic_content_reports;
create policy "reporters can create their own reports"
  on public.aic_content_reports for insert to authenticated
  with check ((select auth.uid()) = reporter_id);

drop policy if exists "reporters can read their own reports" on public.aic_content_reports;
create policy "reporters can read their own reports"
  on public.aic_content_reports for select to authenticated
  using ((select auth.uid()) = reporter_id);

create table if not exists public.aic_moderation_audit (
  id uuid primary key default gen_random_uuid(),
  report_id uuid references public.aic_content_reports(id) on delete set null,
  moderator_id uuid references auth.users(id) on delete set null,
  action text not null check (action in ('reviewed','dismissed','content_hidden','content_restored','user_warned','user_suspended','user_unsuspended')),
  target_type text not null check (target_type in ('post','project','profile','direct_message','server','server_message','user')),
  target_id text not null check (char_length(target_id) between 1 and 180),
  reason text not null default '' check (char_length(reason) <= 1500),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists aic_moderation_audit_target_created_idx
  on public.aic_moderation_audit (target_type, target_id, created_at desc);
create index if not exists aic_moderation_audit_report_idx
  on public.aic_moderation_audit (report_id) where report_id is not null;

alter table public.aic_moderation_audit enable row level security;
revoke all on public.aic_moderation_audit from anon, authenticated;
grant all on public.aic_moderation_audit to service_role;

commit;
