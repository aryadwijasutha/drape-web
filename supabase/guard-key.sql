-- OPTIONAL. Run once after setup.sql in the SQL Editor as project owner.
-- Rerunning rotates the key. Copy the single returned value to the server
-- environment DRAPE_GUARD_KEY and redeploy. Never commit or share it.
with secret as materialized (
  select replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','') as token
)
update drape_private.service_config
set guard_hash=sha256(convert_to(secret.token,'UTF8')),
    guard_start=coalesce(guard_start,(now() at time zone 'Asia/Jakarta')::date)
from secret where singleton returning secret.token as "DRAPE_GUARD_KEY";
