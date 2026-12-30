-- Read-only checks for SQL Editor. Never prints emails, UIDs or credentials.
-- Check all other storage policies listed below by hand. Permissive policies
-- can combine, and another bucket's policy might allow a Drape object.
select
  (select count(*)=1 from drape_private.settings s join auth.users u on s.owner=u.id
    where u.email_confirmed_at is not null and u.email is not null) as owner_verified,
  public.drape_registration() as registration,
  (select count(*)=1 from drape_private.service_config) as usage_configured,
  not has_function_privilege('anon','public.drape_usage()','execute') as anonymous_usage_blocked,
  not has_table_privilege('authenticated','drape_private.member_days','select') as raw_activity_private,
  (select bool_and(prosrc like '%admin_ready%') and count(*)=3 from pg_proc
    where pronamespace='drape_private'::regnamespace and proname in ('panel','decide','usage_report')) as admin_mfa_guards,
  (select relrowsecurity from pg_class where oid='public.drape_wardrobes'::regclass) as wardrobe_rls,
  (select relrowsecurity from pg_class where oid='storage.objects'::regclass) as storage_rls,
  (select count(*)=1 from storage.buckets where id='drape-photos' and not public
    and file_size_limit=4000000 and allowed_mime_types=array['image/webp']) as private_photos,
  (select count(*)=3 from pg_policies where schemaname='storage' and tablename='objects'
    and policyname in ('drape_photo_read','drape_photo_add','drape_photo_remove')
    and concat(qual,with_check) like '%access_state%') as photo_guards,
  (select count(*)=1 from pg_policies where schemaname='public' and tablename='drape_wardrobes'
    and policyname='drape_owner' and qual like '%access_state%' and with_check like '%access_state%') as wardrobe_guard,
  (select count(*)=1 from pg_trigger where tgrelid='auth.users'::regclass and tgname='drape_verified'
    and tgenabled in ('O','A')) as confirmation_trigger,
  not has_function_privilege('anon','public.drape_decide(uuid,text,integer)','execute') as anonymous_decisions_blocked,
  not has_function_privilege('authenticated','drape_private.bootstrap(uuid)','execute') as owner_setup_locked,
  not has_table_privilege('authenticated','drape_private.members','update') as direct_approval_blocked;
select schemaname,tablename,policyname,cmd,roles,qual,with_check from pg_policies
where (schemaname='storage' and tablename='objects' and policyname not in ('drape_photo_read','drape_photo_add','drape_photo_remove'))
   or (schemaname='public' and tablename='drape_wardrobes' and policyname<>'drape_owner');
