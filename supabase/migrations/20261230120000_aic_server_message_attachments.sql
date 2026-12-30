-- Private file attachments for AI-Central server channels.
begin;

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values (
  'aic-server-files','aic-server-files',false,8388608,
  array['image/jpeg','image/png','image/webp','image/gif','application/pdf','text/plain']
)
on conflict (id) do update
set public=false,file_size_limit=8388608,allowed_mime_types=excluded.allowed_mime_types;

create table if not exists public.aic_server_message_attachments (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.aic_server_messages(id) on delete cascade,
  channel_id uuid not null references public.aic_server_channels(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  object_path text not null unique,
  file_name text not null check(char_length(file_name) between 1 and 180),
  mime_type text not null check(mime_type in ('image/jpeg','image/png','image/webp','image/gif','application/pdf','text/plain')),
  size_bytes bigint not null check(size_bytes between 1 and 8388608),
  created_at timestamptz not null default now()
);
create index if not exists aic_server_message_attachments_message_idx
  on public.aic_server_message_attachments(message_id);
create index if not exists aic_server_message_attachments_channel_idx
  on public.aic_server_message_attachments(channel_id,created_at desc);
alter table public.aic_server_message_attachments enable row level security;

drop policy if exists "Server members can read message attachments" on public.aic_server_message_attachments;
create policy "Server members can read message attachments"
on public.aic_server_message_attachments for select to authenticated
using (
  (select private.has_beta_access())
  and exists (
    select 1 from public.aic_server_members m
    where m.server_id=(select c.server_id from public.aic_server_channels c where c.id=aic_server_message_attachments.channel_id)
      and m.user_id=(select auth.uid())
  )
);
drop policy if exists "Members can attach files to their own messages" on public.aic_server_message_attachments;
create policy "Members can attach files to their own messages"
on public.aic_server_message_attachments for insert to authenticated
with check (
  sender_id=(select auth.uid())
  and (select private.has_beta_access())
  and object_path like channel_id::text||'/'||(select auth.uid())::text||'/%'
  and exists (
    select 1 from public.aic_server_messages m
    join public.aic_server_channels c on c.id=m.channel_id
    where m.id=aic_server_message_attachments.message_id and m.channel_id=aic_server_message_attachments.channel_id
      and m.sender_id=(select auth.uid())
      and (select private.is_aic_server_member(c.server_id))
  )
);

grant select,insert on public.aic_server_message_attachments to authenticated;
revoke all on public.aic_server_message_attachments from anon;

create or replace function public.create_aic_server_attachment_message(
  p_channel_id uuid,
  p_object_path text,
  p_file_name text,
  p_mime_type text,
  p_size_bytes bigint
)
returns uuid
language plpgsql
security invoker
set search_path=pg_catalog,public,private,auth
as $$
declare
  v_message_id uuid;
begin
  if auth.uid() is null or not private.has_beta_access() then
    raise exception 'BETA_ACCESS_REQUIRED' using errcode='42501';
  end if;
  if p_channel_id is null
     or p_file_name is null or char_length(p_file_name) not between 1 and 180
     or p_size_bytes is null or p_size_bytes not between 1 and 8388608
     or p_mime_type is null
     or p_mime_type not in ('image/jpeg','image/png','image/webp','image/gif','application/pdf','text/plain')
     or p_object_path is null
     or p_object_path not like p_channel_id::text||'/'||auth.uid()::text||'/%'
     or not exists (
       select 1 from public.aic_server_channels c
       where c.id=p_channel_id and private.is_aic_server_member(c.server_id)
     ) then
    raise exception 'INVALID_SERVER_ATTACHMENT' using errcode='22023';
  end if;

  insert into public.aic_server_messages(channel_id,sender_id,content)
  values(p_channel_id,auth.uid(),'📎 '||p_file_name)
  returning id into v_message_id;

  insert into public.aic_server_message_attachments(
    message_id,channel_id,sender_id,object_path,file_name,mime_type,size_bytes
  ) values (
    v_message_id,p_channel_id,auth.uid(),p_object_path,p_file_name,p_mime_type,p_size_bytes
  );

  return v_message_id;
end;
$$;
revoke all on function public.create_aic_server_attachment_message(uuid,text,text,text,bigint) from public,anon;
grant execute on function public.create_aic_server_attachment_message(uuid,text,text,text,bigint) to authenticated;

drop policy if exists "Server members can read private files" on storage.objects;
create policy "Server members can read private files"
on storage.objects for select to authenticated
using (
  bucket_id='aic-server-files'
  and (select private.has_beta_access())
  and exists (
    select 1 from public.aic_server_channels c
    where c.id::text=(storage.foldername(name))[1]
      and (select private.is_aic_server_member(c.server_id))
  )
);
drop policy if exists "Server members can upload own files" on storage.objects;
create policy "Server members can upload own files"
on storage.objects for insert to authenticated
with check (
  bucket_id='aic-server-files'
  and (select private.has_beta_access())
  and (storage.foldername(name))[2]=(select auth.uid())::text
  and exists (
    select 1 from public.aic_server_channels c
    where c.id::text=(storage.foldername(name))[1]
      and (select private.is_aic_server_member(c.server_id))
      and (not c.read_only or (select private.is_aic_server_manager(c.server_id)))
  )
);
drop policy if exists "Senders can remove own server files" on storage.objects;
create policy "Senders can remove own server files"
on storage.objects for delete to authenticated
using (
  bucket_id='aic-server-files'
  and (storage.foldername(name))[2]=(select auth.uid())::text
  and (select private.has_beta_access())
);

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname='supabase_realtime' and schemaname='public'
      and tablename='aic_server_message_attachments'
  ) then
    alter publication supabase_realtime add table public.aic_server_message_attachments;
  end if;
end
$$;

commit;
