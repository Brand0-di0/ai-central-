-- Keep trigger-only SECURITY DEFINER function inaccessible through PostgREST.
revoke all on function public.track_aic_friendship_message_streak() from public, anon, authenticated;
drop policy if exists "Friends can read their streaks" on public.aic_friendship_streaks;
create policy "Friends can read their streaks" on public.aic_friendship_streaks for select to authenticated using (
  exists(select 1 from public.aic_friendships f where f.id=friendship_id and f.status='accepted'
    and (select auth.uid()) in (f.user_low,f.user_high))
);
drop policy if exists "Users remove own reposts" on public.post_reposts;
create policy "Users remove own reposts" on public.post_reposts for delete to authenticated using(user_id=(select auth.uid()));
drop policy if exists "Users repost visible posts" on public.post_reposts;
create policy "Users repost visible posts" on public.post_reposts for insert to authenticated with check (
  user_id=(select auth.uid()) and exists(select 1 from public.posts p where p.id=post_id)
);
