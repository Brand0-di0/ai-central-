-- AIC owner-controlled private profile allowlist.
-- Depends on 20261214000200_profile_ghost_mode.sql.

begin;

create table if not exists private.aic_private_viewers (
  owner_id uuid not null references auth.users(id) on delete cascade,
  viewer_id uuid not null references auth.users(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (owner_id, viewer_id),
  check (owner_id <> viewer_id)
);
revoke all on private.aic_private_viewers from public, anon, authenticated;

create or replace function private.can_view_profile(target_user_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = pg_catalog, public, auth, private
as $$
declare
  viewer_id uuid := auth.uid();
  target_visibility text;
begin
  if viewer_id is null then return false; end if;
  if viewer_id = target_user_id then return true; end if;

  select p.visibility into target_visibility
  from public.profiles p where p.id = target_user_id;

  if target_visibility = 'public' then return true; end if;
  if target_visibility = 'friends' then
    return private.are_aic_friends(viewer_id, target_user_id);
  end if;
  if target_visibility = 'private' then
    return exists (
      select 1 from private.aic_private_viewers v
      where v.owner_id = target_user_id and v.viewer_id = viewer_id
    );
  end if;
  return false;
end;
$$;

revoke all on function private.can_view_profile(uuid) from public, anon;
grant execute on function private.can_view_profile(uuid) to authenticated;

drop policy if exists "Beta users can read visible profiles" on public.profiles;
create policy "Beta users can read profiles allowed by owner"
  on public.profiles for select to authenticated
  using (
    (select private.has_beta_access())
    and (select private.can_view_profile(id))
  );

drop policy if exists "Beta users can read visible posts" on public.posts;
create policy "Beta users can read posts allowed by profile owner"
  on public.posts for select to authenticated
  using (
    (select private.has_beta_access())
    and (
      user_id = (select auth.uid())
      or (select private.can_view_profile(user_id))
    )
  );

commit;
