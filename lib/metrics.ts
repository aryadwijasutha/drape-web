import {createHmac} from "node:crypto"
import {createClient,type SupabaseClient} from "@supabase/supabase-js"
import {access} from "./server"

type Event="login"|"add"|"edit"|"plan"|"wear"|"save"|"owned_plan"|"owned_wear"|"owned_save"
export async function track(db:SupabaseClient,kind:Event){
  // Never retry or undo a successful wardrobe write when stats are unavailable.
  try{
    const {error}=await db.rpc("drape_activity",{kind}).abortSignal(AbortSignal.timeout(1600))
    if(!error)return
  }catch{}
  console.warn("drape.activity_unavailable")
}
type Operation="mail"|"code"|"login"|"probe"|"failed"|"throttled"
export async function guard(operation:Operation,email=""){
  const proof=process.env.DRAPE_GUARD_KEY?.trim()
  if(!proof)return "off"
  if(!/^[a-f0-9]{64}$/.test(proof))return "unavailable"
  const cfg=access()
  const bucket=email?createHmac("sha256",proof).update(email.trim().toLowerCase()).digest("hex"):""
  try{
    const db=createClient(cfg.url,cfg.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
    const {data,error}=await db.rpc("drape_guard",{proof,operation,bucket}).abortSignal(AbortSignal.timeout(2200))
    if(!error&&typeof data==="boolean")return data?"ready":"limit"
  }catch{}
  return "unavailable"
}
