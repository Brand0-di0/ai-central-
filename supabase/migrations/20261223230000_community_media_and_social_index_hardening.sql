-- Keep media metadata atomic: a post either has both fields or neither.
alter table public.posts
  add constraint posts_media_metadata_pair_check
  check ((media_path is null) = (media_type is null));

-- Cover foreign-key lookups and the social notification access patterns.
create index if not exists post_comments_user_created_idx
  on public.post_comments(user_id, created_at desc);
create index if not exists aic_notifications_actor_idx
  on public.aic_notifications(actor_id);
create index if not exists aic_notifications_comment_idx
  on public.aic_notifications(comment_id);
create index if not exists aic_notifications_post_idx
  on public.aic_notifications(post_id);
create index if not exists posts_media_path_idx
  on public.posts(media_path) where media_path is not null;
