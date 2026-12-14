begin;
create table if not exists public.aic_servers (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 name text not null check(char_length(name) between 2 and 48),
 description text not null default '' check(char_length(description)<=500),
 created_at timestamptz not null default now()
);
create table if not exists public.aic_server_members (
 server_id uuid not null references public.aic_servers(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null default 'member' check(role in('owner','admin','member')),
 joined_at timestamptz not null default now(),
 primary key(server_id,user_id)
);
create table if not exists public.aic_server_channels (
 id uuid primary key default gen_random_uuid(),
 server_id uuid not null references public.aic_servers(id) on delete cascade,
 name text not null check(name ~ '^[a-z0-9][a-z0-9_-]{1,31}$'),
 topic text not null default '' check(char_length(topic)<=180),
 position integer not null default 0,
 created_at timestamptz not null default now(),
 unique(server_id,name)
);
create table if not exists public.aic_server_messages (
 id uuid primary key default gen_random_uuid(),
 channel_id uuid not null references public.aic_server_channels(id) on delete cascade,
 sender_id uuid not null references auth.users(id) on delete cascade,
 content text not null check(char_length(content) between 1 and 2000),
 created_at timestamptz not null default now()
);
create index if not exists aic_server_members_user_idx on public.aic_server_members(user_id,server_id);
create index if not exists aic_server_channels_server_idx on public.aic_server_channels(server_id,position);
create index if not exists aic_server_messages_channel_time_idx on public.aic_server_messages(channel_id,created_at desc);
create index if not exists aic_server_messages_sender_idx on public.aic_server_messages(sender_id);
alter table public.aic_servers enable row level security;
alter table public.aic_server_members enable row level security;
alter table public.aic_server_channels enable row level security;
alter table public.aic_server_messages enable row level security;
create or replace function private.is_aic_server_member(target_server_id uuid,target_user_id uuid default auth.uid())
returns boolean language sql stable security definer set search_path=pg_catalog,public as $$
 select exists(select 1 from public.aic_server_members m where m.server_id=target_server_id and m.user_id=target_user_id);
$$;
revoke all on function private.is_aic_server_member(uuid,uuid) from public,anon;
grant execute on function private.is_aic_server_member(uuid,uuid) to authenticated;
create or replace function private.is_aic_server_manager(target_server_id uuid,target_user_id uuid default auth.uid())
returns boolean language sql stable security definer set search_path=pg_catalog,public as $$
 select exists(select 1 from public.aic_server_members m where m.server_id=target_server_id and m.user_id=target_user_id and m.role in('owner','admin'));
$$;
revoke all on function private.is_aic_server_manager(uuid,uuid) from public,anon;
grant execute on function private.is_aic_server_manager(uuid,uuid) to authenticated;
create or replace function private.bootstrap_aic_server()
returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
begin
 insert into public.aic_server_members(server_id,user_id,role) values(new.id,new.owner_id,'owner');
 insert into public.aic_server_channels(server_id,name,topic,position) values(new.id,'general','Genel sohbet',0);
 return new;
end; $$;
revoke all on function private.bootstrap_aic_server() from public,anon,authenticated;
drop trigger if exists aic_server_bootstrap on public.aic_servers;
create trigger aic_server_bootstrap after insert on public.aic_servers for each row execute function private.bootstrap_aic_server();
create policy "Beta users can discover servers" on public.aic_servers for select to authenticated using((select private.has_beta_access()));
create policy "Beta users can create their own servers" on public.aic_servers for insert to authenticated with check(owner_id=(select auth.uid()) and (select private.has_beta_access()));
create policy "Server owners can update servers" on public.aic_servers for update to authenticated using(owner_id=(select auth.uid()) and (select private.has_beta_access())) with check(owner_id=(select auth.uid()) and (select private.has_beta_access()));
create policy "Server owners can delete servers" on public.aic_servers for delete to authenticated using(owner_id=(select auth.uid()) and (select private.has_beta_access()));
create policy "Members can read their server membership" on public.aic_server_members for select to authenticated using((select private.is_aic_server_member(server_id)));
create policy "Beta users can join servers" on public.aic_server_members for insert to authenticated with check(user_id=(select auth.uid()) and role='member' and (select private.has_beta_access()));
create policy "Members can leave servers" on public.aic_server_members for delete to authenticated using(user_id=(select auth.uid()) and role<>'owner' and (select private.has_beta_access()));
create policy "Server members can read channels" on public.aic_server_channels for select to authenticated using((select private.has_beta_access()) and (select private.is_aic_server_member(server_id)));
create policy "Server managers can create channels" on public.aic_server_channels for insert to authenticated with check((select private.has_beta_access()) and (select private.is_aic_server_manager(server_id)));
create policy "Server managers can update channels" on public.aic_server_channels for update to authenticated using((select private.has_beta_access()) and (select private.is_aic_server_manager(server_id))) with check((select private.has_beta_access()) and (select private.is_aic_server_manager(server_id)));
create policy "Server managers can delete channels" on public.aic_server_channels for delete to authenticated using((select private.has_beta_access()) and (select private.is_aic_server_manager(server_id)));
create policy "Server members can read messages" on public.aic_server_messages for select to authenticated using((select private.has_beta_access()) and exists(select 1 from public.aic_server_channels c where c.id=channel_id and (select private.is_aic_server_member(c.server_id))));
create policy "Server members can send messages" on public.aic_server_messages for insert to authenticated with check(sender_id=(select auth.uid()) and (select private.has_beta_access()) and exists(select 1 from public.aic_server_channels c where c.id=channel_id and (select private.is_aic_server_member(c.server_id))));
grant select,insert,update,delete on public.aic_servers to authenticated;
grant select,insert,delete on public.aic_server_members to authenticated;
grant select,insert,update,delete on public.aic_server_channels to authenticated;
grant select,insert on public.aic_server_messages to authenticated;
revoke all on public.aic_servers,public.aic_server_members,public.aic_server_channels,public.aic_server_messages from anon;
commit;