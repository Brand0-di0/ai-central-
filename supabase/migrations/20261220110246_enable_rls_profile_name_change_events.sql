-- Defense in depth for private profile-name change history.
-- This table has no client-role grants and is intentionally not exposed to clients.
-- Keep it without client policies; privileged server-side operations remain the only access path.
ALTER TABLE private.profile_name_change_events ENABLE ROW LEVEL SECURITY;
