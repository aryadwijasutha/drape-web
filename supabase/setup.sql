-- Run in a new Supabase project. This script can be run again.
begin;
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
  using ((select auth.uid()) = owner)
  with check ((select auth.uid()) = owner);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('drape-photos', 'drape-photos', false, 4000000, array['image/webp'])
on conflict (id) do update set public=false, file_size_limit=4000000, allowed_mime_types=array['image/webp'];

drop policy if exists drape_photo_read on storage.objects;
drop policy if exists drape_photo_add on storage.objects;
drop policy if exists drape_photo_remove on storage.objects;
create policy drape_photo_read on storage.objects for select to authenticated
  using (bucket_id='drape-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy drape_photo_add on storage.objects for insert to authenticated
  with check (bucket_id='drape-photos' and (storage.foldername(name))[1]=(select auth.uid())::text
              and name ~ '^[a-f0-9-]{36}/[a-f0-9-]{36}[.]webp$');
create policy drape_photo_remove on storage.objects for delete to authenticated
  using (bucket_id='drape-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);
commit;
