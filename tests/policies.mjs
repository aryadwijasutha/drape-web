// Run the real migration in an isolated PostgreSQL instance with minimal
// Supabase auth/storage schemas. No external connection or Supabase keys.
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {PGlite} from "@electric-sql/pglite"
const db=new PGlite()
const c=crypto.randomUUID(),d=crypto.randomUUID(),e=crypto.randomUUID(),f=crypto.randomUUID()
const a=crypto.randomUUID(), b=crypto.randomUUID(), p=crypto.randomUUID()+".webp"
try{
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create schema storage;
    create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
    create function auth.jwt() returns jsonb language sql stable as
      $$ select jsonb_build_object('aal',current_setting('test.aal',true),'session_id',current_setting('test.sid',true),'amr',jsonb_build_array(jsonb_build_object('method','password'))) $$;
    create function storage.foldername(text) returns text[] language sql immutable as
      $$ select string_to_array($1,'/') $$;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
    create table storage.objects(bucket_id text,name text,primary key(bucket_id,name));
    alter table storage.objects enable row level security;
    grant usage on schema auth,storage to authenticated,anon;
    grant all on storage.objects to authenticated,anon;
    insert into auth.users values ('${a}','admin@demo.test',now()),('${b}','new@demo.test',null);
  `)
  const sql=readFileSync("supabase/setup.sql","utf8")
  await db.exec(sql)
  await db.exec(sql)
  const rows=async stmt=>(await db.query(stmt)).rows
  assert.deepEqual(await rows("select public from storage.buckets"),[{public:false}])
  const check=async(stmt,value)=>assert.equal((await rows("select "+stmt+" as x"))[0].x,value)
  await check("drape_registration()","closed")
  await assert.rejects(rows(`select drape_private.bootstrap('${b}')`))
  await db.exec(`select drape_private.bootstrap('${a}'); update auth.users set email_confirmed_at=now() where id='${b}'`)
  const verification=await db.exec(readFileSync("supabase/verify.sql","utf8"))
  const {registration,...checks}=verification[0].rows[0]
  assert.equal(registration,"review")
  assert.ok(Object.values(checks).every(b=>b===true),JSON.stringify(checks))
  assert.equal(verification[1].rows.length,0)
  const guard=(await rows(readFileSync('supabase/guard-key.sql','utf8')))[0].DRAPE_GUARD_KEY
  assert.equal(guard.length,64)
  await db.exec("set role anon")
  await assert.rejects(rows("select drape_usage()"))
  await assert.rejects(rows("select drape_guard('bad','probe','')"))
  for(let i=0;i<5;i++)await check(`drape_guard('${guard}','mail',repeat('b',64))`,i<4)
  await check(`drape_guard('${guard}','failed','')`,true)
  await check(`drape_guard('${guard}','throttled','')`,true)
  await check("drape_registration()","review")
  await assert.rejects(rows("select drape_panel('all','',0)"))
  await db.exec(`set role authenticated;set test.uid='${b}'`)
  await check("drape_access()","pending")
  await check("drape_reserve_import()",false)
  await check("drape_reserve_upload()","inactive")
  await assert.rejects(rows("select * from drape_private.members"))
  await assert.rejects(db.exec(`insert into drape_wardrobes(owner) values('${b}')`))
  await assert.rejects(db.exec(`insert into storage.objects values('drape-photos','${b}/${p}')`))
  await assert.rejects(rows("select drape_panel('pending','',0)"))
  await assert.rejects(rows(`select drape_decide('${b}','approved',1)`))
  await assert.rejects(rows("select drape_decide(null,'open',1)"))
  await db.exec(`set test.uid='${a}'`)
  await check("drape_access()","owner")
  await check("drape_admin_ready()",false)
  await assert.rejects(rows("select drape_panel('pending','',0)"))
  await assert.rejects(rows("select drape_decide(null,'open',1)"))
  await assert.rejects(rows("select drape_usage()"))
  await db.exec("set test.aal='aal2'")
  await check("drape_admin_ready()",true)
  await check("drape_activity('add')",false)
  for(let i=0;i<21;i++)await check("drape_reserve_import()",i<20)
  await check("drape_panel('pending','new@',0)->>'total'","1")
  await check(`drape_decide('${a}','suspended',1)`,false)
  await check(`drape_decide('${b}','approved',1)`,true)
  await check(`drape_decide('${b}','declined',1)`,false)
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
  await check(`drape_decide('${b}','suspended',2)`,true)
  await db.exec(`set test.uid='${b}'`)
  await check("drape_access()","suspended")
  assert.deepEqual(await rows("select * from drape_wardrobes"),[])
  assert.deepEqual(await rows("select * from storage.objects"),[])
  assert.deepEqual(await rows("delete from storage.objects returning name"),[])
  await db.exec(`reset role;insert into auth.users values('${c}','c@demo.test',now()),('${d}','d@demo.test',now());set role authenticated;set test.uid='${a}'`)
  await check(`drape_decide('${c}','declined',1)`,true)
  await check("drape_decide(null,'open',1)",true)
  await check("drape_decide(null,'closed',1)",false)
  await db.exec(`reset role;insert into auth.users values('${e}','e@demo.test',now());set role authenticated;`)
  for(const [id,state] of [[b,"suspended"],[c,"declined"],[d,"pending"],[e,"approved"]]){
    await db.exec(`set test.uid='${id}';select drape_apply()`)
    await check("drape_access()",state)
  }
  await db.exec(`set test.uid='${a}'`)
  await check("drape_decide(null,'closed',2)",true)
  await check(`drape_decide('${b}','approved',3)`,true)
  await db.exec(`reset role;insert into auth.users values('${f}','f@demo.test',now());set role authenticated;set test.uid='${f}';select drape_apply()`)
  await check("drape_access()","inactive")
  await db.exec(`set test.uid='${b}'`)
  await check("drape_access()","approved")
  await assert.rejects(rows("select drape_usage()"))
  await assert.rejects(rows("select * from drape_private.member_days"))
  await db.exec("set test.sid='one'")
  for(const k of ["login","login","owned_save","owned_save","owned_plan"])await check("drape_activity('"+k+"')",true)
  await check("drape_activity('other')",false)
  await db.exec(`set test.uid='${e}';set test.sid='two'`)
  await check("drape_activity('login')",true)
  await db.exec("set test.sid='three'")
  await check("drape_activity('login')",true)
  await db.exec(`set test.uid='${b}'`)
  await check("drape_reserve_import()",true)
  assert.equal((await rows("select * from drape_wardrobes")).length,1)
  await db.exec(`set test.uid='${a}'`)
  await check("jsonb_array_length(drape_panel('all','',0)->'events')",6)
  const report=(await rows("select drape_usage() as x"))[0].x
  assert.equal(report.days.length,30)
  assert.deepEqual(report.days.at(-1),{date:report.today,active:1,logins:3,people:2,outfits:1,failures:1,throttled:1})
  assert.deepEqual(report.features,{add:0,edit:0,save:1,plan:1,wear:0})
  assert.equal(report.outfits,1)
  assert.ok(!JSON.stringify(report).includes(b))
  await db.exec("reset role")
  await db.exec(`insert into drape_private.member_days(day,member,actions) values
    ('${report.today}'::date-6,'${e}',array['edit']),
    ('${report.today}'::date-7,'${d}',array['owned_wear']),
    ('${report.today}'::date-30,'${c}',array['edit'])`)
  const back=(await rows("select drape_usage() as x"))[0].x
  assert.deepEqual([back.weekly,back.monthly,back.outfits],[2,3,1])
  await check("(select count(*)::int from drape_private.member_days)",4)
  console.log("Admin MFA, owner-only usage, deduplication, retention, reporting windows and mail counters passed.")
  await db.exec(sql)
  await db.exec(`set role authenticated;set test.uid='${a}'`)
  for(let i=0;i<61;i++)await check("drape_reserve_upload()",i<60?"ok":"limit")
  await db.exec(`reset role;insert into storage.objects select 'drape-photos','${a}/'||i||'.webp' from generate_series(1,1000) i; set role authenticated`)
  await check("drape_reserve_upload()","quota")
  await assert.rejects(db.exec(`insert into storage.objects values('drape-photos','${a}/${p}')`))
  await check("drape_registration()","closed")
  console.log("PostgreSQL checks passed for repeatable setup, private bucket, account and image isolation.")
}finally{await db.close()}
