create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;
create extension if not exists pg_net;

do $$
begin
  if not exists (select 1 from vault.secrets where name = 'aic_guardian_cron_secret') then
    perform vault.create_secret(
      encode(extensions.gen_random_bytes(32), 'hex'),
      'aic_guardian_cron_secret',
      'Private authentication token for the hourly AI Central Guardian schedule'
    );
  end if;
end
$$;

create or replace function public.aic_validate_guardian_cron_secret(p_secret text)
returns boolean
language sql
security definer
set search_path = pg_catalog
as $$
  select coalesce(
    p_secret is not null
    and length(p_secret) >= 32
    and exists (
      select 1
      from vault.decrypted_secrets
      where name = 'aic_guardian_cron_secret'
        and decrypted_secret = p_secret
    ),
    false
  );
$$;
revoke all on function public.aic_validate_guardian_cron_secret(text) from public, anon, authenticated;
grant execute on function public.aic_validate_guardian_cron_secret(text) to service_role;

select cron.schedule(
  'aic-guardian-hourly',
  '0 * * * *',
  $cron$
    select net.http_post(
      url := 'https://tzbopbxjobrrlvdhaphf.supabase.co/functions/v1/system-guardian',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-aic-guardian-secret',
        (select decrypted_secret from vault.decrypted_secrets where name = 'aic_guardian_cron_secret')
      ),
      body := '{"action":"scheduled_scan"}'::jsonb,
      timeout_milliseconds := 10000
    ) as request_id;
  $cron$
);
