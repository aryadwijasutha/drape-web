import type {SupabaseClient} from "@supabase/supabase-js"

// A delivery failure must never block signup or change membership.
// Use the provider's session identity and the server's fixed recipient.
export async function notifyOwner(db:SupabaseClient,user:{id:string;email?:string}){
  const key=process.env.RESEND_API_KEY?.trim()
  const recipient=process.env.DRAPE_OWNER_EMAIL?.trim()
  if(!key||!recipient||!user.email)return
  try{
    const {data,error}=await db.rpc("drape_access").abortSignal(AbortSignal.timeout(2200))
    if(error||data!=="pending")return
    const result=await fetch("https://api.resend.com/emails",{
      method:"POST",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(4500),
      headers:{"Authorization":"Bearer "+key,"Content-Type":"application/json","Idempotency-Key":"drape-review-"+user.id},
      body:JSON.stringify({
        from:process.env.DRAPE_NOTIFY_FROM?.trim()||"Drape <onboarding@resend.dev>",
        to:[recipient],subject:"New Drape request",
        text:user.email+" asked to join Drape. Sign in and review the request in the Admin panel."
      })
    })
    if(!result.ok)console.warn("drape.owner_notice_unavailable")
  }catch{console.warn("drape.owner_notice_unavailable")}
}
