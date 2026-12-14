begin;
create or replace function private.touch_aic_dm_conversation()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
 update public.aic_direct_conversations set updated_at=new.created_at where id=new.conversation_id;
 return new;
end; $$;
revoke all on function private.touch_aic_dm_conversation() from public,anon,authenticated;
drop trigger if exists aic_dm_message_touch_conversation on public.aic_direct_messages;
create trigger aic_dm_message_touch_conversation after insert on public.aic_direct_messages
for each row execute function private.touch_aic_dm_conversation();
commit;