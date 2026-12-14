begin;
create or replace function private.is_aic_beta_user(target_user_id uuid)
returns boolean language sql stable security definer set search_path=pg_catalog,public as $$
 select exists(select 1 from public.aic_owner_identity oi where oi.singleton and oi.owner_user_id=target_user_id)
 or exists(select 1 from public.beta_access ba where ba.user_id=target_user_id and ba.revoked_at is null and (ba.expires_at is null or ba.expires_at>now()));
$$;
revoke all on function private.is_aic_beta_user(uuid) from public,anon;
grant execute on function private.is_aic_beta_user(uuid) to authenticated;
create or replace function private.can_receive_aic_friend_request(target_user_id uuid)
returns boolean language sql stable security definer set search_path=pg_catalog,public as $$
 select private.is_aic_beta_user(target_user_id) and exists(select 1 from public.profiles p where p.id=target_user_id and p.visibility='public');
$$;
revoke all on function private.can_receive_aic_friend_request(uuid) from public,anon;
grant execute on function private.can_receive_aic_friend_request(uuid) to authenticated;
create or replace function private.protect_aic_friendship_identity()
returns trigger language plpgsql set search_path=pg_catalog as $$
begin
 if new.user_low is distinct from old.user_low or new.user_high is distinct from old.user_high
 or new.requested_by is distinct from old.requested_by or new.created_at is distinct from old.created_at then
  raise exception 'AIC_FRIENDSHIP_IDENTITY_IMMUTABLE' using errcode='42501';
 end if;
 if old.status<>'pending' or new.status<>'accepted' or new.accepted_at is null then
  raise exception 'AIC_FRIENDSHIP_INVALID_TRANSITION' using errcode='42501';
 end if;
 return new;
end; $$;
revoke all on function private.protect_aic_friendship_identity() from public,anon,authenticated;
drop trigger if exists aic_friendship_identity_guard on public.aic_friendships;
create trigger aic_friendship_identity_guard before update on public.aic_friendships
for each row execute function private.protect_aic_friendship_identity();

drop policy if exists "AIC users can send friend requests" on public.aic_friendships;
create policy "AIC users can send friend requests" on public.aic_friendships for insert to authenticated
with check ((select auth.uid()) in(user_low,user_high) and requested_by=(select auth.uid()) and status='pending'
and accepted_at is null and (select private.has_beta_access())
and (select private.can_receive_aic_friend_request(case when user_low=(select auth.uid()) then user_high else user_low end)));
drop policy if exists "AIC recipients can accept friend requests" on public.aic_friendships;
create policy "AIC recipients can accept friend requests" on public.aic_friendships for update to authenticated
using ((select auth.uid()) in(user_low,user_high) and requested_by<>(select auth.uid()) and status='pending' and (select private.has_beta_access()))
with check ((select auth.uid()) in(user_low,user_high) and requested_by<>(select auth.uid()) and status='accepted' and accepted_at is not null and (select private.has_beta_access()));
drop policy if exists "AIC participants can remove friendship rows" on public.aic_friendships;
create policy "AIC participants can remove friendship rows" on public.aic_friendships for delete to authenticated
using ((select auth.uid()) in(user_low,user_high) and (select private.has_beta_access()));
grant select,insert,update,delete on public.aic_friendships to authenticated;
drop policy if exists "AIC friends can create their conversation" on public.aic_direct_conversations;
create policy "AIC friends can create their conversation" on public.aic_direct_conversations for insert to authenticated
with check ((select auth.uid()) in(user_low,user_high) and (select private.has_beta_access()) and (select private.are_aic_friends(user_low,user_high)));
grant insert on public.aic_direct_conversations to authenticated;

create or replace function public.request_aic_friend(target_user_id uuid)
returns text language plpgsql security invoker set search_path=pg_catalog,public,auth,private as $$
declare actor uuid:=(select auth.uid()); low_id uuid; high_id uuid; existing public.aic_friendships%rowtype;
begin
 if actor is null then raise exception 'AUTH_REQUIRED' using errcode='42501'; end if;
 if not private.has_beta_access() then raise exception 'BETA_ACCESS_REQUIRED' using errcode='42501'; end if;
 if target_user_id is null or target_user_id=actor then raise exception 'INVALID_FRIEND_TARGET' using errcode='22023'; end if;
 if not private.can_receive_aic_friend_request(target_user_id) then raise exception 'PROFILE_NOT_AVAILABLE' using errcode='P0002'; end if;
 low_id:=least(actor,target_user_id); high_id:=greatest(actor,target_user_id);
 select * into existing from public.aic_friendships where user_low=low_id and user_high=high_id for update;
 if found then
  if existing.status='accepted' then return 'already_friends'; end if;
  if existing.status='blocked' then raise exception 'FRIENDSHIP_BLOCKED' using errcode='42501'; end if;
  if existing.requested_by=actor then return 'request_already_sent'; end if;
  return 'incoming_request_exists';
 end if;
 insert into public.aic_friendships(user_low,user_high,status,requested_by) values(low_id,high_id,'pending',actor);
 return 'request_sent';
end; $$;
create or replace function public.respond_aic_friend(target_user_id uuid,accept_request boolean)
returns text language plpgsql security invoker set search_path=pg_catalog,public,auth,private as $$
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
returns text language plpgsql security invoker set search_path=pg_catalog,public,auth,private as $$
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
returns uuid language plpgsql security invoker set search_path=pg_catalog,public,auth,private as $$
declare actor uuid:=(select auth.uid()); low_id uuid; high_id uuid; conversation_id uuid;
begin
 if actor is null then raise exception 'AUTH_REQUIRED' using errcode='42501'; end if;
 if not private.has_beta_access() then raise exception 'BETA_ACCESS_REQUIRED' using errcode='42501'; end if;
 if target_user_id is null or target_user_id=actor or not private.are_aic_friends(actor,target_user_id) then
  raise exception 'ACCEPTED_FRIENDSHIP_REQUIRED' using errcode='42501';
 end if;
 low_id:=least(actor,target_user_id); high_id:=greatest(actor,target_user_id);
 insert into public.aic_direct_conversations(user_low,user_high) values(low_id,high_id) on conflict(user_low,user_high) do nothing;
 select id into conversation_id from public.aic_direct_conversations where user_low=low_id and user_high=high_id;
 return conversation_id;
end; $$;
commit;