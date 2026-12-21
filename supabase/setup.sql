-- Drape Web 4.0. Run in Supabase SQL Editor as the project owner.
-- Rerunnable. On first install, registration stays closed until Step 2.
-- Do not expose drape_private in the Data API.
begin;
create schema if not exists drape_private;
revoke all on schema drape_private from public, anon, authenticated;
grant usage on schema drape_private to anon, authenticated;
create table if not exists drape_private.settings (
  singleton boolean primary key default true check(singleton),
  owner uuid not null references auth.users(id) on delete restrict,
  mode text not null default 'review' check(mode in ('closed','review','open')),
  version integer not null default 1
);
create table if not exists drape_private.members (
  id uuid primary key references auth.users(id) on delete cascade,
  status text not null check(status in ('pending','approved','declined','suspended')),
  created_at timestamptz not null default now(),
  version integer not null default 1
);
create index if not exists drape_members_queue on drape_private.members(status,created_at desc);
create table if not exists drape_private.events (
  event_id bigint generated always as identity primary key,
  happened_at timestamptz not null default now(),
  actor uuid references auth.users(id) on delete set null,
  subject uuid references auth.users(id) on delete set null,
  previous text, decision text not null
);
revoke all on all tables in schema drape_private from public, anon, authenticated;
alter table drape_private.settings enable row level security;
alter table drape_private.members enable row level security;
alter table drape_private.events enable row level security;

-- No first-user ownership, client metadata or email domain checks.
create or replace function drape_private.bootstrap(chosen uuid) returns void
language plpgsql set search_path='' as $$
begin
  if not exists (select 1 from auth.users where id=chosen and email_confirmed_at is not null and email is not null)
    then raise exception 'Create and verify the owner first'; end if;
  if exists(select 1 from drape_private.settings where owner=chosen) then return; end if;
  insert into drape_private.settings(owner) values(chosen) on conflict do nothing;
  if not exists (select 1 from drape_private.settings where owner=chosen)
    then raise exception 'Drape already has a different owner'; end if;
  delete from drape_private.members where id=chosen;
  -- A legacy login needs review even if it already has a wardrobe.
  insert into drape_private.members(id,status)
    select id,'pending' from auth.users where email_confirmed_at is not null and email is not null and id<>chosen
    on conflict do nothing;
end $$;

create or replace function drape_private.registration() returns text
language sql stable security definer set search_path='' as $$
  select coalesce((select mode from drape_private.settings),'closed')
$$;
-- Only a confirmed email creates a request. Closing registration freezes intake.
create or replace function drape_private.enroll(person uuid) returns void
language plpgsql security definer set search_path='' as $$
declare policy text;
begin
  select mode into policy from drape_private.settings where owner<>person for share;
  if policy in ('review','open') then
    insert into drape_private.members(id,status)
      values(person,case when policy='open' then 'approved' else 'pending' end) on conflict do nothing;
  end if;
end $$;
create or replace function drape_private.on_verified() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.email is not null and new.email_confirmed_at is not null then
    perform drape_private.enroll(new.id);
  end if;
  return new;
end $$;
drop trigger if exists drape_verified on auth.users;
create trigger drape_verified after insert or update of email_confirmed_at on auth.users
  for each row execute function drape_private.on_verified();

create or replace function drape_private.access_state() returns text
language sql stable security definer set search_path='' as $$
  select coalesce((select case when s.owner=u.id then 'owner' else m.status end
    from auth.users u cross join drape_private.settings s left join drape_private.members m on m.id=u.id
    where u.id=auth.uid() and u.email is not null and u.email_confirmed_at is not null),'inactive')
$$;
-- A confirmation while closed can be retried on a later sign-in.
create or replace function drape_private.apply() returns void
language plpgsql security definer set search_path='' as $$
begin
  if exists(select 1 from auth.users where id=auth.uid() and email is not null and email_confirmed_at is not null) then
    perform drape_private.enroll(auth.uid());
  end if;
end $$;

create or replace function drape_private.panel(tab text, term text, page_no integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if drape_private.access_state()<>'owner' then raise insufficient_privilege; end if;
  if tab not in ('all','pending','approved','declined','suspended') or length(term)>254
     or page_no not between 0 and 100000 then raise exception 'Invalid filter'; end if;
  return (with filtered as (
    select m.id,u.email,m.status,m.created_at,m.version
    from drape_private.members m join auth.users u on u.id=m.id
    where (tab='all' or m.status=tab) and u.email_confirmed_at is not null
      and strpos(lower(u.email),lower(term))>0
  ), people as (select * from filtered order by created_at desc,id limit 20 offset page_no*20),
  history as (
    select e.happened_at,e.decision,e.previous,u.email from drape_private.events e
    left join auth.users u on u.id=e.subject order by e.event_id desc limit 8
  ) select jsonb_build_object(
    'mode',s.mode,'version',s.version,'total',(select count(*) from filtered),
    'counts',(select jsonb_build_object('all',count(*),'pending',count(*) filter(where m.status='pending'),
      'approved',count(*) filter(where m.status='approved'),'declined',count(*) filter(where m.status='declined'),
      'suspended',count(*) filter(where m.status='suspended')) from drape_private.members m
      join auth.users u on u.id=m.id where u.email_confirmed_at is not null),
    'members',coalesce((select jsonb_agg(people order by created_at desc,id) from people),'[]'::jsonb),
    'events',coalesce((select jsonb_agg(history order by happened_at desc) from history),'[]'::jsonb)
  ) from drape_private.settings s);
end $$;

create or replace function drape_private.decide(person uuid, choice text, expected integer) returns boolean
language plpgsql security definer set search_path='' as $$
declare prior text;
begin
  if drape_private.access_state()<>'owner' then raise insufficient_privilege; end if;
  if person is null then
    select mode into prior from drape_private.settings where version=expected for update;
    if prior is null or choice is null or choice not in ('closed','review','open') or prior=choice then return false; end if;
    update drape_private.settings set mode=choice,version=version+1 where singleton=true;
  else
    select status into prior from drape_private.members where id=person and id<>auth.uid() and version=expected for update;
    if prior is null or choice is null or not (
      (prior='pending' and choice in ('approved','declined')) or
      (prior='approved' and choice='suspended') or
      (prior in ('declined','suspended') and choice='approved')
    ) then return false; end if;
    update drape_private.members set status=choice,version=version+1 where id=person;
  end if;
  insert into drape_private.events(actor,subject,previous,decision) values(auth.uid(),person,prior,choice);
  return true;
end $$;
-- One atomic rolling counter per account, shared across function instances.
create table if not exists drape_private.import_limits (
  id uuid primary key references auth.users(id) on delete cascade,
  started timestamptz not null,used integer not null
);
alter table drape_private.import_limits enable row level security;
revoke all on drape_private.import_limits from public, anon, authenticated;
create or replace function drape_private.reserve_import() returns boolean
language plpgsql security definer set search_path='' as $$
declare t timestamptz:=clock_timestamp();
begin
  if drape_private.access_state() not in ('owner','approved') then return false; end if;
  insert into drape_private.import_limits as quota(id,started,used) values(auth.uid(),t,1)
  on conflict (id) do update set
    started=case when quota.started<=t-interval '1 minute' then t else quota.started end,
    used=case when quota.started<=t-interval '1 minute' then 1 else quota.used+1 end
  where quota.used<20 or quota.started<=t-interval '1 minute';
  return found;
end $$;
create or replace function public.drape_reserve_import() returns boolean language sql security invoker set search_path=''
 as $$ select drape_private.reserve_import() $$;
revoke all on function public.drape_reserve_import() from public,anon,authenticated;
grant execute on function public.drape_reserve_import() to authenticated;

revoke all on all functions in schema drape_private from public,anon,authenticated;
grant execute on function drape_private.registration() to anon,authenticated;
grant execute on function drape_private.reserve_import(),drape_private.access_state(),drape_private.apply(),drape_private.panel(text,text,integer),
 drape_private.decide(uuid,text,integer) to authenticated;

-- Narrow RPC wrappers. Privileged functions stay in the unexposed schema.
create or replace function public.drape_registration() returns text language sql stable security invoker set search_path=''
 as $$ select drape_private.registration() $$;
create or replace function public.drape_access() returns text language sql stable security invoker set search_path=''
 as $$ select drape_private.access_state() $$;
create or replace function public.drape_apply() returns void language sql security invoker set search_path=''
 as $$ select drape_private.apply() $$;
create or replace function public.drape_panel(tab text, term text, page_no integer) returns jsonb language sql stable security invoker set search_path=''
 as $$ select drape_private.panel(tab,term,page_no) $$;
create or replace function public.drape_decide(person uuid, choice text, expected integer) returns boolean language sql security invoker set search_path=''
 as $$ select drape_private.decide(person,choice,expected) $$;
revoke all on function public.drape_access(),public.drape_apply(),public.drape_panel(text,text,integer),
 public.drape_decide(uuid,text,integer),public.drape_registration() from public,anon,authenticated;
grant execute on function public.drape_registration() to anon,authenticated;
grant execute on function public.drape_access(),public.drape_apply(),public.drape_panel(text,text,integer),
 public.drape_decide(uuid,text,integer) to authenticated;
create table if not exists public.drape_wardrobes (
  owner uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null default 1 check (revision >= 1),
  entries jsonb not null default '{}'::jsonb check (jsonb_typeof(entries) = 'object')
);
alter table public.drape_wardrobes enable row level security;
revoke all on public.drape_wardrobes from public, anon, authenticated;
grant select, insert, update on public.drape_wardrobes to authenticated;
drop policy if exists drape_owner on public.drape_wardrobes;
create policy drape_owner on public.drape_wardrobes for all to authenticated
  using ((select auth.uid()) = owner and (select drape_private.access_state()) in ('approved','owner'))
  with check ((select auth.uid()) = owner and (select drape_private.access_state()) in ('approved','owner'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('drape-photos', 'drape-photos', false, 4000000, array['image/webp'])
on conflict (id) do update set public=false, file_size_limit=4000000, allowed_mime_types=array['image/webp'];

drop policy if exists drape_photo_read on storage.objects;
drop policy if exists drape_photo_add on storage.objects;
drop policy if exists drape_photo_remove on storage.objects;
create policy drape_photo_read on storage.objects for select to authenticated
  using (bucket_id='drape-photos' and (select drape_private.access_state()) in ('approved','owner') and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy drape_photo_add on storage.objects for insert to authenticated
  with check (bucket_id='drape-photos' and (select drape_private.access_state()) in ('approved','owner') and (storage.foldername(name))[1]=(select auth.uid())::text
              and name ~ '^[a-f0-9-]{36}/[a-f0-9-]{36}[.]webp$');
create policy drape_photo_remove on storage.objects for delete to authenticated
  using (bucket_id='drape-photos' and (select drape_private.access_state()) in ('approved','owner') and (storage.foldername(name))[1]=(select auth.uid())::text);
commit;
