drop policy if exists "Beta users read community media" on storage.objects;
create policy "Beta users read referenced community media" on storage.objects for select to authenticated
using (
  bucket_id='community-media'
  and (select private.has_beta_access())
  and exists (
    select 1 from public.posts p
    where p.media_path=storage.objects.name
  )
);
