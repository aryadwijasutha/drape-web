import {access,registration} from "./server"

// A verified session and drape_apply remain authoritative. Public mail settings
// only decide which instructions and links to show on the account pages.
async function emailMode(){
  const {url,key,ready}=access()
  if(!ready)return
  try{
    const res=await fetch(new URL("/auth/v1/settings",url),{
      headers:{apikey:key},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(2500)
    })
    if(!res.ok)return
    const data=await res.json()
    if(data.external?.email===false)return "unavailable"
    if(data.disable_signup===true)return "disabled"
    if(typeof data.mailer_autoconfirm==="boolean")return data.mailer_autoconfirm?"direct":"code"
  }catch{
    // The sign-in and registration handlers still work if discovery times out.
  }
}
export async function entrySettings(){
  const [policy,email]=await Promise.all([registration(),emailMode()])
  const accepting=policy==="review"||policy==="open"
  return {
    policy:email==="unavailable"?"offline" as const:accepting&&email==="disabled"?"closed" as const:policy,
    confirmation:email==="direct"||email==="code"?email:"unknown" as const
  }
}
export function loginOptions(query:{next?:string|string[];mode?:string|string[]}){
  // Never forward a user-supplied URL or treat the destination as a role.
  return {admin:query.next==="admin",recover:query.mode==="forgot"}
}
