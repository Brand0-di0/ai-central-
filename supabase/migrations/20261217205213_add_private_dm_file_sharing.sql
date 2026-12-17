insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values (
  'aic-dm-files','aic-dm-files',false,8388608,
  array['image/jpeg','image/png','image/webp','image/gif','application/pdf','text/plain']
)
on conflict (id) do update
set public = false, file_size_limit = 8388608, allowed_mime_types = excluded.allowed_mime_types;

create table if not exists public.aic_direct_message_attachments (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.aic_direct_messages(id) on delete cascade,
  conversation_id uuid not null references public.aic_direct_conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  object_path text not null unique,
  file_name text not null check (char_length(file_name) between 1 and 180),
  mime_type text not null check (mime_type in ('image/jpeg','image/png','image/webp','image/gif','application/pdf','text/plain')),
  size_bytes bigint not null check (size_bytes between 1 and 8388608),
  created_at timestamptz not null default now()
);
create index if not exists aic_dm_attachments_conversation_idx
  on public.aic_direct_message_attachments(conversation_id, created_at);
create index if not exists aic_dm_attachments_message_idx
  on public.aic_direct_message_attachments(message_id);

alter table public.aic_direct_message_attachments enable row level security;
create policy "DM participants can read attachments"
on public.aic_direct_message_attachments for select to authenticated
using (
  (select private.has_beta_access())
  and exists (
    select 1 from public.aic_direct_conversations c
    where c.id = conversation_id
      and ((select auth.uid()) = c.user_low or (select auth.uid()) = c.user_high)
      and (select private.are_aic_friends(c.user_low,c.user_high))
  )
);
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
create policy "DM sender can remove attachment metadata"
on public.aic_direct_message_attachments for delete to authenticated
using (sender_id = (select auth.uid()) and (select private.has_beta_access()));

grant select, insert, delete on public.aic_direct_message_attachments to authenticated;

create policy "DM participants can read private files"
on storage.objects for select to authenticated
using (
  bucket_id = 'aic-dm-files'
  and (select private.has_beta_access())
  and exists (
    select 1 from public.aic_direct_conversations c
    where c.id::text = (storage.foldername(name))[1]
      and ((select auth.uid()) = c.user_low or (select auth.uid()) = c.user_high)
      and (select private.are_aic_friends(c.user_low,c.user_high))
  )
);
create policy "DM participants can upload their own files"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'aic-dm-files'
  and (select private.has_beta_access())
  and (storage.foldername(name))[2] = (select auth.uid())::text
  and exists (
    select 1 from public.aic_direct_conversations c
    where c.id::text = (storage.foldername(name))[1]
      and ((select auth.uid()) = c.user_low or (select auth.uid()) = c.user_high)
      and (select private.are_aic_friends(c.user_low,c.user_high))
  )
);
create policy "DM senders can delete their own files"
on storage.objects for delete to authenticated
using (
  bucket_id = 'aic-dm-files'
  and (storage.foldername(name))[2] = (select auth.uid())::text
  and (select private.has_beta_access())
);

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname='supabase_realtime'
      and schemaname='public'
      and tablename='aic_direct_message_attachments'
  ) then
    alter publication supabase_realtime add table public.aic_direct_message_attachments;
  end if;
end
$$;
