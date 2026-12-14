# AIC Project Market — Database Rollout

**Status:** the Project Market UI exists on `aic-foundation`. This document is a schema proposal only. The `projects` table does not exist in production, and no live database change has been made.

## 1. Table proposal

Create this through a reviewed Supabase migration after the closed-beta access/RLS migration is tested. It depends on `private.has_beta_access()` from `docs/closed-beta-rollout.md`.

```sql
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  description text not null check (char_length(description) between 1 and 1200),
  category text not null check (category in (
    'Web / Uygulama',
    'Oyun',
    'Yapay zekâ',
    'AI Manga',
    'AI Anime / Animasyon',
    '3D / Simülasyon',
    'Generatif sanat',
    'Eğitim',
    'Diğer'
  )),
  price_try numeric(10,2) not null default 0
    check (price_try >= 0 and price_try <= 100000),
  project_url text not null
    check (project_url ~* '^https?://[^[:space:]]+$'),
  status text not null default 'published'
    check (status in ('published', 'archived')),
  created_at timestamptz not null default now()
);

create index if not exists projects_published_created_idx
  on public.projects (created_at desc)
  where status = 'published';

create index if not exists projects_owner_created_idx
  on public.projects (owner_id, created_at desc);

alter table public.projects enable row level security;

create policy "Beta users can read published projects"
  on public.projects for select to authenticated
  using (
    (select private.has_beta_access())
    and (status = 'published' or owner_id = (select auth.uid()))
  );

create policy "Beta users can publish their own projects"
  on public.projects for insert to authenticated
  with check (
    (select private.has_beta_access())
    and owner_id = (select auth.uid())
  );

create policy "Beta users can update their own projects"
  on public.projects for update to authenticated
  using (
    (select private.has_beta_access())
    and owner_id = (select auth.uid())
  )
  with check (
    (select private.has_beta_access())
    and owner_id = (select auth.uid())
  );

create policy "Beta users can delete their own projects"
  on public.projects for delete to authenticated
  using (
    (select private.has_beta_access())
    and owner_id = (select auth.uid())
  );
```

## 2. Frontend contract

The current `index.html` expects these fields:

- `id`, `owner_id`, `title`, `description`, `category`, `price_try`, `project_url`, `created_at`.

The frontend filters by search text, category, and free/paid price. The owner can identify their own project. Links are validated again in the browser and only `http:` and `https:` protocols are rendered.

## 3. Important marketplace boundaries

- A listing is not a sale. The current UI only publishes a title, description, URL, and displayed price.
- Do not collect buyer payments until a supported marketplace/split-payment provider, refunds/disputes process, seller onboarding, and legal eligibility review are complete.
- The displayed 30% commission is illustrative UI only; it is not charged or recorded.
- Do not store card data, payment secrets, or seller payout credentials in this table.
- Do not add public/anonymous read policies while AIC is invite-only.
- Premium listing placement or paid promotion must be a separate entitlement and enforced server-side if introduced.

## 4. Verification checklist

Before enabling the page in a real beta:

1. Apply the beta-access migration in an isolated development database.
2. Apply this table/policy migration after the helper function exists.
3. Test an invited user can read published projects and publish their own.
4. Test a non-invited authenticated user cannot read or write projects.
5. Test a user cannot publish or edit a project with another user's `owner_id`.
6. Test archived projects are hidden from other beta users.
7. Verify the live site is not deployed until migrations and policies are reviewed.
