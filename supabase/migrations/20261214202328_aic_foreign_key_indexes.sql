begin;
create index if not exists aic_direct_messages_sender_idx on public.aic_direct_messages(sender_id);
create index if not exists aic_friendships_requested_by_idx on public.aic_friendships(requested_by);
create index if not exists aic_friendships_user_high_idx on public.aic_friendships(user_high);
create index if not exists aic_private_viewers_viewer_idx on public.aic_private_viewers(viewer_id);
create index if not exists beta_access_granted_by_idx on public.beta_access(granted_by);
create index if not exists beta_entitlements_granted_by_idx on public.beta_entitlements(granted_by);
commit;