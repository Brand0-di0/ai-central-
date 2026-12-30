-- The streak activity ledger is maintained only by the SECURITY DEFINER message trigger.
-- The client does not read or write this table directly.
revoke all privileges on table public.aic_friendship_daily_activity from public, anon, authenticated;
