-- AI Central: harden existing public-schema policies without weakening beta access.
-- Reconciled against the live Supabase policy names and predicates.
-- Keep the beta-access predicate on every write policy.

begin;

-- The event-trigger function is SECURITY DEFINER and must not be callable
-- through the public Data API by anonymous or authenticated clients.
revoke all on function public.rls_auto_enable() from public, anon, authenticated;

-- Preserve the beta gate while ensuring auth.uid() is evaluated once per statement.
drop policy if exists "Beta users can create their own posts" on public.posts;
create policy "Beta users can create their own posts"
  on public.posts for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and (select private.has_beta_access())
  );

drop policy if exists "Beta users can delete their own posts" on public.posts;
create policy "Beta users can delete their own posts"
  on public.posts for delete
  to authenticated
  using (
    (select auth.uid()) = user_id
    and (select private.has_beta_access())
  );

drop policy if exists "Beta users can create their own profile" on public.profiles;
create policy "Beta users can create their own profile"
  on public.profiles for insert
  to authenticated
  with check (
    (select auth.uid()) = id
    and (select private.has_beta_access())
  );

drop policy if exists "Beta users can update their own profile" on public.profiles;
create policy "Beta users can update their own profile"
  on public.profiles for update
  to authenticated
  using (
    (select auth.uid()) = id
    and (select private.has_beta_access())
  )
  with check (
    (select auth.uid()) = id
    and (select private.has_beta_access())
  );

create index if not exists posts_user_id_idx on public.posts (user_id);

commit;
