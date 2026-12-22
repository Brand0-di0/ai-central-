-- Private user file vault and structured Manga Studio workspace.
begin;

create table if not exists public.aic_manga_projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  synopsis text not null default '' check (char_length(synopsis) <= 5000),
  style_notes text not null default '' check (char_length(style_notes) <= 2000),
  status text not null default 'draft' check (status in ('draft','writing','storyboard','ready','archived')),
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists aic_manga_projects_owner_updated_idx
  on public.aic_manga_projects(owner_id, updated_at desc);

create table if not exists public.aic_manga_pages (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.aic_manga_projects(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  page_number integer not null check (page_number between 1 and 500),
  title text not null default '' check (char_length(title) <= 160),
  script text not null default '' check (char_length(script) <= 10000),
  panels jsonb not null default '[]'::jsonb check (jsonb_typeof(panels) = 'array'),
  image_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(project_id, page_number)
);
create index if not exists aic_manga_pages_project_number_idx
  on public.aic_manga_pages(project_id, page_number);

alter table public.aic_manga_projects enable row level security;
alter table public.aic_manga_pages enable row level security;
revoke all on public.aic_manga_projects, public.aic_manga_pages from anon;
grant select, insert, update, delete on public.aic_manga_projects, public.aic_manga_pages to authenticated;

drop policy if exists "owners manage their manga projects" on public.aic_manga_projects;
create policy "owners manage their manga projects" on public.aic_manga_projects
  for all to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "owners manage their manga pages" on public.aic_manga_pages;
create policy "owners manage their manga pages" on public.aic_manga_pages
  for all to authenticated using (
    (select auth.uid()) = owner_id and exists (
      select 1 from public.aic_manga_projects p
      where p.id = project_id and p.owner_id = (select auth.uid())
    )
  )
  with check (
    (select auth.uid()) = owner_id and exists (
      select 1 from public.aic_manga_projects p
      where p.id = project_id and p.owner_id = (select auth.uid())
    )
  );

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values (
  'aic-user-files','aic-user-files',false,20971520,
  array['image/jpeg','image/png','image/webp','image/gif','application/pdf','text/plain','application/json','application/zip']
)
on conflict (id) do update set
  public=false,
  file_size_limit=20971520,
  allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "users manage own private files" on storage.objects;
create policy "users manage own private files" on storage.objects
  for all to authenticated
  using (bucket_id='aic-user-files' and (storage.foldername(name))[1]=(select auth.uid())::text)
  with check (bucket_id='aic-user-files' and (storage.foldername(name))[1]=(select auth.uid())::text);

commit;
