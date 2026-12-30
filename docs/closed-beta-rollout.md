# AIC Closed Beta and Temporary Pro Access

**Status:** historical design proposal; the closed-beta gate and database enforcement are deployed in the live project (verified 2026-12-30). This document's sample SQL is not the source of truth and must not be replayed. Live state: one confirmed Auth user, zero profiles, zero beta grants, no configured owner identity; founder bootstrap is still pending. PR #16 is merged, and GitHub Pages / main CI passed for merge commit `625b793db1ffecc529ff8ab8eb71a4975a164e8b`.

## 1. Launch behavior

- Public visitors see a closed-beta landing page and sign-in form.
- The beta landing page includes email/password account creation. Creating an Auth account does not grant beta access: the account remains behind the closed-beta gate until the verified owner grants access.
- A signed-in account is admitted only if a valid row exists in `public.beta_access`.
- Access checks fail closed if the table is missing, the row is absent, the grant is revoked, or its expiry has passed.
- Only admitted users can see the app pages and query beta-protected social data.
- The landing page explains that testers are selected and that selected testers may receive temporary Pro access.
- AIC's official social account handle is intentionally not invented; add it after the account is created.

The browser gate is only a presentation layer. **RLS is the actual security boundary** and must be enabled before the closed beta is considered secure.

## 2. Database schema proposal

This code block is a historical schema proposal only. The live schema is managed by versioned migrations in `supabase/migrations`; do not paste or replay this older SQL. Some object names and policies differ from the live implementation.

```sql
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

alter table public.beta_access enable row level security;
alter table public.beta_entitlements enable row level security;

create policy "Users can read their own beta access"
  on public.beta_access for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can read their own beta entitlements"
  on public.beta_entitlements for select to authenticated
  using ((select auth.uid()) = user_id);

-- No client INSERT/UPDATE/DELETE policies are intentionally created.
-- Grants and revocations are performed by a trusted admin workflow only.

create or replace function private.has_beta_access()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select exists (
    select 1
    from public.beta_access ba
    where ba.user_id = (select auth.uid())
      and ba.revoked_at is null
      and (ba.expires_at is null or ba.expires_at > now())
  );
$$;

revoke all on function private.has_beta_access() from public;
grant execute on function private.has_beta_access() to authenticated;

-- Remove the existing public-read policies on profiles and posts.
drop policy if exists "Profiles are viewable by everyone" on public.profiles;
drop policy if exists "Posts are viewable by everyone" on public.posts;

create policy "Beta users can read profiles"
  on public.profiles for select to authenticated
  using ((select private.has_beta_access()));

create policy "Beta users can create their own profile"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id and (select private.has_beta_access()));

drop policy if exists "Users can create their own profile" on public.profiles;
create policy "Beta users can update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id and (select private.has_beta_access()))
  with check ((select auth.uid()) = id and (select private.has_beta_access()));

drop policy if exists "Users can update their own profile" on public.profiles;

create policy "Beta users can read posts"
  on public.posts for select to authenticated
  using ((select private.has_beta_access()));

drop policy if exists "Users can create their own posts" on public.posts;
create policy "Beta users can create their own posts"
  on public.posts for insert to authenticated
  with check ((select auth.uid()) = user_id and (select private.has_beta_access()));

drop policy if exists "Users can delete their own posts" on public.posts;
create policy "Beta users can delete their own posts"
  on public.posts for delete to authenticated
  using ((select auth.uid()) = user_id and (select private.has_beta_access()));
```

Before applying, inspect the current policies and function privileges in the target project. The migration should be tested in an isolated Supabase development branch first. Keep the `private` schema out of exposed Data API schemas.

## 3. Invite workflow for the first testers

1. Owner selects a small group of trusted testers.
2. Invite each tester's email through Supabase Auth Dashboard; public sign-up remains disabled in the app.
3. After the tester accepts and their Auth user exists, retrieve that user's UUID in the dashboard.
4. Insert a matching `beta_access` row from the trusted SQL/admin environment.
5. If that tester is selected for Pro trial, insert a `beta_entitlements` row with an explicit expiry (for example, 14 days after start). The duration is a launch policy decision, not a hard-coded entitlement.
6. To revoke access, set `revoked_at = now()` on their `beta_access` row. To revoke Pro early, set its status to `revoked`.
7. Do not expose an admin grant/revoke endpoint to ordinary users.

## 4. Temporary Pro semantics

The current frontend reads an active, unexpired `pro` entitlement and displays a **Pro Deneme** label and expiry date. This is a display/inventory hook only. It does not unlock premium model usage, paid APIs, higher quotas or other Pro-only capabilities yet.

When real Pro features are built, every premium action must check entitlement server-side; hiding a button or trusting browser state is not authorization. Expired grants automatically stop qualifying because the expiry is checked on each session refresh.

## 5. Beta safety and operations

- Keep beta invite grants separate from Pro entitlements: beta access does not automatically mean Pro.
- Never put invite codes, admin secrets, service-role keys or provider API keys in the frontend.
- Do not collect testers' provider passwords, cookies or session tokens.
- Use a separate official AIC social account for announcements; publish the actual handle only after account creation and ownership verification.
- Provide testers a feedback channel and a way to report security/privacy issues.
- Keep test data minimal; explain that beta features may change and avoid collecting unnecessary personal information.
- Before public launch, remove the beta gate only after a deliberate release decision and a full RLS review.

## 6. Current implementation boundary

- `index.html`: closed-beta landing, sign-in, account creation gated by owner approval, profile/community/social, messaging, server, project, AI workspace, model centre, privacy, data export/settings and AIC surfaces.
- `beta_access` and `beta_entitlements` exist in the live schema with RLS. The founder has not yet been securely bound and no beta-access row has been granted.
- Public/profile/post access is protected by live RLS and beta-access checks; do not apply the historical policies above.
- No tester grants have been verified. Pro entitlement records exist, but premium feature enforcement is incomplete.
- Real payment processing and marketplace checkout/payouts remain disabled.
- Live short-video feed and private server-channel file attachments are deployed; runtime verification is tracked in the closed-beta test matrix.
