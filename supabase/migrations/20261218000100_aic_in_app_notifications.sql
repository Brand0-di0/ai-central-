begin;

create table if not exists public.aic_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references auth.users(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  kind text not null check (kind in ('friend_request','friend_accepted','direct_message','server_message')),
  title text not null check (char_length(title) between 1 and 120),
  body text not null default '' check (char_length(body) <= 240),
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index if not exists aic_notifications_recipient_created_idx
  on public.aic_notifications(recipient_id, created_at desc);
create index if not exists aic_notifications_unread_idx
  on public.aic_notifications(recipient_id, created_at desc)
  where read_at is null;

alter table public.aic_notifications enable row level security;
drop policy if exists "Users can read their own AIC notifications" on public.aic_notifications;
create policy "Users can read their own AIC notifications"
  on public.aic_notifications for select to authenticated
  using (recipient_id = (select auth.uid()) and (select private.has_beta_access()));
drop policy if exists "Users can mark their own AIC notifications read" on public.aic_notifications;
create policy "Users can mark their own AIC notifications read"
  on public.aic_notifications for update to authenticated
  using (recipient_id = (select auth.uid()) and (select private.has_beta_access()))
  with check (recipient_id = (select auth.uid()) and (select private.has_beta_access()));

grant select on public.aic_notifications to authenticated;
grant update(read_at) on public.aic_notifications to authenticated;
revoke all on public.aic_notifications from anon;

create or replace function private.notify_aic_friendship_event()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  recipient uuid;
  actor uuid;
begin
  if tg_op = 'INSERT' and new.status = 'pending' then
    actor := new.requested_by;
    recipient := case when actor = new.user_low then new.user_high else new.user_low end;
    insert into public.aic_notifications(recipient_id, actor_id, kind, title, body, entity_id)
    values (recipient, actor, 'friend_request', 'Yeni arkadaşlık isteği', 'Bir kullanıcı seninle arkadaş olmak istiyor.', actor);
  elsif tg_op = 'UPDATE' and old.status = 'pending' and new.status = 'accepted' then
    actor := auth.uid();
    if actor is not null and actor <> new.requested_by then
      insert into public.aic_notifications(recipient_id, actor_id, kind, title, body, entity_id)
      values (new.requested_by, actor, 'friend_accepted', 'Arkadaşlık isteğin kabul edildi', 'Artık arkadaşsınız.', actor);
    end if;
  end if;
  return new;
end;
$$;

create or replace function private.notify_aic_direct_message()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  recipient uuid;
begin
  select case when c.user_low = new.sender_id then c.user_high else c.user_low end
    into recipient
  from public.aic_direct_conversations c
  where c.id = new.conversation_id;
  if recipient is not null then
    insert into public.aic_notifications(recipient_id, actor_id, kind, title, body, entity_id)
    values (recipient, new.sender_id, 'direct_message', 'Yeni özel mesaj', 'Sana yeni bir mesaj gönderildi.', new.conversation_id);
  end if;
  return new;
end;
$$;

create or replace function private.notify_aic_server_message()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  target_server uuid;
  target_channel text;
begin
  select c.server_id, c.name into target_server, target_channel
  from public.aic_server_channels c
  where c.id = new.channel_id;
  if target_server is not null then
    insert into public.aic_notifications(recipient_id, actor_id, kind, title, body, entity_id, metadata)
    select m.user_id, new.sender_id, 'server_message', 'Sunucuda yeni mesaj',
      '#' || target_channel || ' kanalında yeni bir mesaj var.', target_server,
      jsonb_build_object('server_id', target_server, 'channel_id', new.channel_id)
    from public.aic_server_members m
    where m.server_id = target_server and m.user_id <> new.sender_id;
  end if;
  return new;
end;
$$;

revoke all on function private.notify_aic_friendship_event() from public, anon, authenticated;
revoke all on function private.notify_aic_direct_message() from public, anon, authenticated;
revoke all on function private.notify_aic_server_message() from public, anon, authenticated;

drop trigger if exists aic_friendship_notification_insert on public.aic_friendships;
create trigger aic_friendship_notification_insert
  after insert on public.aic_friendships
  for each row execute function private.notify_aic_friendship_event();
drop trigger if exists aic_friendship_notification_accept on public.aic_friendships;
create trigger aic_friendship_notification_accept
  after update of status on public.aic_friendships
  for each row execute function private.notify_aic_friendship_event();
drop trigger if exists aic_direct_message_notification on public.aic_direct_messages;
create trigger aic_direct_message_notification
  after insert on public.aic_direct_messages
  for each row execute function private.notify_aic_direct_message();
drop trigger if exists aic_server_message_notification on public.aic_server_messages;
create trigger aic_server_message_notification
  after insert on public.aic_server_messages
  for each row execute function private.notify_aic_server_message();

-- Enable row-change delivery for the signed-in recipient's notification inbox.
do $
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'aic_notifications'
     ) then
    alter publication supabase_realtime add table public.aic_notifications;
  end if;
end;
$;

commit;
