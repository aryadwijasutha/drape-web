import {identity} from "./server"

// This setting controls the sample UI only. Membership approval, personal
// data and all write APIs still use the existing Supabase policies.
export function openDemo(){
  const mode=process.env.DRAPE_DEMO_ACCESS?.trim()
  return mode==="public"||(!mode&&process.env.NODE_ENV==="development"&&!process.env.VERCEL)
}
export async function canTryDemo(){
  if(openDemo())return true
  try{return (await identity())?.admin===true}
  catch{return false}
}
