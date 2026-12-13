-- AI Central: harden existing public-schema policies.
-- Review and apply this migration to the linked Supabase project before release.
-- This file is committed to a development branch; it is NOT applied automatically.

begin;

-- The event-trigger function is SECURITY DEFINER and should not be callable
-- through the public Data API by anonymous or authenticated clients.
revoke all on function public.rls_auto_enable() from public, anon, authenticated;

-- Avoid evaluating auth.uid() once per row in policy expressions.
drop policy if exists "Users can create their own posts" on public.posts;
create policy "Users can create their own posts"
  on public.posts for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own posts" on public.posts;
create policy "Users can delete their own posts"
  on public.posts for delete
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own profile" on public.profiles;
create policy "Users can create their own profile"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Supports joins and owner-scoped deletion as the community grows.
create index if not exists posts_user_id_idx on public.posts (user_id);

commit;
