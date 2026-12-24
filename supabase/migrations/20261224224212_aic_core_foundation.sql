-- AIC Core Foundation: opt-in memory, task planning, specialist profiles,
-- tool capability registry, owner approvals, audit trail, and server bot blueprints.
-- Additive only. No existing user data is changed or deleted.

create or replace function public.aic_is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.aic_owner_identity
    where singleton = true and owner_user_id = auth.uid()
  );
$$;
revoke all on function public.aic_is_owner() from public, anon;
grant execute on function public.aic_is_owner() to authenticated, service_role;

create table if not exists public.aic_memory_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  enabled boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.aic_memory_settings enable row level security;
drop policy if exists "Users manage own AIC memory settings" on public.aic_memory_settings;
create policy "Users manage own AIC memory settings" on public.aic_memory_settings
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create table if not exists public.aic_memory_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  memory_type text not null default 'preference'
    check (memory_type in ('preference','project','workflow','context')),
  content text not null check (char_length(content) between 1 and 1200),
  importance smallint not null default 3 check (importance between 1 and 5),
  source text not null default 'user_saved' check (source in ('user_saved','user_confirmed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists aic_memory_items_user_rank_idx
  on public.aic_memory_items(user_id, importance desc, updated_at desc);
alter table public.aic_memory_items enable row level security;
drop policy if exists "Users manage own AIC memories" on public.aic_memory_items;
create policy "Users manage own AIC memories" on public.aic_memory_items
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create table if not exists public.aic_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 120),
  description text not null default '' check (char_length(description) <= 4000),
  agent_slug text,
  status text not null default 'planned'
    check (status in ('planned','in_progress','waiting_approval','blocked','completed','cancelled')),
  priority text not null default 'normal' check (priority in ('low','normal','high')),
  plan jsonb not null default '[]'::jsonb check (jsonb_typeof(plan) = 'array'),
  result_summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);
create index if not exists aic_tasks_user_recent_idx on public.aic_tasks(user_id, updated_at desc);
alter table public.aic_tasks enable row level security;
drop policy if exists "Users manage own AIC tasks" on public.aic_tasks;
create policy "Users manage own AIC tasks" on public.aic_tasks
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create table if not exists public.aic_agent_profiles (
  slug text primary key check (slug ~ '^[a-z0-9-]{2,48}$'),
  name text not null,
  description text not null,
  capabilities text[] not null default '{}',
  status text not null default 'planned' check (status in ('planned','available','disabled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.aic_agent_profiles enable row level security;
drop policy if exists "Authenticated users can view AIC agent profiles" on public.aic_agent_profiles;
create policy "Authenticated users can view AIC agent profiles" on public.aic_agent_profiles
  for select to authenticated using (true);

insert into public.aic_agent_profiles(slug,name,description,capabilities,status) values
 ('research','Araştırma Uzmanı','Kaynakları karşılaştırır, bilgileri özetler ve belirsizlikleri işaretler.',array['research','source_checking','summarization'],'planned'),
 ('developer','Yazılım Uzmanı','Kod taslağı, hata analizi, mimari ve test planı hazırlar.',array['code_review','debugging','test_planning'],'planned'),
 ('creative','Yaratıcı Üretim Uzmanı','Metin, hikâye, görsel/video üretim briefleri ve yaratıcı planlar hazırlar.',array['writing','story_design','media_briefing'],'planned'),
 ('project-manager','Proje Koordinatörü','İşleri parçalara ayırır, görevleri ve bağımlılıkları takip eder.',array['planning','task_tracking','coordination'],'planned'),
 ('community','Topluluk Uzmanı','Sunucu kuralları, duyuru, moderasyon ve bot tasarımları önerir.',array['community_design','moderation_blueprints'],'planned')
on conflict (slug) do update set name=excluded.name,description=excluded.description,capabilities=excluded.capabilities;

create table if not exists public.aic_tool_catalog (
  slug text primary key check (slug ~ '^[a-z0-9-]{2,64}$'),
  category text not null,
  label text not null,
  description text not null,
  status text not null default 'planned' check (status in ('planned','available','disabled')),
  requires_approval boolean not null default false,
  notes text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.aic_tool_catalog enable row level security;
drop policy if exists "Authenticated users can view AIC tool catalog" on public.aic_tool_catalog;
create policy "Authenticated users can view AIC tool catalog" on public.aic_tool_catalog
  for select to authenticated using (true);

insert into public.aic_tool_catalog(slug,category,label,description,status,requires_approval,notes) values
 ('model-router','ai','Çoklu model yönlendirici','Kullanıcının bağladığı sağlayıcılar üzerinden model kataloğu ve sohbet yönlendirmesi.', 'available', false, 'Mevcut ai-gateway üzerinden; sağlayıcı bağlantısı gerekir.'),
 ('hourly-guardian','platform','Saatlik sistem koruyucusu','Uygulama, Auth, tablo ve RLS sağlık kontrolleri; bulguları raporlar.', 'available', false, 'Mevcut system-guardian cron akışı. Otomatik onarım yapmaz.'),
 ('web-research','research','Web araştırması','Güncel kaynakları arama ve kaynaklı özet hazırlama.', 'planned', false, 'Web connector entegrasyonu gerekir.'),
 ('code-workspace','development','Kod çalışma alanı','Dosya inceleme, kod düzenleme ve kontrollü değişiklik hazırlama.', 'planned', true, 'Bağlı repo aracı ve değişiklik onayı gerekir.'),
 ('test-runner','development','Test çalıştırıcı','Otomatik test ve doğrulama raporları.', 'planned', false, 'CI/test runner entegrasyonu gerekir.'),
 ('image-generation','creative','Görsel üretimi','Uygun görsel üretim sağlayıcısına görev yönlendirme.', 'planned', false, 'Harici üretim sağlayıcısı/bağlantısı gerekir.'),
 ('video-generation','creative','Video üretimi','Video briefi ve desteklenen video üretim araçlarına yönlendirme.', 'planned', false, 'Harici sağlayıcı ve olası ücret gerektirir.'),
 ('server-bot-blueprints','community','Sunucu bot tasarımcısı','Sunucuya özel moderasyon, duyuru ve spam önleme bot planları.', 'planned', true, 'Bu sürüm yalnızca yapılandırma taslağı saklar; bot çalıştırmaz.'),
 ('automation-workshop','automation','Otomasyon atölyesi','Elle, zamanlı veya olay tetiklemeli iş akışlarını taslak olarak tasarlama ve yapısal doğrulama.', 'planned', true, 'Taslaklar kaydedilir; canlı otomasyon motoru henüz yok.'),
 ('change-control','security','Değişiklik kontrolü','Onay, test kanıtı, denetim ve geri alma referanslarını kaydetme.', 'available', true, 'Kayıt altyapısı; otomatik deploy veya rollback yapmaz.'),
 ('voice-io','interaction','Sesli etkileşim','Tarayıcı destekliyorsa konuşmayı metne çevirme ve AIC yanıtını seslendirme.', 'available', false, 'Browser speech API desteğine bağlıdır; native voice servisi değildir.'),
 ('screen-analysis','vision','Ekran analizi','Kullanıcının açıkça paylaştığı ekran görüntüsünü görsel destekli modele gönderme.', 'available', false, 'Tarayıcı ekran paylaşımı ve görsel destekleyen sağlayıcı/model bağlantısı gerekir.')
on conflict (slug) do update set category=excluded.category,label=excluded.label,description=excluded.description,
  requires_approval=excluded.requires_approval,notes=excluded.notes;

create table if not exists public.aic_action_approvals (
  id uuid primary key default gen_random_uuid(),
  requested_by uuid not null references auth.users(id) on delete cascade,
  scope text not null default 'user' check (scope in ('user','platform','community')),
  action_type text not null check (char_length(action_type) between 2 and 80),
  summary text not null check (char_length(summary) between 4 and 240),
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object'),
  risk_level text not null default 'medium' check (risk_level in ('low','medium','high','critical')),
  status text not null default 'pending' check (status in ('pending','approved','rejected','expired','cancelled')),
  requested_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days'),
  decided_by uuid references auth.users(id) on delete set null,
  decided_at timestamptz,
  decision_note text
);
create index if not exists aic_action_approvals_status_idx on public.aic_action_approvals(status, requested_at desc);
alter table public.aic_action_approvals enable row level security;
drop policy if exists "Requesters and owner can view AIC approvals" on public.aic_action_approvals;
create policy "Requesters and owner can view AIC approvals" on public.aic_action_approvals
  for select to authenticated using (requested_by = auth.uid() or public.aic_is_owner());

create table if not exists public.aic_audit_events (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  event_type text not null,
  target_type text,
  target_id text,
  summary text not null,
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now()
);
create index if not exists aic_audit_events_recent_idx on public.aic_audit_events(created_at desc);
alter table public.aic_audit_events enable row level security;
drop policy if exists "Only owner can view AIC audit events" on public.aic_audit_events;
create policy "Only owner can view AIC audit events" on public.aic_audit_events
  for select to authenticated using (public.aic_is_owner());

create table if not exists public.aic_server_bot_configs (
  id uuid primary key default gen_random_uuid(),
  server_id uuid not null references public.aic_servers(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 64),
  purpose text not null check (char_length(purpose) between 4 and 600),
  capabilities jsonb not null default '[]'::jsonb check (jsonb_typeof(capabilities) = 'array'),
  enabled boolean not null default false,
  requires_owner_approval boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists aic_server_bot_configs_server_idx on public.aic_server_bot_configs(server_id,created_at desc);
alter table public.aic_server_bot_configs enable row level security;
drop policy if exists "Server managers can view bot blueprints" on public.aic_server_bot_configs;
create policy "Server managers can view bot blueprints" on public.aic_server_bot_configs
  for select to authenticated using (
    exists (select 1 from public.aic_server_members m where m.server_id = aic_server_bot_configs.server_id
      and m.user_id = auth.uid() and m.role in ('owner','admin'))
  );
drop policy if exists "Server managers can create bot blueprints" on public.aic_server_bot_configs;
create policy "Server managers can create bot blueprints" on public.aic_server_bot_configs
  for insert to authenticated with check (
    created_by = auth.uid() and enabled = false and requires_owner_approval = true and exists (
      select 1 from public.aic_server_members m where m.server_id = aic_server_bot_configs.server_id
        and m.user_id = auth.uid() and m.role in ('owner','admin')
    )
  );
drop policy if exists "Server managers can update bot blueprints" on public.aic_server_bot_configs;
create policy "Server managers can update bot blueprints" on public.aic_server_bot_configs
  for update to authenticated using (
    exists (select 1 from public.aic_server_members m where m.server_id = aic_server_bot_configs.server_id
      and m.user_id = auth.uid() and m.role in ('owner','admin'))
  ) with check (
    enabled = false and requires_owner_approval = true and
    exists (select 1 from public.aic_server_members m where m.server_id = aic_server_bot_configs.server_id
      and m.user_id = auth.uid() and m.role in ('owner','admin'))
  );


-- Automation workshop blueprints are inert drafts until a separately approved runner exists.
create table if not exists public.aic_automation_blueprints (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  description text not null default '' check (char_length(description) <= 1200),
  trigger_type text not null default 'manual' check (trigger_type in ('manual','schedule','event')),
  steps jsonb not null default '[]'::jsonb check (jsonb_typeof(steps) = 'array'),
  status text not null default 'draft' check (status in ('draft','validated','disabled')),
  enabled boolean not null default false,
  requires_approval boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists aic_automation_blueprints_user_idx on public.aic_automation_blueprints(user_id,updated_at desc);
alter table public.aic_automation_blueprints enable row level security;
drop policy if exists "Users manage own AIC automation blueprints" on public.aic_automation_blueprints;
create policy "Users manage own AIC automation blueprints" on public.aic_automation_blueprints
  for all to authenticated using (user_id = auth.uid())
  with check (user_id = auth.uid() and enabled = false and requires_approval = true);

-- Owner-visible record of proposed code changes, test evidence, and rollback references.
create table if not exists public.aic_change_records (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references auth.users(id) on delete set null,
  change_kind text not null check (change_kind in ('code','database','configuration','deployment','rollback')),
  summary text not null check (char_length(summary) between 4 and 240),
  repository text,
  base_commit text,
  proposed_commit text,
  test_status text not null default 'not_run' check (test_status in ('not_run','passed','failed','partial')),
  test_report text,
  approval_id uuid references public.aic_action_approvals(id) on delete set null,
  rollback_reference text,
  status text not null default 'proposed' check (status in ('proposed','approved','rejected','applied','rolled_back','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists aic_change_records_recent_idx on public.aic_change_records(created_at desc);
alter table public.aic_change_records enable row level security;
drop policy if exists "Only owner can view AIC change records" on public.aic_change_records;
create policy "Only owner can view AIC change records" on public.aic_change_records
  for select to authenticated using (public.aic_is_owner());

-- Hourly cron remains the scheduler; this owner setting controls whether a scan runs and how often.
create table if not exists public.aic_guardian_settings (
  singleton boolean primary key default true check (singleton),
  enabled boolean not null default true,
  interval_minutes integer not null default 60 check (interval_minutes in (60,120,180,360,720,1440)),
  updated_at timestamptz not null default now()
);
alter table public.aic_guardian_settings enable row level security;
drop policy if exists "Only owner can view Guardian settings" on public.aic_guardian_settings;
create policy "Only owner can view Guardian settings" on public.aic_guardian_settings
  for select to authenticated using (public.aic_is_owner());
insert into public.aic_guardian_settings(singleton,enabled,interval_minutes)
values (true,true,60) on conflict (singleton) do nothing;

grant select, insert, delete on public.aic_automation_blueprints to authenticated;
grant select on public.aic_change_records, public.aic_guardian_settings to authenticated;

alter table public.aic_guardian_settings
  add column if not exists notify_owner boolean not null default true;

create table if not exists public.aic_owner_alerts (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null unique references public.aic_guardian_runs(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  severity text not null check (severity in ('info','warning','critical')),
  title text not null check (char_length(title) between 3 and 160),
  message text not null check (char_length(message) between 4 and 1200),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists aic_owner_alerts_recent_idx on public.aic_owner_alerts(owner_id,created_at desc);
alter table public.aic_owner_alerts enable row level security;
drop policy if exists "Owner can view and mark own AIC alerts" on public.aic_owner_alerts;
create policy "Owner can view and mark own AIC alerts" on public.aic_owner_alerts
  for select to authenticated using (owner_id = auth.uid() and public.aic_is_owner());
create policy "Owner can mark own AIC alerts read" on public.aic_owner_alerts
  for update to authenticated using (owner_id = auth.uid() and public.aic_is_owner())
  with check (owner_id = auth.uid() and public.aic_is_owner());
grant select on public.aic_owner_alerts to authenticated;
grant update(read_at) on public.aic_owner_alerts to authenticated;

revoke all on table public.aic_memory_settings, public.aic_memory_items, public.aic_tasks, public.aic_agent_profiles, public.aic_tool_catalog, public.aic_action_approvals, public.aic_audit_events, public.aic_server_bot_configs, public.aic_automation_blueprints, public.aic_change_records, public.aic_guardian_settings, public.aic_owner_alerts from anon, authenticated;
grant all on table public.aic_memory_settings, public.aic_memory_items, public.aic_tasks, public.aic_agent_profiles, public.aic_tool_catalog, public.aic_action_approvals, public.aic_audit_events, public.aic_server_bot_configs, public.aic_automation_blueprints, public.aic_change_records, public.aic_guardian_settings, public.aic_owner_alerts to service_role;
grant usage, select on sequence public.aic_audit_events_id_seq to service_role;
