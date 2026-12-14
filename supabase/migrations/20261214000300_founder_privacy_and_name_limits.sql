-- AIC founder identity, founder-only visibility allowlist, and server-enforced name-change limits.
-- Apply only after reviewing migrations 001 and 002 in an isolated database.

begin;

create table if not exists public.aic_owner_identity (
  singleton boolean primary key default true check (singleton),
  owner_user_id uuid not null unique references auth.users(id) on delete restrict,
  initialized_at timestamptz not null default now()
);
alter table public.aic_owner_identity enable row level security;
revoke all on public.aic_owner_identity from public, anon, authenticated;

create table if not exists public.aic_private_viewers (
  owner_id uuid not null references auth.users(id) on delete cascade,
  viewer_id uuid not null references auth.users(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (owner_id, viewer_id),
  check (owner_id <> viewer_id)
);
alter table public.aic_private_viewers enable row level security;
revoke all on public.aic_private_viewers from public, anon, authenticated;

create or replace function private.is_aic_owner()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select exists (
    select 1 from public.aic_owner_identity oi
    where oi.singleton = true and oi.owner_user_id = (select auth.uid())
  );
$$;
revoke all on function private.is_aic_owner() from public, anon;
grant execute on function private.is_aic_owner() to authenticated;

create or replace function private.has_beta_access()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select private.is_aic_owner() or exists (
    select 1 from public.beta_access ba
    where ba.user_id = (select auth.uid())
      and ba.revoked_at is null
      and (ba.expires_at is null or ba.expires_at > now())
  );
$$;
revoke all on function private.has_beta_access() from public, anon;
grant execute on function private.has_beta_access() to authenticated;

create or replace function private.can_view_profile(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select
    (select auth.uid()) = target_user_id
    or private.is_aic_owner()
    or exists (
      select 1
      from public.aic_owner_identity oi
      join public.aic_private_viewers pv
        on pv.owner_id = oi.owner_user_id
       and pv.viewer_id = (select auth.uid())
      where oi.singleton = true
        and oi.owner_user_id = target_user_id
    )
    or (
      not exists (
        select 1 from public.aic_owner_identity oi
        where oi.singleton = true and oi.owner_user_id = target_user_id
      )
      and exists (
        select 1 from public.profiles p
        where p.id = target_user_id
          and (
            p.visibility = 'public'
            or (
              p.visibility = 'friends'
              and private.are_aic_friends((select auth.uid()), target_user_id)
            )
          )
      )
    );
$$;
revoke all on function private.can_view_profile(uuid) from public, anon;
grant execute on function private.can_view_profile(uuid) to authenticated;

drop policy if exists "Beta users can read visible profiles" on public.profiles;
drop policy if exists "Beta users can read profiles" on public.profiles;
create policy "Beta users can read permitted profiles"
  on public.profiles for select to authenticated
  using (
    (select private.has_beta_access())
    and (select private.can_view_profile(id))
  );

drop policy if exists "Beta users can read visible posts" on public.posts;
drop policy if exists "Beta users can read posts" on public.posts;
create policy "Beta users can read permitted posts"
  on public.posts for select to authenticated
  using (
    (select private.has_beta_access())
    and (select private.can_view_profile(user_id))
  );

-- Keep a private audit trail; clients cannot read or modify these rows.
create table if not exists private.profile_name_change_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  change_kind text not null check (change_kind in ('username', 'display_name')),
  changed_at timestamptz not null default now()
);
create index if not exists profile_name_events_user_kind_time_idx
  on private.profile_name_change_events (user_id, change_kind, changed_at desc);
revoke all on private.profile_name_change_events from public, anon, authenticated;

create or replace function private.enforce_profile_name_change_limits()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, auth, private
as $$
declare
  actor_id uuid;
  recent_count integer;
begin
  actor_id := coalesce((select auth.uid()), new.id);
  if actor_id <> new.id then
    raise exception 'Profile owner mismatch' using errcode = '42501';
  end if;

  if private.is_aic_owner() then
    return new;
  end if;

  if old.username is distinct from new.username then
    if exists (
      select 1 from private.profile_name_change_events e
      where e.user_id = new.id
        and e.change_kind = 'username'
        and e.changed_at > now() - interval '7 days'
    ) then
      raise exception 'AIC_USERNAME_COOLDOWN: username can change once every 7 days'
        using errcode = 'P0001';
    end if;
    insert into private.profile_name_change_events(user_id, change_kind)
      values (new.id, 'username');
  end if;

  if old.display_name is distinct from new.display_name then
    select count(*) into recent_count
    from private.profile_name_change_events e
    where e.user_id = new.id
      and e.change_kind = 'display_name'
      and e.changed_at > now() - interval '3 days';
    if recent_count >= 2 then
      raise exception 'AIC_DISPLAY_NAME_LIMIT: display name can change at most twice in 3 days'
        using errcode = 'P0001';
    end if;
    insert into private.profile_name_change_events(user_id, change_kind)
      values (new.id, 'display_name');
  end if;

  return new;
end;
$$;
revoke all on function private.enforce_profile_name_change_limits() from public, anon, authenticated;

drop trigger if exists profiles_enforce_name_change_limits on public.profiles;
create trigger profiles_enforce_name_change_limits
  before update of username, display_name on public.profiles
  for each row execute function private.enforce_profile_name_change_limits();

commit;
