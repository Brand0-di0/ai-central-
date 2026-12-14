create or replace function public.request_aic_friend(target_user_id uuid)
returns text
language plpgsql
security invoker
set search_path = pg_catalog, public, auth, private
as $$
declare
  actor uuid := (select auth.uid());
  low_id uuid;
  high_id uuid;
  existing public.aic_friendships%rowtype;
  inserted_count integer;
begin
  if actor is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if not private.has_beta_access() then raise exception 'BETA_ACCESS_REQUIRED' using errcode = '42501'; end if;
  if target_user_id is null or target_user_id = actor then
    raise exception 'INVALID_FRIEND_TARGET' using errcode = '22023';
  end if;
  if not private.can_receive_aic_friend_request(target_user_id) then
    raise exception 'PROFILE_NOT_AVAILABLE' using errcode = 'P0002';
  end if;

  low_id := least(actor, target_user_id);
  high_id := greatest(actor, target_user_id);

  select * into existing from public.aic_friendships
    where user_low = low_id and user_high = high_id;
  if found then
    if existing.status = 'accepted' then return 'already_friends'; end if;
    if existing.status = 'blocked' then raise exception 'FRIENDSHIP_BLOCKED' using errcode = '42501'; end if;
    if existing.requested_by = actor then return 'request_already_sent'; end if;
    return 'incoming_request_exists';
  end if;

  insert into public.aic_friendships(user_low, user_high, status, requested_by)
    values (low_id, high_id, 'pending', actor)
    on conflict (user_low, user_high) do nothing;
  get diagnostics inserted_count = row_count;
  if inserted_count = 1 then return 'request_sent'; end if;

  select * into existing from public.aic_friendships
    where user_low = low_id and user_high = high_id;
  if not found then return 'request_raced_try_again'; end if;
  if existing.status = 'accepted' then return 'already_friends'; end if;
  if existing.status = 'blocked' then raise exception 'FRIENDSHIP_BLOCKED' using errcode = '42501'; end if;
  if existing.requested_by = actor then return 'request_already_sent'; end if;
  return 'incoming_request_exists';
end;
$$;