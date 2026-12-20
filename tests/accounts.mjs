// Exercise the actual handlers with isolated cookies and a simulated Supabase
// transport. PostgreSQL policy behavior is tested separately in policies.mjs.
import assert from "node:assert/strict"
import {readFileSync,mkdtempSync,rmSync} from "node:fs"
import {resolve} from "node:path"
import {pathToFileURL} from "node:url"
import {build} from "esbuild"
const a=crypto.randomUUID(),b=crypto.randomUUID()
const site="https://drape.example"
Object.assign(process.env,{SUPABASE_URL:"https://mock-project.supabase.co",SUPABASE_PUBLISHABLE_KEY:"sb_publishable_fixture",DRAPE_ALLOW_SIGNUP:"false",DRAPE_OWNER_ID:a})
const tmp=mkdtempSync(resolve("tests/test-"))
const photos=new Map(),states=new Map(),access=new Map()
const email=id=>id+"@example.test"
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
 if(path==="/auth/v1/token"){
   const body=await request.json()
   const user=records.find(r=>r.email===body.email)
   if(!user||body.password!=="test-password")return Response.json({message:"invalid"},{status:400})
   const token=crypto.randomUUID()
   access.set(token,user)
   return Response.json({access_token:token,refresh_token:crypto.randomUUID(),token_type:"bearer",expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user})
 }
 const token=request.headers.get("authorization")?.slice(7)
 const user=access.get(token)
 if(!user)return Response.json({message:"unauthorized"},{status:401})
 if(path==="/auth/v1/user")return Response.json(user)
 if(path==="/auth/v1/logout"){access.delete(token);return new Response(null,{status:204})}
 if(path==="/rest/v1/drape_wardrobes"){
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
 await build({entryPoints:{auth:"app/api/auth/route.ts",wardrobe:"app/api/wardrobe/route.ts"},bundle:true,outdir:tmp,platform:"node",
   packages:"external",format:"esm",outExtension:{".js":".mjs"},plugins:[{name:"fixture",setup(plugin){
    plugin.onResolve({filter:/^next\/headers$/},()=>({path:"cookies",namespace:"fixtures"}))
    plugin.onLoad({filter:/.*/,namespace:"fixtures"},()=>({contents:"export const cookies=async()=>globalThis.testJar"}))
   }}]})
 const auth=await import(pathToFileURL(tmp+"/auth.mjs"))
 const api=await import(pathToFileURL(tmp+"/wardrobe.mjs"))
 const postHeaders={"x-drape":"auth",origin:site,host:new URL(site).host,"content-type":"application/json"}
 const login=async(jar,id,mode="login",headers=postHeaders)=>{
   globalThis.testJar=jar
   return auth.POST(new Request(site+"/api/auth",{method:"POST",headers,body:JSON.stringify({mode,email:email(id),password:"test-password"})}))
 }
 const get=async(jar,img="")=>{
   globalThis.testJar=jar
   const res=await api.GET(new Request(site+"/api/wardrobe"+(img?"?image="+img:"")))
   assert.match(res.headers.get("cache-control"),/no-store/)
   return res
 }
 const read=async jar=>{const res=await get(jar);assert.equal(res.status,200);return res.json()}
 async function write(jar,tag,action,photo){
   globalThis.testJar=jar
   const form=new FormData();form.set("data",JSON.stringify(action))
   if(photo)form.set("photo",new Blob([photo],{type:"image/webp"}),"shirt.webp")
   return api.POST(new Request(site+"/api/wardrobe",{method:"POST",headers:{origin:site,host:new URL(site).host,"x-drape":"wardrobe","x-drape-account":tag},body:form}))
 }
 assert.equal((await get(first)).status,401)
 assert.equal((await login(first,a,"signup")).status,403)
 assert.equal((await login(other,b)).status,401)
 assert.equal((await login(first,a,"login",{...postHeaders,origin:"https://outside.example"})).status,403)
 assert.equal((await login(first,a)).status,200)
 const initial=await read(first)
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
 process.env.DRAPE_ALLOW_SIGNUP="true"
 assert.equal((await login(other,b)).status,200)
 const outsider=await read(other)
 assert.deepEqual(outsider.wardrobe.pieces,[])
 assert.equal(outsider.wardrobe.guided,false)
 assert.equal((await get(other,image)).status,404)
 assert.equal((await write(other,tag,{op:"tutorial"})).status,409)
 assert.equal((await login(phone,a,"logout")).status,200)
 assert.equal((await get(phone)).status,401)
 assert.equal((await get(first)).status,200)
 assert.equal((await write(first,tag,{op:"delete",id:shirt.id})).status,200)
 assert.equal(photos.size,0)
 console.log("Login, private access, tutorial, second device, photos, favorites, account isolation and device logout passed.")
}finally{rmSync(tmp,{recursive:true,force:true})}
