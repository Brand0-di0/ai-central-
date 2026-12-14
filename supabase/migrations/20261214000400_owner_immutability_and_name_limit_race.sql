-- Tighten founder identity immutability and serialize profile-name cooldown checks.
begin;

create or replace function private.prevent_aic_owner_identity_change()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  raise exception 'AIC_OWNER_IDENTITY_IMMUTABLE: founder identity cannot be changed or deleted'
    using errcode = '42501';
end;
$$;
revoke all on function private.prevent_aic_owner_identity_change() from public, anon, authenticated;

drop trigger if exists aic_owner_identity_immutable on public.aic_owner_identity;
create trigger aic_owner_identity_immutable
  before update or delete on public.aic_owner_identity
  for each row execute function private.prevent_aic_owner_identity_change();

create or replace function private.enforce_profile_name_change_limits()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, auth, private
as $$
declare
  actor_id uuid;
  recent_count integer;
begin
  actor_id := coalesce((select auth.uid()), new.id);
  if actor_id <> new.id then
    raise exception 'Profile owner mismatch' using errcode = '42501';
  end if;

  if private.is_aic_owner() then
    return new;
  end if;

  -- Serialize all name changes for this account so simultaneous requests
  -- cannot exceed either rolling-window limit.
  perform pg_advisory_xact_lock(hashtextextended(new.id::text, 0));

  if old.username is distinct from new.username then
    if exists (
      select 1 from private.profile_name_change_events e
      where e.user_id = new.id
        and e.change_kind = 'username'
        and e.changed_at > now() - interval '7 days'
    ) then
      raise exception 'AIC_USERNAME_COOLDOWN: username can change once every 7 days'
        using errcode = 'P0001';
    end if;
    insert into private.profile_name_change_events(user_id, change_kind)
      values (new.id, 'username');
  end if;

  if old.display_name is distinct from new.display_name then
    select count(*) into recent_count
    from private.profile_name_change_events e
    where e.user_id = new.id
      and e.change_kind = 'display_name'
      and e.changed_at > now() - interval '3 days';
    if recent_count >= 2 then
      raise exception 'AIC_DISPLAY_NAME_LIMIT: display name can change at most twice in 3 days'
        using errcode = 'P0001';
    end if;
    insert into private.profile_name_change_events(user_id, change_kind)
      values (new.id, 'display_name');
  end if;

  return new;
end;
$$;
revoke all on function private.enforce_profile_name_change_limits() from public, anon, authenticated;

commit;
