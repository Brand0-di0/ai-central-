create table if not exists public.aic_user_provider_connections (
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('openai','anthropic','gemini','openrouter')),
  label text not null default 'My API connection',
  secret_id uuid not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, provider)
);
alter table public.aic_user_provider_connections enable row level security;
revoke all on public.aic_user_provider_connections from public, anon, authenticated;
grant select, insert, update, delete on public.aic_user_provider_connections to service_role;

create or replace function public.aic_store_user_provider_secret(p_user_id uuid,p_provider text,p_secret text,p_label text default 'My API connection')
returns void language plpgsql security definer set search_path=pg_catalog,public,vault as $$
declare existing_id uuid; new_id uuid; secret_name text; safe_label text;
begin
 if p_user_id is null or p_provider not in ('openai','anthropic','gemini','openrouter') or p_secret is null or length(p_secret)<20 or length(p_secret)>1000 then raise exception 'invalid_provider_connection'; end if;
 safe_label:=left(coalesce(nullif(trim(p_label),''),'My API connection'),60);
 secret_name:='aic-user-'||p_user_id::text||'-'||p_provider;
 select secret_id into existing_id from public.aic_user_provider_connections where user_id=p_user_id and provider=p_provider for update;
 if existing_id is null then new_id:=vault.create_secret(p_secret,secret_name,'AI Central user-owned provider credential',null);
 else perform vault.update_secret(existing_id,p_secret,secret_name,'AI Central user-owned provider credential',null); new_id:=existing_id; end if;
 insert into public.aic_user_provider_connections(user_id,provider,label,secret_id,updated_at)
 values(p_user_id,p_provider,safe_label,new_id,clock_timestamp())
 on conflict(user_id,provider) do update set label=excluded.label,secret_id=excluded.secret_id,updated_at=excluded.updated_at;
end; $$;

create or replace function public.aic_get_user_provider_secret(p_user_id uuid,p_provider text)
returns text language sql stable security definer set search_path=pg_catalog,public,vault as $$
 select ds.decrypted_secret from public.aic_user_provider_connections c join vault.decrypted_secrets ds on ds.id=c.secret_id
 where c.user_id=p_user_id and c.provider=p_provider limit 1;
$$;

create or replace function public.aic_delete_user_provider_secret(p_user_id uuid,p_provider text)
returns boolean language plpgsql security definer set search_path=pg_catalog,public,vault as $$
declare existing_id uuid;
begin
 select secret_id into existing_id from public.aic_user_provider_connections where user_id=p_user_id and provider=p_provider for update;
 if existing_id is null then return false; end if;
 delete from public.aic_user_provider_connections where user_id=p_user_id and provider=p_provider;
 delete from vault.secrets where id=existing_id;
 return true;
end; $$;

revoke all on function public.aic_store_user_provider_secret(uuid,text,text,text) from public,anon,authenticated;
revoke all on function public.aic_get_user_provider_secret(uuid,text) from public,anon,authenticated;
revoke all on function public.aic_delete_user_provider_secret(uuid,text) from public,anon,authenticated;
grant execute on function public.aic_store_user_provider_secret(uuid,text,text,text) to service_role;
grant execute on function public.aic_get_user_provider_secret(uuid,text) to service_role;
grant execute on function public.aic_delete_user_provider_secret(uuid,text) to service_role;
