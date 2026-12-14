begin;
create table if not exists public.aic_direct_conversations (
  id uuid primary key default gen_random_uuid(),
  user_low uuid not null references auth.users(id) on delete cascade,
  user_high uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (user_low < user_high),
  unique (user_low,user_high)
);
create table if not exists public.aic_direct_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.aic_direct_conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists aic_dm_conversations_low_idx on public.aic_direct_conversations(user_low,updated_at desc);
create index if not exists aic_dm_conversations_high_idx on public.aic_direct_conversations(user_high,updated_at desc);
create index if not exists aic_dm_messages_conversation_time_idx on public.aic_direct_messages(conversation_id,created_at desc);
alter table public.aic_direct_conversations enable row level security;
alter table public.aic_direct_messages enable row level security;
drop policy if exists "AIC friends can read their conversations" on public.aic_direct_conversations;
create policy "AIC friends can read their conversations" on public.aic_direct_conversations
for select to authenticated using ((select auth.uid()) in (user_low,user_high) and (select private.has_beta_access()) and (select private.are_aic_friends(user_low,user_high)));
drop policy if exists "AIC friends can read their messages" on public.aic_direct_messages;
create policy "AIC friends can read their messages" on public.aic_direct_messages
for select to authenticated using ((select private.has_beta_access()) and exists (
 select 1 from public.aic_direct_conversations c where c.id=aic_direct_messages.conversation_id
 and (select auth.uid()) in (c.user_low,c.user_high) and (select private.are_aic_friends(c.user_low,c.user_high))
));
drop policy if exists "AIC friends can send direct messages" on public.aic_direct_messages;
create policy "AIC friends can send direct messages" on public.aic_direct_messages
for insert to authenticated with check (sender_id=(select auth.uid()) and (select private.has_beta_access()) and exists (
 select 1 from public.aic_direct_conversations c where c.id=aic_direct_messages.conversation_id
 and (select auth.uid()) in (c.user_low,c.user_high) and (select private.are_aic_friends(c.user_low,c.user_high))
));
grant select on public.aic_direct_conversations to authenticated;
grant select,insert on public.aic_direct_messages to authenticated;
revoke all on public.aic_direct_conversations,public.aic_direct_messages from anon;

create or replace function public.request_aic_friend(target_user_id uuid)
returns text language plpgsql security definer
set search_path=pg_catalog,public,auth,private as $$
declare actor uuid:=(select auth.uid()); low_id uuid; high_id uuid; existing public.aic_friendships%rowtype;
begin
 if actor is null then raise exception 'AUTH_REQUIRED' using errcode='42501'; end if;
 if not private.has_beta_access() then raise exception 'BETA_ACCESS_REQUIRED' using errcode='42501'; end if;
 if target_user_id is null or target_user_id=actor then raise exception 'INVALID_FRIEND_TARGET' using errcode='22023'; end if;
 if not exists(select 1 from public.profiles p where p.id=target_user_id and p.visibility='public') then raise exception 'PROFILE_NOT_AVAILABLE' using errcode='P0002'; end if;
 if not exists(select 1 from public.beta_access b where b.user_id=target_user_id and b.revoked_at is null and (b.expires_at is null or b.expires_at>now()))
 and not exists(select 1 from public.aic_owner_identity o where o.singleton and o.owner_user_id=target_user_id) then raise exception 'TARGET_NOT_IN_BETA' using errcode='P0002'; end if;
 low_id:=least(actor,target_user_id); high_id:=greatest(actor,target_user_id);
 select * into existing from public.aic_friendships where user_low=low_id and user_high=high_id for update;
 if found then
  if existing.status='accepted' then return 'already_friends'; end if;
  if existing.status='blocked' then raise exception 'FRIENDSHIP_BLOCKED' using errcode='42501'; end if;
  if existing.requested_by=actor then return 'request_already_sent'; end if;
  return 'incoming_request_exists';
 end if;
 insert into public.aic_friendships(user_low,user_high,status,requested_by) values(low_id,high_id,'pending',actor) on conflict(user_low,user_high) do nothing;
 return 'request_sent';
end; $$;

create or replace function public.respond_aic_friend(target_user_id uuid,accept_request boolean)
returns text language plpgsql security definer
set search_path=pg_catalog,public,auth,private as $$
declare actor uuid:=(select auth.uid()); low_id uuid; high_id uuid; changed integer;
begin
 if actor is null then raise exception 'AUTH_REQUIRED' using errcode='42501'; end if;
 if not private.has_beta_access() then raise exception 'BETA_ACCESS_REQUIRED' using errcode='42501'; end if;
 if target_user_id is null or target_user_id=actor then raise exception 'INVALID_FRIEND_TARGET' using errcode='22023'; end if;
 low_id:=least(actor,target_user_id); high_id:=greatest(actor,target_user_id);
 if accept_request then
  update public.aic_friendships set status='accepted',accepted_at=now()
   where user_low=low_id and user_high=high_id and status='pending' and requested_by<>actor;
 else
  delete from public.aic_friendships where user_low=low_id and user_high=high_id and status='pending' and requested_by<>actor;
 end if;
 get diagnostics changed=row_count;
 if changed=0 then return 'no_pending_request'; end if;
 return case when accept_request then 'friend_accepted' else 'request_declined' end;
end; $$;

create or replace function public.remove_aic_friend(target_user_id uuid)
returns text language plpgsql security definer
set search_path=pg_catalog,public,auth,private as $$
declare actor uuid:=(select auth.uid()); low_id uuid; high_id uuid; changed integer;
begin
 if actor is null then raise exception 'AUTH_REQUIRED' using errcode='42501'; end if;
 if not private.has_beta_access() then raise exception 'BETA_ACCESS_REQUIRED' using errcode='42501'; end if;
 if target_user_id is null or target_user_id=actor then raise exception 'INVALID_FRIEND_TARGET' using errcode='22023'; end if;
 low_id:=least(actor,target_user_id); high_id:=greatest(actor,target_user_id);
 delete from public.aic_friendships where user_low=low_id and user_high=high_id
 and (status='accepted' or (status='pending' and requested_by=actor));
 get diagnostics changed=row_count;
 return case when changed=1 then 'relationship_removed' else 'nothing_to_remove' end;
end; $$;

create or replace function public.get_or_create_aic_dm(target_user_id uuid)
returns uuid language plpgsql security definer
set search_path=pg_catalog,public,auth,private as $$
declare actor uuid:=(select auth.uid()); low_id uuid; high_id uuid; conversation_id uuid;
begin
 if actor is null then raise exception 'AUTH_REQUIRED' using errcode='42501'; end if;
 if not private.has_beta_access() then raise exception 'BETA_ACCESS_REQUIRED' using errcode='42501'; end if;
 if target_user_id is null or target_user_id=actor or not private.are_aic_friends(actor,target_user_id) then
  raise exception 'ACCEPTED_FRIENDSHIP_REQUIRED' using errcode='42501';
 end if;
 low_id:=least(actor,target_user_id); high_id:=greatest(actor,target_user_id);
 insert into public.aic_direct_conversations(user_low,user_high) values(low_id,high_id)
 on conflict(user_low,user_high) do update set updated_at=now() returning id into conversation_id;
 return conversation_id;
end; $$;
revoke all on function public.request_aic_friend(uuid) from public,anon;
revoke all on function public.respond_aic_friend(uuid,boolean) from public,anon;
revoke all on function public.remove_aic_friend(uuid) from public,anon;
revoke all on function public.get_or_create_aic_dm(uuid) from public,anon;
grant execute on function public.request_aic_friend(uuid) to authenticated;
grant execute on function public.respond_aic_friend(uuid,boolean) to authenticated;
grant execute on function public.remove_aic_friend(uuid) to authenticated;
grant execute on function public.get_or_create_aic_dm(uuid) to authenticated;
commit;