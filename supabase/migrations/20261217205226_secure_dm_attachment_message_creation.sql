drop policy if exists "DM sender can add attachment metadata" on public.aic_direct_message_attachments;
create policy "DM sender can add attachment metadata"
on public.aic_direct_message_attachments for insert to authenticated
with check (
  sender_id = (select auth.uid())
  and (select private.has_beta_access())
  and exists (
    select 1 from public.aic_direct_messages m
    join public.aic_direct_conversations c on c.id = m.conversation_id
    where m.id = aic_direct_message_attachments.message_id
      and m.conversation_id = aic_direct_message_attachments.conversation_id
      and m.sender_id = (select auth.uid())
      and ((select auth.uid()) = c.user_low or (select auth.uid()) = c.user_high)
      and (select private.are_aic_friends(c.user_low,c.user_high))
  )
);

create or replace function public.create_aic_dm_attachment_message(
  p_conversation_id uuid,
  p_content text,
  p_object_path text,
  p_file_name text,
  p_mime_type text,
  p_size_bytes bigint
)
returns uuid
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
declare
  v_message_id uuid;
begin
  if p_content is null or char_length(p_content) < 1 or char_length(p_content) > 2000
     or p_file_name is null or char_length(p_file_name) < 1 or char_length(p_file_name) > 180
     or p_size_bytes is null or p_size_bytes < 1 or p_size_bytes > 8388608
     or p_mime_type not in ('image/jpeg','image/png','image/webp','image/gif','application/pdf','text/plain')
     or p_object_path is null
     or p_object_path not like p_conversation_id::text || '/' || auth.uid()::text || '/%' then
    raise exception 'invalid_attachment_metadata';
  end if;

  insert into public.aic_direct_messages(conversation_id,sender_id,content)
  values (p_conversation_id,auth.uid(),p_content)
  returning id into v_message_id;

  insert into public.aic_direct_message_attachments(
    message_id,conversation_id,sender_id,object_path,file_name,mime_type,size_bytes
  ) values (
    v_message_id,p_conversation_id,auth.uid(),p_object_path,p_file_name,p_mime_type,p_size_bytes
  );

  return v_message_id;
end;
$$;
revoke all on function public.create_aic_dm_attachment_message(uuid,text,text,text,text,bigint) from public, anon;
grant execute on function public.create_aic_dm_attachment_message(uuid,text,text,text,text,bigint) to authenticated;
