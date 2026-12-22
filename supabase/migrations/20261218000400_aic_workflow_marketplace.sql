-- User-published workflow marketplace (declarative recipes only; no executable uploads).
begin;

create table if not exists public.aic_workflows (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 100),
  description text not null default '' check (char_length(description) <= 2000),
  category text not null default 'general' check (category in ('writing','coding','study','design','manga','productivity','general')),
  manifest jsonb not null default '{}'::jsonb check (jsonb_typeof(manifest)='object'),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists aic_workflows_status_created_idx on public.aic_workflows(status,created_at desc);
create index if not exists aic_workflows_owner_created_idx on public.aic_workflows(owner_id,created_at desc);

create table if not exists public.aic_workflow_installs (
  id uuid primary key default gen_random_uuid(),
  workflow_id uuid not null references public.aic_workflows(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  enabled boolean not null default true,
  user_config jsonb not null default '{}'::jsonb check (jsonb_typeof(user_config)='object'),
  installed_at timestamptz not null default now(),
  unique(workflow_id,user_id)
);
create index if not exists aic_workflow_installs_user_idx on public.aic_workflow_installs(user_id,installed_at desc);

alter table public.aic_workflows enable row level security;
alter table public.aic_workflow_installs enable row level security;
revoke all on public.aic_workflows,public.aic_workflow_installs from anon;
grant select,insert,update,delete on public.aic_workflows to authenticated;
grant select,insert,delete on public.aic_workflow_installs to authenticated;
revoke update on public.aic_workflow_installs from authenticated;
grant update(enabled,user_config) on public.aic_workflow_installs to authenticated;

drop policy if exists "published workflows are visible and owners manage own" on public.aic_workflows;
create policy "published workflows are visible and owners manage own" on public.aic_workflows
for select to authenticated using (status='published' or owner_id=(select auth.uid()));
drop policy if exists "users create own workflows" on public.aic_workflows;
create policy "users create own workflows" on public.aic_workflows
for insert to authenticated with check (owner_id=(select auth.uid()));
drop policy if exists "owners update own workflows" on public.aic_workflows;
create policy "owners update own workflows" on public.aic_workflows
for update to authenticated using (owner_id=(select auth.uid())) with check (owner_id=(select auth.uid()));
drop policy if exists "owners delete own workflows" on public.aic_workflows;
create policy "owners delete own workflows" on public.aic_workflows
for delete to authenticated using (owner_id=(select auth.uid()));

drop policy if exists "users manage own workflow installs" on public.aic_workflow_installs;
drop policy if exists "users read own workflow installs" on public.aic_workflow_installs;
drop policy if exists "users install published workflows" on public.aic_workflow_installs;
drop policy if exists "users update own workflow installs" on public.aic_workflow_installs;
drop policy if exists "users remove own workflow installs" on public.aic_workflow_installs;

create policy "users read own workflow installs" on public.aic_workflow_installs
for select to authenticated using (user_id=(select auth.uid()));

create policy "users install published workflows" on public.aic_workflow_installs
for insert to authenticated with check (
  user_id=(select auth.uid()) and exists(
    select 1 from public.aic_workflows w where w.id=workflow_id and w.status='published'
  )
);

-- Existing installs remain manageable if their publisher later archives a workflow.
create policy "users update own workflow installs" on public.aic_workflow_installs
for update to authenticated using (user_id=(select auth.uid()))
with check (user_id=(select auth.uid()));

create policy "users remove own workflow installs" on public.aic_workflow_installs
for delete to authenticated using (user_id=(select auth.uid()));

commit;
