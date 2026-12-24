-- Correctly resolve the friendship from the direct conversation participants.
create or replace function public.track_aic_friendship_message_streak()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_friendship_id uuid;
  v_low uuid;
  v_high uuid;
  v_anchor date;
  v_streak integer;
begin
  select c.user_low,c.user_high into v_low,v_high
  from public.aic_direct_conversations c
  where c.id=new.conversation_id
    and new.sender_id in (c.user_low,c.user_high);
  if v_low is null or v_high is null then return new; end if;

  select f.id into v_friendship_id
  from public.aic_friendships f
  where f.status='accepted' and f.user_low=v_low and f.user_high=v_high
  limit 1;
  if v_friendship_id is null then return new; end if;

  insert into public.aic_friendship_daily_activity(friendship_id,user_id,activity_date)
  values(v_friendship_id,new.sender_id,(new.created_at at time zone 'UTC')::date)
  on conflict do nothing;

  select max(activity_date) into v_anchor
  from (
    select activity_date from public.aic_friendship_daily_activity
    where friendship_id=v_friendship_id
    group by activity_date having count(distinct user_id)=2
  ) mutual_days;

  if v_anchor is null then
    v_streak := 0;
  else
    with mutual_days as (
      select activity_date from public.aic_friendship_daily_activity
      where friendship_id=v_friendship_id
      group by activity_date having count(distinct user_id)=2
    ),
    backfill as (
      select activity_date,
        activity_date + (row_number() over(order by activity_date desc)-1)::int as expected_date
      from mutual_days where activity_date <= v_anchor
    )
    select count(*)::int into v_streak from backfill where expected_date=v_anchor;
    if v_anchor < (now() at time zone 'UTC')::date - 1 then v_streak := 0; end if;
  end if;

  insert into public.aic_friendship_streaks(friendship_id,current_streak,longest_streak,last_mutual_date,updated_at)
  values(v_friendship_id,v_streak,v_streak,v_anchor,now())
  on conflict(friendship_id) do update set
    current_streak=excluded.current_streak,
    longest_streak=greatest(public.aic_friendship_streaks.longest_streak,excluded.current_streak),
    last_mutual_date=excluded.last_mutual_date,
    updated_at=now();
  return new;
end;
$$;
