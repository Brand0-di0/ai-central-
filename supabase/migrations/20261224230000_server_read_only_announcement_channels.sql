-- Read-only announcement channels for AI Central beta servers.
alter table public.aic_server_channels
  add column if not exists read_only boolean not null default false;

drop policy if exists "Server members can send messages" on public.aic_server_messages;
create policy "Server members can send messages" on public.aic_server_messages
for insert to authenticated with check (
  sender_id=(select auth.uid())
  and (select private.has_beta_access())
  and exists (
    select 1 from public.aic_server_channels c
    where c.id=channel_id
      and (select private.is_aic_server_member(c.server_id))
      and (
        not c.read_only
        or (select private.is_aic_server_manager(c.server_id))
      )
  )
);
