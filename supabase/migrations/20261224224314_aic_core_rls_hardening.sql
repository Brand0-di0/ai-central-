create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

create or replace function private.aic_is_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.aic_owner_identity
    where singleton = true and owner_user_id = (select auth.uid())
  );
$$;
revoke all on function private.aic_is_owner() from public, anon;
grant execute on function private.aic_is_owner() to authenticated, service_role;

drop policy if exists "Users manage own AIC memory settings" on public.aic_memory_settings;
create policy "Users manage own AIC memory settings" on public.aic_memory_settings
  for all to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "Users manage own AIC memories" on public.aic_memory_items;
create policy "Users manage own AIC memories" on public.aic_memory_items
  for all to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "Users manage own AIC tasks" on public.aic_tasks;
create policy "Users manage own AIC tasks" on public.aic_tasks
  for all to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "Requesters and owner can view AIC approvals" on public.aic_action_approvals;
create policy "Requesters and owner can view AIC approvals" on public.aic_action_approvals
  for select to authenticated
  using (requested_by = (select auth.uid()) or (select private.aic_is_owner()));

drop policy if exists "Only owner can view AIC audit events" on public.aic_audit_events;
create policy "Only owner can view AIC audit events" on public.aic_audit_events
  for select to authenticated using ((select private.aic_is_owner()));

drop policy if exists "Server managers can view bot blueprints" on public.aic_server_bot_configs;
create policy "Server managers can view bot blueprints" on public.aic_server_bot_configs
  for select to authenticated using (
    exists (select 1 from public.aic_server_members m where m.server_id = aic_server_bot_configs.server_id
      and m.user_id = (select auth.uid()) and m.role in ('owner','admin'))
  );

drop policy if exists "Server managers can create bot blueprints" on public.aic_server_bot_configs;
create policy "Server managers can create bot blueprints" on public.aic_server_bot_configs
  for insert to authenticated with check (
    created_by = (select auth.uid()) and enabled = false and requires_owner_approval = true and exists (
      select 1 from public.aic_server_members m where m.server_id = aic_server_bot_configs.server_id
        and m.user_id = (select auth.uid()) and m.role in ('owner','admin'))
  );

drop policy if exists "Server managers can update bot blueprints" on public.aic_server_bot_configs;
create policy "Server managers can update bot blueprints" on public.aic_server_bot_configs
  for update to authenticated using (
    exists (select 1 from public.aic_server_members m where m.server_id = aic_server_bot_configs.server_id
      and m.user_id = (select auth.uid()) and m.role in ('owner','admin'))
  ) with check (
    enabled = false and requires_owner_approval = true and exists (
      select 1 from public.aic_server_members m where m.server_id = aic_server_bot_configs.server_id
        and m.user_id = (select auth.uid()) and m.role in ('owner','admin'))
  );

drop policy if exists "Users manage own AIC automation blueprints" on public.aic_automation_blueprints;
create policy "Users manage own AIC automation blueprints" on public.aic_automation_blueprints
  for all to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and enabled = false and requires_approval = true);

drop policy if exists "Only owner can view AIC change records" on public.aic_change_records;
create policy "Only owner can view AIC change records" on public.aic_change_records
  for select to authenticated using ((select private.aic_is_owner()));

drop policy if exists "Only owner can view Guardian settings" on public.aic_guardian_settings;
create policy "Only owner can view Guardian settings" on public.aic_guardian_settings
  for select to authenticated using ((select private.aic_is_owner()));

drop policy if exists "Owner can view and mark own AIC alerts" on public.aic_owner_alerts;
create policy "Owner can view and mark own AIC alerts" on public.aic_owner_alerts
  for select to authenticated using (owner_id = (select auth.uid()) and (select private.aic_is_owner()));

drop policy if exists "Owner can mark own AIC alerts read" on public.aic_owner_alerts;
create policy "Owner can mark own AIC alerts read" on public.aic_owner_alerts
  for update to authenticated using (owner_id = (select auth.uid()) and (select private.aic_is_owner()))
  with check (owner_id = (select auth.uid()) and (select private.aic_is_owner()));

drop function if exists public.aic_is_owner();
