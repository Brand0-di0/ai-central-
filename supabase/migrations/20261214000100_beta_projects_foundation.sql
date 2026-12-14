-- AIC closed-beta foundation: beta access, project market, and baseline hardening.
-- Review and test on an isolated database before applying to production.

begin;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table if not exists public.beta_access (
  user_id uuid primary key references auth.users(id) on delete cascade,
  granted_at timestamptz not null default now(),
  granted_by uuid references auth.users(id) on delete set null,
  expires_at timestamptz,
  revoked_at timestamptz,
  note text
);

create table if not exists public.beta_entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan text not null check (plan in ('pro')),
  status text not null default 'active' check (status in ('active','revoked','expired')),
  starts_at timestamptz not null default now(),
  expires_at timestamptz not null,
  granted_by uuid references auth.users(id) on delete set null,
  reason text,
  created_at timestamptz not null default now(),
  check (expires_at > starts_at)
);

create index if not exists beta_entitlements_user_expiry_idx
  on public.beta_entitlements (user_id, expires_at desc);

create or replace function private.has_beta_access()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select exists (
    select 1 from public.beta_access ba
    where ba.user_id = (select auth.uid())
      and ba.revoked_at is null
      and (ba.expires_at is null or ba.expires_at > now())
  );
$$;

revoke all on function private.has_beta_access() from public, anon;
grant execute on function private.has_beta_access() to authenticated;

alter table public.beta_access enable row level security;
alter table public.beta_entitlements enable row level security;

drop policy if exists "Users can read their own beta access" on public.beta_access;
create policy "Users can read their own beta access"
  on public.beta_access for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can read their own beta entitlements" on public.beta_entitlements;
create policy "Users can read their own beta entitlements"
  on public.beta_entitlements for select to authenticated
  using ((select auth.uid()) = user_id);

grant select on public.beta_access, public.beta_entitlements to authenticated;

-- Structured feedback submitted by invited beta testers.
create table if not exists public.beta_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('bug','idea','usability','performance','security','other')),
  severity text not null default 'normal' check (severity in ('low','normal','high','critical')),
  title text not null check (char_length(title) between 4 and 100),
  message text not null check (char_length(message) between 10 and 3000),
  created_at timestamptz not null default now()
);
create index if not exists beta_feedback_created_idx on public.beta_feedback (created_at desc);
create index if not exists beta_feedback_user_created_idx on public.beta_feedback (user_id, created_at desc);
alter table public.beta_feedback enable row level security;
create policy "Beta users can submit their own feedback"
  on public.beta_feedback for insert to authenticated
  with check ((select auth.uid()) = user_id and (select private.has_beta_access()));
create policy "Beta users can read their own feedback"
  on public.beta_feedback for select to authenticated
  using ((select auth.uid()) = user_id and (select private.has_beta_access()));
grant select, insert on public.beta_feedback to authenticated;

-- Restrict the existing social foundation to invited beta members.
alter table public.profiles enable row level security;
alter table public.posts enable row level security;

drop policy if exists "Profiles are viewable by everyone" on public.profiles;
drop policy if exists "Posts are viewable by everyone" on public.posts;
drop policy if exists "Users can create their own profile" on public.profiles;
drop policy if exists "Users can update their own profile" on public.profiles;
drop policy if exists "Users can create their own posts" on public.posts;
drop policy if exists "Users can delete their own posts" on public.posts;
drop policy if exists "Beta users can read profiles" on public.profiles;
drop policy if exists "Beta users can create their own profile" on public.profiles;
drop policy if exists "Beta users can update their own profile" on public.profiles;
drop policy if exists "Beta users can read posts" on public.posts;
drop policy if exists "Beta users can create their own posts" on public.posts;
drop policy if exists "Beta users can delete their own posts" on public.posts;

create policy "Beta users can read profiles"
  on public.profiles for select to authenticated
  using ((select private.has_beta_access()));

create policy "Beta users can create their own profile"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id and (select private.has_beta_access()));

create policy "Beta users can update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id and (select private.has_beta_access()))
  with check ((select auth.uid()) = id and (select private.has_beta_access()));

create policy "Beta users can read posts"
  on public.posts for select to authenticated
  using ((select private.has_beta_access()));

create policy "Beta users can create their own posts"
  on public.posts for insert to authenticated
  with check ((select auth.uid()) = user_id and (select private.has_beta_access()));

create policy "Beta users can delete their own posts"
  on public.posts for delete to authenticated
  using ((select auth.uid()) = user_id and (select private.has_beta_access()));

create index if not exists posts_user_id_idx on public.posts (user_id);

-- Project listings only; no payment capture or seller payout is enabled here.
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  description text not null check (char_length(description) between 1 and 1200),
  category text not null check (category in (
    'Web / Uygulama','Oyun','Yapay zekâ','AI Manga',
    'AI Anime / Animasyon','3D / Simülasyon','Generatif sanat','Eğitim','Diğer'
  )),
  price_try numeric(10,2) not null default 0 check (price_try >= 0 and price_try <= 100000),
  project_url text not null check (project_url ~* '^https?://[^[:space:]]+$'),
  status text not null default 'published' check (status in ('published','archived')),
  created_at timestamptz not null default now()
);

create index if not exists projects_published_created_idx
  on public.projects (created_at desc) where status = 'published';
create index if not exists projects_owner_created_idx
  on public.projects (owner_id, created_at desc);

alter table public.projects enable row level security;
drop policy if exists "Beta users can read published projects" on public.projects;
drop policy if exists "Beta users can publish their own projects" on public.projects;
drop policy if exists "Beta users can update their own projects" on public.projects;
drop policy if exists "Beta users can delete their own projects" on public.projects;

create policy "Beta users can read published projects"
  on public.projects for select to authenticated
  using ((select private.has_beta_access())
    and (status = 'published' or owner_id = (select auth.uid())));

create policy "Beta users can publish their own projects"
  on public.projects for insert to authenticated
  with check ((select private.has_beta_access()) and owner_id = (select auth.uid()));

create policy "Beta users can update their own projects"
  on public.projects for update to authenticated
  using ((select private.has_beta_access()) and owner_id = (select auth.uid()))
  with check ((select private.has_beta_access()) and owner_id = (select auth.uid()));

create policy "Beta users can delete their own projects"
  on public.projects for delete to authenticated
  using ((select private.has_beta_access()) and owner_id = (select auth.uid()));

grant select, insert, update, delete on public.projects to authenticated;

-- Keep the existing public helper from being callable through the Data API.
revoke all on function public.rls_auto_enable() from public, anon, authenticated;

commit;
