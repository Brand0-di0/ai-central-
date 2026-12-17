create or replace function public.reserve_aic_ai_usage(p_user_id uuid, p_count integer)
returns boolean
language plpgsql
set search_path = pg_catalog, public
as $$
declare
  current_count integer;
  checked_at timestamptz;
begin
  if p_user_id is null or p_count is null or p_count < 1 or p_count > 3 then
    return false;
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_user_id::text, 0)
  );

  checked_at := pg_catalog.clock_timestamp();

  select count(*)::integer
    into current_count
    from public.aic_ai_usage_events
   where user_id = p_user_id
     and created_at >= checked_at - interval '1 hour';

  if current_count + p_count > 20 then
    return false;
  end if;

  insert into public.aic_ai_usage_events(user_id, provider, created_at)
  select p_user_id, 'openrouter', checked_at
    from pg_catalog.generate_series(1, p_count);

  return true;
end;
$$;

revoke all on function public.reserve_aic_ai_usage(uuid, integer) from public, anon, authenticated;
grant execute on function public.reserve_aic_ai_usage(uuid, integer) to service_role;
