-- Owner-controlled server membership administration.
begin;

create or replace function public.aic_manage_server_member(
  p_server_id uuid,
  p_target_user_id uuid,
  p_action text
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, private
as $$
declare
  v_actor uuid := auth.uid();
  v_owner uuid;
  v_current_role text;
  v_new_role text;
begin
  if v_actor is null then
    raise exception 'authentication_required' using errcode = '42501';
  end if;
  if not private.has_beta_access() then
    raise exception 'beta_access_required' using errcode = '42501';
  end if;
  if p_action is null or p_action not in ('promote','demote','remove') then
    raise exception 'invalid_member_action' using errcode = '22023';
  end if;
  if p_target_user_id is null or p_target_user_id = v_actor then
    raise exception 'invalid_target_member' using errcode = '22023';
  end if;

  select owner_id into v_owner
  from public.aic_servers
  where id = p_server_id
  for update;

  if v_owner is null then
    raise exception 'server_not_found' using errcode = 'P0002';
  end if;
  if v_owner <> v_actor then
    raise exception 'server_owner_required' using errcode = '42501';
  end if;

  select role into v_current_role
  from public.aic_server_members
  where server_id = p_server_id and user_id = p_target_user_id
  for update;

  if v_current_role is null or v_current_role = 'owner' then
    raise exception 'target_member_not_manageable' using errcode = 'P0002';
  end if;

  if p_action = 'remove' then
    delete from public.aic_server_members
    where server_id = p_server_id and user_id = p_target_user_id;
    return jsonb_build_object('server_id',p_server_id,'user_id',p_target_user_id,'action','removed');
  end if;

  v_new_role := case when p_action = 'promote' then 'admin' else 'member' end;
  update public.aic_server_members
  set role = v_new_role
  where server_id = p_server_id and user_id = p_target_user_id;

  return jsonb_build_object('server_id',p_server_id,'user_id',p_target_user_id,'role',v_new_role);
end;
$$;

revoke all on function public.aic_manage_server_member(uuid,uuid,text) from public, anon;
grant execute on function public.aic_manage_server_member(uuid,uuid,text) to authenticated;

commit;
