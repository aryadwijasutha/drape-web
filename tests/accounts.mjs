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
const secondFactor=new Set(),tracked=[],throttle=[]
let blocked=false,signupError=null,cleanupUnavailable=false,refuseUpload=false
delete process.env.DRAPE_GUARD_KEY
delete process.env.RESEND_API_KEY
delete process.env.DRAPE_OWNER_EMAIL
delete process.env.DRAPE_NOTIFY_FROM
let immediate=false,mailError=false
const notices=[]
const tmp=mkdtempSync(resolve("tests/test-"))
const photos=new Map(),states=new Map(),access=new Map(),readColumns=[]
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
 if(url.host==="api.resend.com"){
   notices.push({url:request.url,body:await request.json(),key:request.headers.get("idempotency-key"),auth:request.headers.get("authorization")})
   return Response.json({},{status:mailError?503:200})
 }
 assert.equal(url.host,"mock-project.supabase.co")
 const path=url.pathname
 if(path==="/rest/v1/rpc/drape_registration")return Response.json(policy)
 if(path==="/rest/v1/rpc/drape_guard"){
   const body=await request.json()
   assert.equal(body.proof,process.env.DRAPE_GUARD_KEY)
   assert.ok(!body.bucket||/^[a-f0-9]{64}$/.test(body.bucket))
   throttle.push(body.operation)
   return Response.json(!blocked||body.operation==="throttled")
 }
 if(path==="/auth/v1/signup"&&signupError)
   return Response.json({code:signupError,error_code:signupError,msg:"sensitive value",message:"sensitive value"},{status:400})
 if(path==="/auth/v1/recover"){
   recoverySentTo=(await request.json()).email
   return Response.json({})
 }
 if(path==="/auth/v1/signup"&&immediate){
   const user=records[1],token=crypto.randomUUID()
   access.set(token,user)
   return Response.json({access_token:token,refresh_token:crypto.randomUUID(),token_type:"bearer",expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user})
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
 if(path==="/rest/v1/rpc/drape_admin_ready")return Response.json(secondFactor.has(token))
 if(path==="/rest/v1/rpc/drape_reserve_upload")return Response.json("ok")
 if(path==="/rest/v1/rpc/drape_usage"){
   assert.ok(secondFactor.has(token))
   return Response.json({weekly:2,monthly:3})
 }
 if(path==="/rest/v1/rpc/drape_activity"){
   tracked.push((await request.json()).kind)
   return Response.json(true)
 }
 if(path==="/auth/v1/factors"&&request.method==="POST"){
   const id=crypto.randomUUID()
   user.factors=[{id,created_at:new Date().toISOString(),factor_type:"totp",friendly_name:"Drape owner",status:"unverified"}]
   return Response.json({id,type:"totp",totp:{qr_code:"<svg xmlns='http://www.w3.org/2000/svg'/>",secret:"TESTONLY"}})
 }
 if(path.startsWith("/auth/v1/factors/")&&path.endsWith("/challenge"))return Response.json({id:crypto.randomUUID(),expires_at:Math.floor(Date.now()/1000)+300})
 if(path.startsWith("/auth/v1/factors/")&&path.endsWith("/verify")){
   if((await request.json()).code!=="123456")return Response.json({message:"invalid code"},{status:400})
   user.factors[0].status="verified"
   const fresh=crypto.randomUUID()
   access.set(fresh,user);secondFactor.add(fresh)
   return Response.json({access_token:fresh,refresh_token:crypto.randomUUID(),token_type:"bearer",expires_in:3600,user})
 }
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
   if(request.method==="GET"){
     const columns=url.searchParams.get("select")
     readColumns.push(columns)
     return Response.json(old?[columns==="revision"?{revision:old.revision}:old]:[])
   }
   const changes=await request.json()
   if(request.method==="PATCH")assert.equal(url.searchParams.get("revision"),"eq."+old.revision)
   else assert.equal(changes.owner,user.id)
   states.set(user.id,changes)
   const out={revision:changes.revision}
   return Response.json(request.headers.get("accept")?.includes("object")?out:[out])
 }
 if(path==="/storage/v1/object/list/drape-photos"){
   const data=await request.json()
   assert.equal(data.prefix.replace(/\/$/,""),user.id)
   assert.equal(data.limit,500)
   assert.deepEqual(data.sortBy,{column:"name",order:"asc"})
   const names=[...photos.keys()].filter(k=>k.startsWith(user.id+"/")).sort().slice(data.offset,data.offset+data.limit)
   return Response.json(names.map(k=>({name:k.split("/")[1],metadata:{size:photos.get(k).byteLength}})))
 }
 if(path.startsWith("/storage/v1/object/")){
   const key=path.split("/drape-photos/").at(-1)
   if(request.method==="DELETE"){
     if(cleanupUnavailable)return Response.json({error:"busy"},{status:503})
     for(const k of (await request.json()).prefixes){assert.ok(k.startsWith(user.id+"/"));photos.delete(k)}
     return Response.json([])
   }
   assert.ok(key.startsWith(user.id+"/"))
   if(request.method==="GET")return photos.has(key)?new Response(photos.get(key)):Response.json({error:"unknown"},{status:404})
   if(refuseUpload)return Response.json({error:"rejected"},{status:503})
   photos.set(key,await request.arrayBuffer())
   return Response.json({Key:key,Id:crypto.randomUUID()})
 }
 throw Error("Unexpected fixture request "+path)
}
try{
 await build({entryPoints:{changelog:"app/api/admin/changelog/route.ts",edit:"app/api/activity/route.ts",demo:"lib/demo-access.ts",admin:"app/api/admin/route.ts",photo:"app/api/import-photo/route.ts",auth:"app/api/auth/route.ts",wardrobe:"app/api/wardrobe/route.ts"},bundle:true,outdir:tmp,platform:"node",
   packages:"external",format:"esm",outExtension:{".js":".mjs"},plugins:[{name:"fixture",setup(plugin){
    plugin.onResolve({filter:/^next\/headers$/},()=>({path:"cookies",namespace:"fixtures"}))
    plugin.onLoad({filter:/.*/,namespace:"fixtures"},()=>({contents:"export const cookies=async()=>globalThis.testJar"}))
   }}]})
 const changelog=await import(pathToFileURL(tmp+"/changelog.mjs"))
 async function changesAPI(jar,payload,accountTag="",origin=site){
   globalThis.testJar=jar
   const result=payload?await changelog.POST(new Request(site+"/api/admin/changelog",{method:"POST",headers:{origin,host:new URL(site).host,"x-drape":"changelog","x-drape-account":accountTag,"content-type":"application/json"},body:JSON.stringify(payload)})):await changelog.GET()
   assert.match(result.headers.get("cache-control"),/no-store/)
   return result
 }
 assert.equal((await changesAPI(fresh())).status,401)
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
 const get=async(jar,img="",headers={})=>{
   globalThis.testJar=jar
   const res=await api.GET(new Request(site+"/api/wardrobe"+(img?"?image="+img:""),{headers}))
   assert.match(res.headers.get("cache-control"),/no-store/)
   return res
 }
 const read=async jar=>{const res=await get(jar);assert.equal(res.status,200);return res.json()}
 async function write(jar,tag,action,photo,revision=states.get(a)?.revision??0,back){
   globalThis.testJar=jar
   const form=new FormData();form.set("data",JSON.stringify(action))
   if(back)form.set("back",new Blob([back],{type:"image/webp"}),"back.webp")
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
 const checkFor=(jar,key,revision)=>get(jar,"",{"X-Drape-Account":key,"X-Drape-Revision":String(revision)})
 const never=await (await checkFor(first,tag,0)).json()
 assert.equal(never.unchanged,true)
 assert.equal(never.revision,0)
 assert.equal(never.wardrobe,undefined)
 assert.equal(readColumns.at(-1),"revision")
 assert.equal((await checkFor(fresh(),tag,0)).status,401)
 for(const invalid of ["","-1","1.0","not-a-revision"," 005 ","999999999999999999999"]){
   assert.deepEqual((await (await checkFor(first,tag,invalid)).json()).wardrobe,initial.wardrobe)
   assert.equal(readColumns.at(-1),"entries,revision")
 }
 assert.equal((await write(first,tag,{op:"tutorial"})).status,200)
 const shirt={id:crypto.randomUUID(),section:"Men",name:"Camp shirt",group:"Tops",kind:"Camp shirt",color:"Olive",fit:"Regular",pattern:"Solid"}
 const photo=readFileSync("public/pieces/olive.webp")
 const damaged=Buffer.from(photo.subarray(0,48))
 assert.equal((await write(first,tag,{op:"put",piece:shirt},damaged)).status,400)
 assert.equal(photos.size,0)
 const flatLay={version:1,axis:-3,width:2,printAngle:5,printScale:-8}
 assert.equal((await write(first,tag,{op:"put",piece:{...shirt,flatLay}})).status,400)
 assert.equal((await write(first,tag,{op:"put",piece:{...shirt,flatLay:{...flatLay,printAngle:35}}},photo)).status,400)
 assert.equal((await write(first,tag,{op:"put",piece:{...shirt,kind:"Dress shirt",flatLay}},photo)).status,400)
 assert.equal(photos.size,0)
 const shirtResponse=await write(first,tag,{op:"put",piece:{...shirt,flatLay}},photo)
 assert.equal(shirtResponse.status,200)
 const image=(await shirtResponse.json()).pieces[0].photo
 assert.ok(image)
 assert.equal((await login(phone,a)).status,200)
 const second=await read(phone)
 assert.equal(second.wardrobe.guided,true)
 assert.equal(second.account.tag,tag)
 assert.equal(second.wardrobe.pieces[0].id,shirt.id)
 assert.deepEqual(second.wardrobe.pieces[0].flatLay,flatLay)
 async function privateRead(jar,query,action,account=tag,revision=states.get(a).revision,siteType="same-origin"){
   globalThis.testJar=jar
   const headers={"X-Drape":action,"X-Drape-Account":account,"X-Drape-Revision":String(revision),"sec-fetch-site":siteType}
   const result=await api.GET(new Request(site+"/api/wardrobe?"+query,{headers}))
   assert.match(result.headers.get("cache-control"),/no-store/)
   return result
 }
 assert.equal((await privateRead(first,"space=1","space",tag,0)).status,409)
 assert.equal((await privateRead(first,"download=1","")).status,403)
 assert.equal((await privateRead(first,"download=1","download",tag,0,"cross-site")).status,403)
 assert.equal((await privateRead(first,"space=1","space","wrong")).status,409)
 assert.deepEqual(await (await privateRead(first,"space=1","space")).json(),{files:1,linked:1,missing:0,other:0,bytes:photo.length})
 const copy=await (await privateRead(phone,"download=1","download")).json()
 assert.equal(copy.revision,String(second.wardrobe.revision))
 assert.deepEqual(copy.wardrobe.pieces[0].flatLay,flatLay)
 assert(!("account" in copy.wardrobe||"pending" in copy.wardrobe||"settingsVersion" in copy.wardrobe))
 assert.deepEqual(Buffer.from(await (await get(phone,image)).arrayBuffer()),photo)
 assert.equal((await write(phone,tag,{op:"favorite",id:shirt.id,on:true})).status,200)
 assert.deepEqual((await read(first)).wardrobe.favorites,[shirt.id])
 // The stale editor might send a new revision header after a background check.
 const latestEdit=states.get(a).revision
 const beforePhotos=photos.size
 assert.equal((await write(first,tag,{op:"put",piece:shirt,reviewedAt:second.wardrobe.revision},photo)).status,412)
 assert.equal((await write(first,tag,{op:"put",piece:{...shirt,id:crypto.randomUUID()},reviewedAt:latestEdit})).status,412)
 assert.equal(photos.size,beforePhotos)
 assert.equal(states.get(a).revision,latestEdit)
 assert.equal((await write(first,tag,{op:"put",piece:shirt,reviewedAt:latestEdit})).status,200)
 assert.equal((await read(phone)).wardrobe.pieces[0].photo,image)
 assert.equal((await admin(first,list,"https://other.test")).status,403)
 assert.equal((await admin(first,{...approve,choice:"owner"})).status,400)
 assert.equal((await admin(first,list)).status,428)
 assert.equal((await admin(first,approve)).status,428)
 assert.equal((await admin(first,{op:"usage"})).status,428)
 assert.equal((await changesAPI(first)).status,428)
 const enrollment=await (await admin(first,{op:"enroll"})).json()
 assert.match(enrollment.qr,/^data:image/)
 const verify={op:"verify",factorId:enrollment.id,code:"123456"}
 assert.equal((await admin(first,{...verify,code:"654321"})).status,400)
 assert.equal((await admin(first,list)).status,428)
 assert.equal((await admin(first,verify)).status,200)
 assert.equal((await admin(phone,{op:"usage"})).status,428)
 assert.equal((await (await admin(first,{op:"usage"})).json()).weekly,2)
 assert.equal((await admin(first,{op:"mode",choice:"review",expected:1})).status,200)
 assert.equal(policy,"review")
 process.env.DRAPE_GUARD_KEY="c".repeat(64)
 for(const [key,expected,code] of [["email_address_not_authorized",/external delivery/,503],["signup_disabled",/unavailable/,503],["weak_password",/longer password/,400],["unknown",/verification/,503]]){
   signupError=key
   const res=await login(other,b,"signup")
   const body=await res.json()
   assert.equal(res.status,code,JSON.stringify(body))
   assert.match(body.message,expected)
   assert.ok(body.ref&&!JSON.stringify(body).includes("sensitive value"))
 }
 Object.assign(process.env,{RESEND_API_KEY:"mock-owner-key",DRAPE_OWNER_EMAIL:"review@example.test"})
 signupError="user_already_exists"
 assert.equal((await login(other,b,"signup")).status,200)
 signupError=null
 blocked=true
 assert.equal((await login(other,b,"resend")).status,429)
 assert.equal(throttle.at(-1),"throttled")
 blocked=false
 assert.equal(throttle.filter(t=>t==="failed").length,4)
 assert.equal((await (await admin(first,{op:"usage"})).json()).protection,"ready")
 console.log("Owner authenticator challenge, session separation, support messages and shared guard passed.")
 assert.deepEqual(await (await login(fresh(),b,"signup")).json(),{checkEmail:true})
 assert.equal((await login(other,b,"resend")).status,200)
 assert.equal(notices.length,0)
 immediate=true
 const applicant=fresh()
 assert.deepEqual(await (await login(applicant,b,"signup")).json(),{ok:true})
 assert.equal((await get(applicant)).status,403)
 assert.equal(notices.length,1)
 assert.equal(notices[0].url,"https://api.resend.com/emails")
 assert.equal(notices[0].auth,"Bearer mock-owner-key")
 assert.equal(notices[0].key,"drape-review-"+b)
 assert.deepEqual(notices[0].body.to,["review@example.test"])
 assert.ok(notices[0].body.text.includes(email(b))&&!notices[0].body.text.includes("test-password"))
 mailError=true
 assert.deepEqual(await (await login(fresh(),b,"signup")).json(),{ok:true})
 assert.equal(notices.length,2)
 mailError=false
 policy="open"
 assert.deepEqual(await (await login(fresh(),b,"signup")).json(),{ok:true})
 assert.equal(notices.length,2)
 policy="review"
 immediate=false
 assert.equal((await login(other,b,"verify",postHeaders,"202020")).status,401)
 assert.equal((await login(other,b,"verify")).status,200)
 assert.equal(notices.length,3)
 assert.equal(notices.at(-1).key,notices[0].key)
 delete process.env.RESEND_API_KEY
 delete process.env.DRAPE_OWNER_EMAIL
 console.log("Auto-confirmed and code-based requests, pending access, owner only delivery, disabled alerts and delivery failure passed.")
 assert.equal((await get(other,image)).status,403)
 assert.equal((await write(other,tag,{op:"tutorial"})).status,403)
 assert.equal((await importLink(other,"invalid")).status,403)
 assert.equal((await admin(other,list)).status,403)
 assert.equal((await changesAPI(other)).status,403)
 const release=await (await changesAPI(first)).json()
 const through=release.entries[0].id
 assert.equal(through,"118")
 assert.equal(release.entries.find(r=>r.id==="88").area,"Navigation")
 assert.equal(new Set(release.entries.map(r=>r.id)).size,release.entries.length)
 assert.equal(release.progress.account,tag)
 assert.equal(release.progress.through,"")
 const mark={through,previous:""}
 assert.equal((await changesAPI(first,mark,tag,"https://other.example")).status,403)
 assert.equal((await changesAPI(first,mark,"old")).status,409)
 assert.equal((await changesAPI(first,mark,tag)).status,200)
 assert.equal((await changesAPI(first,mark,tag)).status,409)
 assert.equal((await changesAPI(first,{op:"beta",key:"bogus",state:"Verified",previous:""},tag)).status,400)
 const test={op:"beta",key:"84/iphone",state:"Retest",previous:""}
 assert.equal((await changesAPI(first,test,tag)).status,200)
 assert.equal((await changesAPI(first,test,tag)).status,409)
 const progress=(await (await changesAPI(first)).json()).progress
 assert.equal(progress.through,through)
 assert.equal(progress.beta["84/iphone"].state,"Retest")
 assert.ok(!JSON.stringify((await read(first)).wardrobe).includes("84/iphone"))
 console.log("Changelog owner MFA, isolation, cross-site, progress, beta and stale revision checks passed.")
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
 assert.equal((await admin(other,{op:"usage"})).status,403)
 const edit=await import(pathToFileURL(tmp+"/edit.mjs"))
 globalThis.testJar=other
 const editRoom=key=>edit.POST(new Request(site+"/api/activity",{method:"POST",headers:{...postHeaders,"x-drape":"edit","x-drape-account":key}}))
 assert.equal((await editRoom(tag)).status,409)
 assert.equal((await editRoom(outsider.account.tag)).status,200)
 assert.equal(tracked.at(-1),"edit")
 assert.deepEqual(outsider.wardrobe.pieces,[])
 assert.equal(outsider.wardrobe.guided,false)
 assert.equal((await get(other,image)).status,404)
 assert.equal((await write(other,tag,{op:"tutorial"})).status,409)
 const icon="data:image/jpeg;base64,/9j/"+("A".repeat(160))
 const prefs={name:"Sam",section:"Women",photo:icon}
 const update={op:"member",member:prefs}
 const revision=(await read(first)).wardrobe.revision
 const checkedReads=readColumns.length
 const small=await (await checkFor(phone,tag,revision)).json()
 assert.deepEqual(readColumns.slice(checkedReads),["revision"])
 assert.equal(small.unchanged,true)
 assert.equal(small.revision,revision)
 assert.equal(small.account.admin,true)
 assert.equal(small.account.tag,tag)
 assert.equal(small.wardrobe,undefined)
 assert.ok(!JSON.stringify(small).includes(shirt.id))
 const wrong=await (await checkFor(other,tag,0)).json()
 assert.equal(wrong.account.tag,outsider.account.tag)
 assert.equal(wrong.account.admin,false)
 assert.deepEqual(wrong.wardrobe,outsider.wardrobe)
 assert.equal(readColumns.at(-1),"entries,revision")
 assert.equal((await write(fresh(),tag,update)).status,401)
 assert.equal((await write(other,tag,update)).status,409)
 for(const invalid of [{admin:true},{email:email(b)},{name:"a".repeat(51)},{photo:"https://example.test/p.jpg"},{photo:icon.repeat(500)},{section:"All"}]){
   assert.equal((await write(first,tag,{...update,member:{...prefs,...invalid}})).status,400)
 }
 assert.equal((await write(first,tag,{...update,member:{...prefs,name:" Sam "}})).status,200)
 const changed=await (await checkFor(phone,tag,revision)).json()
 assert.deepEqual(readColumns.slice(-2),["revision","entries,revision"])
 const checked=await read(phone)
 assert.deepEqual(changed,checked)
 assert.equal(changed.wardrobe.revision,revision+1)
 console.log("Resume checks passed for empty, unchanged, changed, signed-out and switched accounts.")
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
 // Recovering the owner password still requires the authenticator to access admin.
 const recovering=fresh()
 assert.equal((await login(recovering,a,"forgot")).status,200)
 assert.equal(recoverySentTo,email(a))
 assert.equal((await login(recovering,a,"reset",postHeaders,"123456")).status,401)
 assert.equal((await get(recovering)).status,401)
 assert.equal((await login(recovering,a,"reset")).status,200)
 assert.equal((await admin(recovering,list)).status,428)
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
 const before=(await read(first)).wardrobe
 const selection={filter:"Men",avatar:"Women"}
 const preferences={op:"settings",value:{...before.settings,laundry:false,displayName:"Sample"},prior:before.settingsVersion??null,collection:selection}
 assert.equal((await write(first,tag,preferences)).status,200)
 const savedPrefs=(await read(first)).wardrobe
 assert.equal(savedPrefs.member.name,"Sample")
 assert.deepEqual(savedPrefs.preference,selection)
 assert.equal((await write(first,tag,preferences)).status,412)
 assert.equal((await write(first,tag,{op:"laundry",inLaundry:true,ids:[shirt.id]})).status,412)
 const rear={op:"rear",id:shirt.id,back:{revision:crypto.randomUUID(),remove:false,settings:{mode:"photo",x:0,y:0,zoom:100}}}
 assert.equal((await write(first,tag,rear,undefined,undefined,damaged)).status,400)
 refuseUpload=true
 assert.equal((await write(first,tag,rear,undefined,undefined,photo)).status,503)
 refuseUpload=false
 assert.equal(photos.size,1)
 assert.equal((await write(first,tag,rear,undefined,undefined,photo)).status,200)
 const after=(await read(first)).wardrobe
 const backKey=after.pieces[0].rear.image
 assert.notEqual(after.pieces[0].photo,backKey)
 assert.deepEqual(after.preference,selection)
 assert.equal(photos.size,2)
 assert.equal((await get(other,backKey)).status,404)
 assert.equal((await write(first,tag,rear,undefined,undefined,photo)).status,200)
 assert.equal(photos.size,2)
 assert.equal((await write(first,tag,{op:"delete",id:shirt.id})).status,200)
 const trashed=(await read(first)).wardrobe
 assert.equal((await privateRead(other,"image="+backKey,"download")).status,409)
 assert.equal((await privateRead(other,"space=1","space")).status,409)
 assert.equal((await privateRead(other,"download=1","download")).status,409)
 const binCopy=await (await privateRead(first,"download=1","download")).json()
 assert.deepEqual(binCopy.wardrobe.trashIds,[shirt.id])
 assert.equal(binCopy.wardrobe.pieces[0].rear.image,backKey)
 assert(!JSON.stringify(binCopy).includes("84/iphone"))
 assert.deepEqual(await (await privateRead(first,"space=1","space")).json(),{files:2,linked:2,missing:0,other:0,bytes:photo.length*2})
 console.log("Flat lay, private downloads, Trash and member-scoped Supabase storage totals passed.")
 assert.equal(trashed.pieces.length,0)
 assert.equal(trashed.trash.length,1)
 assert.equal(trashed.calendar[0].ids.length,2)
 assert.equal(photos.size,2)
 assert.equal((await write(first,tag,{op:"restore",ids:[shirt.id],prior:trashed.trashVersion})).status,200)
 assert.equal((await read(first)).wardrobe.calendar[0].ids.length,3)
 const restored=(await read(first)).wardrobe
 assert.equal(restored.pieces[0].rear.image,backKey)
 assert.equal((await write(first,tag,{op:"trash",ids:[shirt.id],all:true,prior:restored.trashVersion})).status,200)
 const purge={op:"emptyTrash",ids:[shirt.id],prior:trashed.trashVersion,confirm:"DELETE"}
 assert.equal((await write(first,tag,purge)).status,412)
 purge.prior=(await read(first)).wardrobe.trashVersion
 cleanupUnavailable=true
 assert.equal((await write(first,tag,purge)).status,200)
 assert.ok((await read(first)).wardrobe.cleanupPending)
 assert.equal(photos.size,2)
 cleanupUnavailable=false
 assert.equal((await write(first,tag,{op:"retryPhotos"})).status,200)
 assert.equal((await read(first)).wardrobe.cleanupPending,false)
 assert.equal(photos.size,0)
 console.log("Independent avatar and clothing, two-sided upload, restore, purge, stale tabs and cleanup retry passed.")
 assert.equal((await changesAPI(other)).status,403)
 const own=outsider.account.tag
 const ownShirt={...shirt,id:crypto.randomUUID()}
 assert.equal((await write(other,own,{op:"put",piece:ownShirt},undefined,0)).status,200)
 assert.equal((await write(other,own,{op:"design",look:{...entry,ids:[ownShirt.id]}},undefined,1)).status,200)
 assert.equal((await write(other,own,{op:"schedule",entry:{...entry,ids:["khaki","white"]}},undefined,2)).status,200)
 assert.equal((await write(other,own,{op:"schedule",entry:{...entry,ids:[ownShirt.id],day:"2026-01-01",worn:true}},undefined,3)).status,200)
 assert.deepEqual(tracked.slice(-4),["add","owned_save","plan","owned_wear"])
 console.log("Login, private access, tutorial, second device, photos, favorites, account isolation and device logout passed.")
}finally{rmSync(tmp,{recursive:true,force:true})}
