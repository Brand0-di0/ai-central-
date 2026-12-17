create table if not exists public.aic_ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Yeni sohbet' check (char_length(title) between 1 and 120),
  mode text not null default 'single' check (mode in ('single','parallel')),
  selected_models text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists aic_ai_conversations_user_updated_idx
  on public.aic_ai_conversations(user_id, updated_at desc);

create table if not exists public.aic_ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.aic_ai_conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null check (char_length(content) between 1 and 12000),
  model_id text,
  created_at timestamptz not null default now()
);
create index if not exists aic_ai_messages_conversation_created_idx
  on public.aic_ai_messages(conversation_id, created_at);

alter table public.aic_ai_conversations enable row level security;
alter table public.aic_ai_messages enable row level security;

create policy "Users can read their AI conversations"
  on public.aic_ai_conversations for select to authenticated
  using (user_id = (select auth.uid()) and (select private.has_beta_access()));
create policy "Users can create their AI conversations"
  on public.aic_ai_conversations for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.has_beta_access()));
create policy "Users can update their AI conversations"
  on public.aic_ai_conversations for update to authenticated
  using (user_id = (select auth.uid()) and (select private.has_beta_access()))
  with check (user_id = (select auth.uid()) and (select private.has_beta_access()));
create policy "Users can delete their AI conversations"
  on public.aic_ai_conversations for delete to authenticated
  using (user_id = (select auth.uid()) and (select private.has_beta_access()));

create policy "Users can read their AI messages"
  on public.aic_ai_messages for select to authenticated
  using (user_id = (select auth.uid()) and (select private.has_beta_access()));
create policy "Users can create their AI messages"
  on public.aic_ai_messages for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select private.has_beta_access())
    and exists (
      select 1 from public.aic_ai_conversations c
      where c.id = conversation_id and c.user_id = (select auth.uid())
    )
  );
create policy "Users can delete their AI messages"
  on public.aic_ai_messages for delete to authenticated
  using (user_id = (select auth.uid()) and (select private.has_beta_access()));

grant select, insert, update, delete on public.aic_ai_conversations to authenticated;
grant select, insert, delete on public.aic_ai_messages to authenticated;

create or replace function public.aic_touch_ai_conversation()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
begin
  update public.aic_ai_conversations
  set updated_at = now()
  where id = new.conversation_id;
  return new;
end;
$$;
revoke all on function public.aic_touch_ai_conversation() from public, anon, authenticated;
drop trigger if exists aic_ai_message_touch_conversation on public.aic_ai_messages;
create trigger aic_ai_message_touch_conversation
after insert on public.aic_ai_messages
for each row execute function public.aic_touch_ai_conversation();

create index if not exists aic_ai_messages_user_id_idx on public.aic_ai_messages(user_id);
