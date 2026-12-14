begin;
alter table public.profiles add column if not exists avatar_path text;
alter table public.profiles drop constraint if exists profiles_avatar_path_owner_check;
alter table public.profiles add constraint profiles_avatar_path_owner_check check(avatar_path is null or split_part(avatar_path,'/',1)=id::text);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('aic-avatars','aic-avatars',false,3145728,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=false,file_size_limit=3145728,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
drop policy if exists "AIC profile owners and permitted viewers can read avatars" on storage.objects;
create policy "AIC profile owners and permitted viewers can read avatars" on storage.objects for select to authenticated
using(bucket_id='aic-avatars' and case when split_part(name,'/',1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' then (select private.can_view_profile(split_part(name,'/',1)::uuid)) else false end);
drop policy if exists "AIC users can upload their own avatar" on storage.objects;
create policy "AIC users can upload their own avatar" on storage.objects for insert to authenticated
with check(bucket_id='aic-avatars' and (storage.foldername(name))[1]=(select auth.uid())::text and (storage.foldername(name))[2] is not null);
drop policy if exists "AIC users can update their own avatar" on storage.objects;
create policy "AIC users can update their own avatar" on storage.objects for update to authenticated
using(bucket_id='aic-avatars' and (storage.foldername(name))[1]=(select auth.uid())::text)
with check(bucket_id='aic-avatars' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists "AIC users can delete their own avatar" on storage.objects;
create policy "AIC users can delete their own avatar" on storage.objects for delete to authenticated
using(bucket_id='aic-avatars' and (storage.foldername(name))[1]=(select auth.uid())::text);
commit;