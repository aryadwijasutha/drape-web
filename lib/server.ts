import {createClient} from "@supabase/supabase-js"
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
  const ready=/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url)
    &&/^sb_publishable_[\w-]+$/.test(key)&&!key.includes("REPLACE_ME")
  return {url,key,ready}
}
export type Registration="review"|"open"|"closed"|"setup"|"offline"
export async function registration():Promise<Registration>{
  const config=access()
  if(!config.ready)return "setup"
  try{
    const db=createClient(config.url,config.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
    const {data,error}=await db.rpc("drape_registration")
    if(!error&&(data==="review"||data==="closed"||data==="open"))return data
  }catch{}
  return "offline"
}
export function signedOut(){
  return reply({signIn:"login"},401)
}
export function locked(status:string){
  return reply({signIn:status,message:"Your account does not have wardrobe access."},403)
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
  if(!user||!user.email||!user.email_confirmed_at)return null
  const {data,error:problem}=await db.rpc("drape_access")
  if(problem||!["owner","approved","pending","suspended","declined","inactive"].includes(data))throw Error("Membership service unavailable")
  return {db,owner:user.id,email:user.email,admin:data==="owner",active:data==="owner"||data==="approved",status:String(data)}
}

// This public tag only detects an account change in an older tab. The owner for
// every record and image always comes from the server's authenticated request.
export async function accountTag(owner:string){
  const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("drape:"+owner))
  return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,"0")).join("")
}
