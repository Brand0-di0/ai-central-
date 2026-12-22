-- Expose a narrow, read-only RLS posture check to the service-role Guardian.
create or replace function public.aic_guardian_rls_status()
returns table(table_name text, rls_enabled boolean, policy_count integer)
language sql
security definer
set search_path = pg_catalog
as $$
  select c.relname::text,
         c.relrowsecurity,
         (select count(*)::integer from pg_policy pol where pol.polrelid = c.oid)
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public'
     and c.relkind = 'r'
     and c.relname = any (array[
       'profiles','posts','post_comments','post_likes','aic_follows','aic_notifications',
       'beta_access','beta_entitlements','beta_feedback','projects',
       'aic_friendships','aic_direct_conversations','aic_direct_messages',
       'aic_direct_message_attachments','aic_servers','aic_server_members',
       'aic_server_channels','aic_server_messages','aic_ai_conversations','aic_ai_messages',
       'aic_ai_usage_events','aic_user_provider_connections','aic_owner_identity',
       'aic_guardian_runs','aic_guardian_findings','aic_guardian_proposals'
     ]);
$$;
revoke all on function public.aic_guardian_rls_status() from public, anon, authenticated;
grant execute on function public.aic_guardian_rls_status() to service_role;
drop function if exists private.aic_guardian_rls_status();
