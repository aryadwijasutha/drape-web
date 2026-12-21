// Exercise the actual handlers with isolated cookies and a simulated Supabase
// transport. PostgreSQL policy behavior is tested separately in policies.mjs.
import assert from "node:assert/strict"
import {readFileSync,mkdtempSync,rmSync} from "node:fs"
import {resolve} from "node:path"
import {pathToFileURL} from "node:url"
import {build} from "esbuild"
const a=crypto.randomUUID(),b=crypto.randomUUID()
const site="https://drape.example"
Object.assign(process.env,{SUPABASE_URL:"https://mock-project.supabase.co",SUPABASE_PUBLISHABLE_KEY:"sb_publishable_fixture"})
const tmp=mkdtempSync(resolve("tests/test-"))
const photos=new Map(),states=new Map(),access=new Map()
const email=id=>id+"@example.test"
let policy="closed",member="pending",passwordChangedFor=null,recoverySentTo=null
const records=[a,b].map(id=>({id,email:email(id),email_confirmed_at:"2026-01-01T00:00:00Z",app_metadata:{},user_metadata:{},aud:"authenticated",role:"authenticated"}))
function fresh(){
 const jar=new Map()
 return {getAll:()=>Array.from(jar,([name,value])=>({name,value})),set(name,value,options){
  assert.ok(options.httpOnly)
  if(value)jar.set(name,value);else jar.delete(name)
 }}
}
const first=fresh(), phone=fresh(), other=fresh()
globalThis.fetch=async(input,init)=>{
 const request=new Request(input,init)
 const url=new URL(request.url)
 assert.equal(url.host,"mock-project.supabase.co")
 const path=url.pathname
 if(path==="/rest/v1/rpc/drape_registration")return Response.json(policy)
 if(path==="/auth/v1/recover"){
   recoverySentTo=(await request.json()).email
   return Response.json({})
 }
 if(path==="/auth/v1/signup"||path==="/auth/v1/resend")return Response.json({id:b})
 if(path==="/auth/v1/token"||path==="/auth/v1/verify"){
   const body=await request.json()
   const user=records.find(r=>r.email===body.email)
   if(!user||(path.endsWith("verify")?body.token!=="404040":body.password!=="test-password"))return Response.json({message:"invalid"},{status:400})
   const token=crypto.randomUUID()
   access.set(token,user)
   return Response.json({access_token:token,refresh_token:crypto.randomUUID(),token_type:"bearer",expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user})
 }
 const token=request.headers.get("authorization")?.slice(7)
 const user=access.get(token)
 if(!user)return Response.json({message:"unauthorized"},{status:401})
 if(path==="/auth/v1/user"){
   if(request.method==="PUT"&&(await request.json()).password)passwordChangedFor=user.id
   return Response.json(user)
 }
 if(path==="/auth/v1/logout"){
   if(url.searchParams.get("scope")==="others"){
     for(const [key,account] of access)if(key!==token&&account.id===user.id)access.delete(key)
   }else access.delete(token)
   return new Response(null,{status:204})
 }
 if(path==="/rest/v1/rpc/drape_access")return Response.json(user.id===a?"owner":member)
 if(path==="/rest/v1/rpc/drape_reserve_import")return Response.json(true)
 if(path==="/rest/v1/rpc/drape_apply")return new Response(null,{status:204})
 if(path==="/rest/v1/rpc/drape_panel"){
   assert.equal(user.id,a)
   return Response.json({members:[{id:b,email:email(b),status:member,version:1}],mode:policy})
 }
 if(path==="/rest/v1/rpc/drape_decide"){
   assert.equal(user.id,a)
   const decision=await request.json()
   if(decision.person===b)member=decision.choice
   else policy=decision.choice
   return Response.json(true)
 }
 if(path==="/rest/v1/drape_wardrobes"){
   assert.ok(user.id===a||member==="approved")
   const old=states.get(user.id)
   if(request.method!=="POST")assert.equal(url.searchParams.get("owner"),"eq."+user.id)
   if(request.method==="GET")return Response.json(old?[old]:[])
   const changes=await request.json()
   if(request.method==="PATCH")assert.equal(url.searchParams.get("revision"),"eq."+old.revision)
   else assert.equal(changes.owner,user.id)
   states.set(user.id,changes)
   const out={revision:changes.revision}
   return Response.json(request.headers.get("accept")?.includes("object")?out:[out])
 }
 if(path.startsWith("/storage/v1/object/")){
   const key=path.split("/drape-photos/").at(-1)
   if(request.method==="DELETE"){
     for(const k of (await request.json()).prefixes){assert.ok(k.startsWith(user.id+"/"));photos.delete(k)}
     return Response.json([])
   }
   assert.ok(key.startsWith(user.id+"/"))
   if(request.method==="GET")return photos.has(key)?new Response(photos.get(key)):Response.json({error:"unknown"},{status:404})
   photos.set(key,await request.arrayBuffer())
   return Response.json({Key:key,Id:crypto.randomUUID()})
 }
 throw Error("Unexpected fixture request "+path)
}
try{
 await build({entryPoints:{demo:"lib/demo-access.ts",admin:"app/api/admin/route.ts",photo:"app/api/import-photo/route.ts",auth:"app/api/auth/route.ts",wardrobe:"app/api/wardrobe/route.ts"},bundle:true,outdir:tmp,platform:"node",
   packages:"external",format:"esm",outExtension:{".js":".mjs"},plugins:[{name:"fixture",setup(plugin){
    plugin.onResolve({filter:/^next\/headers$/},()=>({path:"cookies",namespace:"fixtures"}))
    plugin.onLoad({filter:/.*/,namespace:"fixtures"},()=>({contents:"export const cookies=async()=>globalThis.testJar"}))
   }}]})
 const demo=await import(pathToFileURL(tmp+"/demo.mjs"))
 const tryDemo=async jar=>{globalThis.testJar=jar;return demo.canTryDemo()}
 process.env.NODE_ENV="production"
 delete process.env.DRAPE_DEMO_ACCESS
 assert.equal(await tryDemo(first),true)
 process.env.DRAPE_DEMO_ACCESS="owner"
 assert.equal(await tryDemo(first),false)
 process.env.DRAPE_DEMO_ACCESS="public"
 assert.equal(await tryDemo(first),true)
 assert.equal(states.size,0)
 process.env.DRAPE_DEMO_ACCESS="invalid"
 assert.equal(await tryDemo(first),false)
 process.env.DRAPE_DEMO_ACCESS="owner"
 const auth=await import(pathToFileURL(tmp+"/auth.mjs"))
 const importer=await import(pathToFileURL(tmp+"/photo.mjs"))
 const importLink=(jar,address,origin=site)=>{
   globalThis.testJar=jar
   return importer.POST(new Request(site+"/api/import-photo",{method:"POST",headers:{origin,host:new URL(site).host,"x-drape":"import-photo","content-type":"text/plain"},body:address}))
 }
 const api=await import(pathToFileURL(tmp+"/wardrobe.mjs"))
 const panel=await import(pathToFileURL(tmp+"/admin.mjs"))
 const list={op:"list",tab:"pending",term:"",page_no:0}
 const approve={op:"member",person:b,expected:1,choice:"approved"}
 const admin=async(jar,body,origin=site)=>{
   globalThis.testJar=jar
   return panel.POST(new Request(site+"/api/admin",{method:"POST",headers:{...postHeaders,"x-drape":"admin",origin},body:JSON.stringify(body)}))
 }
 const postHeaders={"x-drape":"auth",origin:site,host:new URL(site).host,"content-type":"application/json"}
 const login=async(jar,id,mode="login",headers=postHeaders,token="404040")=>{
   globalThis.testJar=jar
   return auth.POST(new Request(site+"/api/auth",{method:"POST",headers,body:JSON.stringify({mode,token,email:email(id),password:"test-password"})}))
 }
 const get=async(jar,img="")=>{
   globalThis.testJar=jar
   const res=await api.GET(new Request(site+"/api/wardrobe"+(img?"?image="+img:"")))
   assert.match(res.headers.get("cache-control"),/no-store/)
   return res
 }
 const read=async jar=>{const res=await get(jar);assert.equal(res.status,200);return res.json()}
 async function write(jar,tag,action,photo,revision=states.get(a)?.revision??0){
   globalThis.testJar=jar
   const form=new FormData();form.set("data",JSON.stringify(action))
   if(photo)form.set("photo",new Blob([photo],{type:"image/webp"}),"shirt.webp")
   return api.POST(new Request(site+"/api/wardrobe",{method:"POST",headers:{origin:site,host:new URL(site).host,"x-drape":"wardrobe","x-drape-account":tag,"x-drape-revision":String(revision)},body:form}))
 }
 assert.equal((await importLink(first,"invalid")).status,401)
 assert.equal((await get(first)).status,401)
 assert.equal((await login(first,a,"signup")).status,403)
 assert.equal((await admin(other,list)).status,401)
 assert.equal((await login(other,b)).status,200)
 assert.equal(await tryDemo(other),false)
 assert.equal((await get(other)).status,403)
 assert.equal((await admin(other,approve)).status,403)
 assert.equal((await login(other,b,"logout")).status,200)
 assert.equal((await login(first,a,"login",{...postHeaders,origin:"https://outside.example"})).status,403)
 assert.equal((await login(first,a)).status,200)
 assert.equal(await tryDemo(first),true)
 process.env.DRAPE_DEMO_ACCESS="public"
 assert.equal((await get(fresh())).status,401)
 assert.equal((await admin(fresh(),list)).status,401)
 process.env.DRAPE_DEMO_ACCESS="owner"
 assert.equal((await importLink(first,"invalid","https://different.example")).status,403)
 assert.equal((await importLink(first,"x".repeat(8200))).status,400)
 assert.equal((await importLink(first,"invalid")).status,422)
 const initial=await read(first)
 assert.deepEqual(initial.wardrobe.member,{name:"",section:"Last used"})
 assert.equal(initial.wardrobe.guided,false)
 const tag=initial.account.tag
 assert.equal((await write(first,tag,{op:"tutorial"})).status,200)
 const shirt={id:crypto.randomUUID(),section:"Men",name:"Camp shirt",group:"Tops",kind:"Camp shirt",color:"Olive",fit:"Regular",pattern:"Solid"}
 const photo=readFileSync("public/pieces/olive.webp")
 const shirtResponse=await write(first,tag,{op:"put",piece:shirt},photo)
 assert.equal(shirtResponse.status,200)
 const image=(await shirtResponse.json()).pieces[0].photo
 assert.ok(image)
 assert.equal((await login(phone,a)).status,200)
 const second=await read(phone)
 assert.equal(second.wardrobe.guided,true)
 assert.equal(second.account.tag,tag)
 assert.equal(second.wardrobe.pieces[0].id,shirt.id)
 assert.deepEqual(Buffer.from(await (await get(phone,image)).arrayBuffer()),photo)
 assert.equal((await write(phone,tag,{op:"favorite",id:shirt.id,on:true})).status,200)
 assert.deepEqual((await read(first)).wardrobe.favorites,[shirt.id])
 assert.equal((await admin(first,list,"https://other.test")).status,403)
 assert.equal((await admin(first,{...approve,choice:"owner"})).status,400)
 assert.equal((await admin(first,{op:"mode",choice:"review",expected:1})).status,200)
 assert.equal(policy,"review")
 assert.equal((await login(other,b,"signup")).status,200)
 assert.equal((await login(other,b,"resend")).status,200)
 assert.equal((await login(other,b,"verify",postHeaders,"202020")).status,401)
 assert.equal((await login(other,b,"verify")).status,200)
 assert.equal((await get(other,image)).status,403)
 assert.equal((await write(other,tag,{op:"tutorial"})).status,403)
 assert.equal((await importLink(other,"invalid")).status,403)
 assert.equal((await admin(other,list)).status,403)
 const requests=await (await admin(first,list)).json()
 assert.equal(requests.members[0].status,"pending")
 assert.equal((await admin(first,approve)).status,200)
 assert.equal(await tryDemo(other),false)
 console.log("Demo visibility, owner access, public guest and private API checks passed.")
 assert.equal((await read(other)).account.admin,false)
 assert.equal((await admin(other,list)).status,403)
 assert.equal((await write(first,tag,{op:"tutorial"},undefined,0)).status,412)
 assert.equal((await admin(first,{...approve,choice:"suspended"})).status,200)
 assert.equal((await get(other)).status,403)
 assert.equal((await admin(first,approve)).status,200)
 assert.equal((await login(other,b,"logout")).status,200)
 assert.equal((await login(other,b)).status,200)
 const outsider=await read(other)
 assert.deepEqual(outsider.wardrobe.pieces,[])
 assert.equal(outsider.wardrobe.guided,false)
 assert.equal((await get(other,image)).status,404)
 assert.equal((await write(other,tag,{op:"tutorial"})).status,409)
 const icon="data:image/jpeg;base64,/9j/"+("A".repeat(160))
 const prefs={name:"Sam",section:"Women",photo:icon}
 const update={op:"member",member:prefs}
 const revision=(await read(first)).wardrobe.revision
 assert.equal((await write(fresh(),tag,update)).status,401)
 assert.equal((await write(other,tag,update)).status,409)
 for(const invalid of [{admin:true},{email:email(b)},{name:"a".repeat(51)},{photo:"https://example.test/p.jpg"},{photo:icon.repeat(500)},{section:"All"}]){
   assert.equal((await write(first,tag,{...update,member:{...prefs,...invalid}})).status,400)
 }
 assert.equal((await write(first,tag,{...update,member:{...prefs,name:" Sam "}})).status,200)
 const checked=await read(phone)
 assert.equal(checked.account.name,"Sam")
 assert.equal(checked.account.email,email(a))
 assert.deepEqual(checked.wardrobe.member,prefs)
 assert.equal((await write(phone,tag,update,undefined,revision)).status,412)
 assert.deepEqual((await read(other)).wardrobe.member,{name:"",section:"Last used"})
 assert.equal((await write(phone,tag,{op:"member",member:{name:"",section:"Men"}})).status,200)
 assert.deepEqual((await read(first)).wardrobe.member,{name:"",section:"Men"})
 assert.equal((await read(first)).account.name,null)
 const personal=async(jar,body,accountTag=tag)=>{
   globalThis.testJar=jar
   return auth.POST(new Request(site+"/api/auth",{method:"POST",headers:{...postHeaders,"x-drape-account":accountTag},body:JSON.stringify(body)}))
 }
 const code={mode:"passwordCode"}
 const change={mode:"passwordUpdate",token:"404040",password:"new-test-password"}
 assert.equal((await personal(fresh(),code)).status,403)
 assert.equal((await personal(other,code)).status,409)
 assert.equal((await personal(first,{...code,email:email(b)})).status,400)
 assert.equal((await personal(first,code)).status,200)
 assert.equal(recoverySentTo,email(a))
 assert.equal((await personal(first,{...change,password:"short"})).status,400)
 assert.equal((await personal(first,{...change,token:"111111"})).status,401)
 assert.equal(passwordChangedFor,null)
 assert.equal((await personal(first,change)).status,200)
 assert.equal(passwordChangedFor,a)
 assert.equal((await read(first)).account.tag,tag)
 const revoke={mode:"logoutOthers"}
 assert.equal((await personal(other,revoke)).status,409)
 assert.equal((await personal(first,revoke)).status,200)
 assert.equal((await get(phone)).status,401)
 assert.equal((await get(first)).status,200)
 assert.equal((await get(other)).status,200)
 assert.equal((await login(phone,a)).status,200)
 console.log("Profile save, isolation, rejected edits, photo removal, password codes and other-device sign-out passed.")
 assert.equal((await login(phone,a,"logout")).status,200)
 assert.equal((await get(phone)).status,401)
 assert.equal((await get(first)).status,200)
 assert.equal((await write(first,tag,{op:"availability",section:"Men",ids:[shirt.id],paused:true})).status,200)
 assert.equal((await read(first)).wardrobe.pieces[0].unavailable,true)
 assert.equal((await write(first,tag,{op:"availability",section:"Men",ids:[shirt.id],paused:false})).status,200)
 const look={ids:[shirt.id,"khaki","white"],layout:{},title:"Casual",view:"Illustrated"}
 const entry={...look,id:crypto.randomUUID(),section:"Men",worn:false,day:"2027-01-02"}
 assert.equal((await write(first,tag,{op:"schedule",entry})).status,200)
 const changes=[{entry,remove:[shirt.id]}]
 for(const undo of [false,true]){
   assert.equal((await write(first,tag,{op:"calendarRemove",changes,undo})).status,200)
   assert.equal((await read(first)).wardrobe.calendar[0].ids.length,undo?3:2)
 }
 assert.equal((await write(first,tag,{op:"delete",id:shirt.id})).status,200)
 assert.equal(photos.size,0)
 console.log("Login, private access, tutorial, second device, photos, favorites, account isolation and device logout passed.")
}finally{rmSync(tmp,{recursive:true,force:true})}
