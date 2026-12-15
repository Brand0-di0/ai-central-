begin;
create table if not exists public.aic_ai_usage_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null default 'openrouter',
  created_at timestamptz not null default now()
);
create index if not exists aic_ai_usage_user_time_idx
  on public.aic_ai_usage_events(user_id, created_at desc);
alter table public.aic_ai_usage_events enable row level security;
revoke all on public.aic_ai_usage_events from public, anon, authenticated;
commit;