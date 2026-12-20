import {createServerClient} from "@supabase/ssr"
import {cookies} from "next/headers"

export const headers={
  "Cache-Control":"private, no-cache, no-store, must-revalidate, max-age=0",
  Pragma:"no-cache",Expires:"0","Cross-Origin-Resource-Policy":"same-origin",
  "X-Content-Type-Options":"nosniff"
}
export const reply=(body:object,status=200)=>Response.json(body,{status,headers})
export function access(){
  const url=process.env.SUPABASE_URL?.trim()||""
  const key=process.env.SUPABASE_PUBLISHABLE_KEY?.trim()||""
  const owners=(process.env.DRAPE_OWNER_ID||"").split(",").map(s=>s.trim().toLowerCase()).filter(Boolean)
  const signup=process.env.DRAPE_ALLOW_SIGNUP==="true"
  const uuid=/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/
  const ready=/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url)
    &&/^sb_publishable_[\w-]+$/.test(key)&&!key.includes("REPLACE_ME")
    &&(signup||(owners.length>0&&owners.every(o=>uuid.test(o))))
  return {url,key,signup,owners,ready}
}
export function allowed(id:string){
  const config=access()
  return config.ready&&(config.signup||config.owners.includes(id))
}
export function signedOut(){
  const cfg=access()
  return reply({signIn:cfg.ready?(cfg.signup?"signup":"private"):"setup"},401)
}
export function sameSite(req:Request,action:string){
  const origin=req.headers.get("origin")
  if(!origin||req.headers.get("x-drape")!==action)return false
  if(req.headers.get("sec-fetch-site")&&req.headers.get("sec-fetch-site")!=="same-origin")return false
  try{return new URL(origin).host===req.headers.get("host")&&(!process.env.VERCEL||origin.startsWith("https://"))}
  catch{return false}
}
// All identity and storage requests run in route handlers that can refresh cookies.
// Every request has its own client. The project uses only the publishable key.
export async function client(){
  const cfg=access()
  if(!cfg.ready)throw Error("Missing Supabase configuration")
  const jar=await cookies()
  return createServerClient(cfg.url,cfg.key,{
    cookieOptions:{name:"drape-auth",path:"/",httpOnly:true,sameSite:"lax",secure:!!process.env.VERCEL||process.env.NODE_ENV==="production"},
    cookies:{
      getAll:()=>jar.getAll(),
      setAll:values=>{for(const {name,value,options} of values)jar.set(name,value,options)}
    }
  })
}
export async function identity(){
  if(!access().ready)return null
  const db=await client()
  const {data:{user},error}=await db.auth.getUser()
  if(error&&error.status&&error.status>=500)throw Error("Account service unavailable")
  if(!user||!allowed(user.id)||!user.email||!user.email_confirmed_at)return null
  return {db,owner:user.id,email:user.email}
}
