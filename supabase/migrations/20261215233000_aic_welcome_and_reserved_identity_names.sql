alter table public.profiles
  add column if not exists welcome_seen_at timestamptz;

create or replace function private.guard_reserved_aic_identity_names()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  normalized text;
  owner_id uuid;
begin
  if auth.uid() is null or auth.uid() <> new.id then
    raise exception 'AIC_PROFILE_OWNER_REQUIRED';
  end if;

  normalized := regexp_replace(lower(coalesce(new.username, '')), '[^a-z0-9]', '', 'g');

  select oi.owner_user_id into owner_id
  from public.aic_owner_identity oi
  where oi.singleton = true
  limit 1;

  if normalized in ('diobrando', 'dioebrando') and (owner_id is null or owner_id <> auth.uid()) then
    raise exception 'AIC_RESERVED_IDENTITY_NAME';
  end if;

  return new;
end;
$$;

revoke all on function private.guard_reserved_aic_identity_names() from public, anon, authenticated;

drop trigger if exists aic_guard_reserved_identity_names on public.profiles;
create trigger aic_guard_reserved_identity_names
before insert or update of username on public.profiles
for each row execute function private.guard_reserved_aic_identity_names();
