// Run the real migration in an isolated PostgreSQL instance with minimal
// Supabase auth/storage schemas. No external connection or Supabase keys.
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {PGlite} from "@electric-sql/pglite"
const db=new PGlite()
const a=crypto.randomUUID(), b=crypto.randomUUID(), p=crypto.randomUUID()+".webp"
try{
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create schema storage;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
    create function storage.foldername(text) returns text[] language sql immutable as
      $$ select string_to_array($1,'/') $$;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(bucket_id text,name text,primary key(bucket_id,name));
    alter table storage.objects enable row level security;
    grant usage on schema auth,storage to authenticated,anon;
    grant all on storage.objects to authenticated,anon;
    insert into auth.users values ('${a}'),('${b}');
  `)
  const sql=readFileSync("supabase/setup.sql","utf8")
  await db.exec(sql)
  await db.exec(sql)
  const rows=async stmt=>(await db.query(stmt)).rows
  assert.deepEqual(await rows("select public from storage.buckets"),[{public:false}])
  await db.exec("set role anon")
  await assert.rejects(rows("select * from drape_wardrobes"))
  await db.exec(`set role authenticated;set test.uid='${a}'`)
  await db.exec(`insert into drape_wardrobes(owner) values('${a}');insert into storage.objects values('drape-photos','${a}/${p}')`)
  assert.equal((await rows("select * from drape_wardrobes")).length,1)
  assert.equal((await rows("select * from storage.objects")).length,1)
  await assert.rejects(db.exec(`insert into drape_wardrobes(owner) values('${b}')`))
  await assert.rejects(db.exec(`insert into storage.objects values('drape-photos','${b}/${p}')`))
  await assert.rejects(db.exec(`update drape_wardrobes set owner='${b}'`))
  await db.exec(`set test.uid='${b}'`)
  assert.deepEqual(await rows("select * from drape_wardrobes"),[])
  assert.deepEqual(await rows("select * from storage.objects"),[])
  assert.deepEqual(await rows("update drape_wardrobes set revision=17 returning owner"),[])
  assert.deepEqual(await rows("delete from storage.objects returning name"),[])
  await db.exec(`insert into drape_wardrobes(owner) values('${b}');insert into storage.objects values('drape-photos','${b}/${p}')`)
  await db.exec(`set test.uid='${a}'`)
  assert.deepEqual(await rows("select owner from drape_wardrobes"),[{owner:a}])
  assert.deepEqual(await rows("select name from storage.objects"),[{name:a+"/"+p}])
  assert.deepEqual(await rows("delete from storage.objects returning name"),[{name:a+"/"+p}])
  console.log("PostgreSQL checks passed for repeatable setup, private bucket, account and image isolation.")
}finally{await db.close()}
