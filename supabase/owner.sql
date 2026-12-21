-- Step 2. Substitute the verified owner's Auth UID, not an email or a key.
-- Run once in SQL Editor after setup.sql. Repeating with the same owner is safe.
select drape_private.bootstrap('REPLACE_WITH_YOUR_USER_UID'::uuid);
select mode from drape_private.settings;
