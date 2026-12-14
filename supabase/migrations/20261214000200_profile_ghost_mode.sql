-- AIC profile visibility / ghost mode.
-- Depends on 20261214000100_beta_projects_foundation.sql.
-- Friendships are intentionally not user-writable until the friend-request flow is implemented.

begin;

alter table public.profiles
  add column if not exists visibility text not null default 'public';

alter table public.profiles
  drop constraint if exists profiles_visibility_check;
alter table public.profiles
  add constraint profiles_visibility_check
  check (visibility in ('public', 'friends', 'private'));

create table if not exists public.aic_friendships (
  id uuid primary key default gen_random_uuid(),
  user_low uuid not null references auth.users(id) on delete cascade,
  user_high uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'blocked')),
  requested_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  check (user_low < user_high),
  check (requested_by in (user_low, user_high)),
  unique (user_low, user_high)
);

create index if not exists aic_friendships_accepted_pair_idx
  on public.aic_friendships (user_low, user_high)
  where status = 'accepted';

alter table public.aic_friendships enable row level security;
drop policy if exists "Users can read their own friendship rows" on public.aic_friendships;
create policy "Users can read their own friendship rows"
  on public.aic_friendships for select to authenticated
  using ((select auth.uid()) in (user_low, user_high));

revoke all on public.aic_friendships from anon, authenticated;
grant select on public.aic_friendships to authenticated;

create or replace function private.are_aic_friends(user_a uuid, user_b uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select exists (
    select 1
    from public.aic_friendships f
    where f.status = 'accepted'
      and f.user_low = least(user_a, user_b)
      and f.user_high = greatest(user_a, user_b)
  );
$$;

revoke all on function private.are_aic_friends(uuid, uuid) from public, anon;
grant execute on function private.are_aic_friends(uuid, uuid) to authenticated;

drop policy if exists "Beta users can read profiles" on public.profiles;
create policy "Beta users can read visible profiles"
  on public.profiles for select to authenticated
  using (
    (select private.has_beta_access())
    and (
      id = (select auth.uid())
      or visibility = 'public'
      or (
        visibility = 'friends'
        and (select private.are_aic_friends(auth.uid(), id))
      )
    )
  );

drop policy if exists "Beta users can read posts" on public.posts;
create policy "Beta users can read visible posts"
  on public.posts for select to authenticated
  using (
    (select private.has_beta_access())
    and (
      user_id = (select auth.uid())
      or exists (
        select 1
        from public.profiles p
        where p.id = posts.user_id
          and (
            p.visibility = 'public'
            or (
              p.visibility = 'friends'
              and (select private.are_aic_friends(auth.uid(), p.id))
            )
          )
      )
    )
  );

commit;
