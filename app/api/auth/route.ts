import {notifyOwner} from "../../../lib/notify-owner"
import {feedback,deliveryIssue} from "../../../lib/auth-feedback"
import {track,guard} from "../../../lib/metrics"
import {z} from "zod"
import {access,accountTag,client,identity,registration,reply,sameSite} from "../../../lib/server"

const email=z.string().trim().email().max(254)
const password=z.string().min(10).max(128)
const token=z.string().trim().regex(/^\d{6,10}$/)
const request=z.discriminatedUnion("mode",[
  z.object({mode:z.literal("login"),email,password:z.string().min(1).max(256)}),
  z.object({mode:z.literal("signup"),email,password}),
  z.object({mode:z.literal("verify"),email,token}),
  z.object({mode:z.literal("resend"),email}),
  z.object({mode:z.literal("forgot"),email}),
  z.object({mode:z.literal("reset"),email,token,password}),
  z.object({mode:z.literal("passwordCode")}).strict(),
  z.object({mode:z.literal("passwordUpdate"),token,password}).strict(),
  z.object({mode:z.literal("logoutOthers")}).strict(),
  z.object({mode:z.literal("logout")})
])
export async function POST(req:Request){
  if(!sameSite(req,"auth")||!req.headers.get("content-type")?.startsWith("application/json"))return reply({message:"Reopen Drape and try again."},403)
  if(Number(req.headers.get("content-length"))>4096)return reply({message:"Check your details."},413)
  const input=request.safeParse(await req.json().catch(()=>null))
  if(!input.success)return reply({message:"Check your email, password or code."},400)
  let a=input.data
  if(!access().ready)return reply({message:"Account services are not connected yet."},503)
  const fail=feedback(a.mode)
  const slow=(reason?:string)=>fail("Too many attempts. Wait before trying again or contact support.",429,reason)
  try{
    // Profile actions always use the verified account on this request.
    let current:Awaited<ReturnType<typeof identity>>=null
    if(a.mode==="passwordCode"||a.mode==="passwordUpdate"||a.mode==="logoutOthers"){
      current=await identity()
      if(!current?.active)return reply({message:"Sign in to an active account first."},403)
      if(req.headers.get("x-drape-account")!==await accountTag(current.owner))return reply({message:"Your account changed. Reopen Drape before continuing."},409)
      if(a.mode==="logoutOthers"){
        const {error}=await current.db.auth.signOut({scope:"others"})
        return error?reply({message:"Couldn’t sign out other devices. Try again."},502):reply({ok:true})
      }
      a=a.mode==="passwordCode"?{mode:"forgot",email:current.email}:
        {mode:"reset",email:current.email,token:a.token,password:a.password}
    }
    const db=current?.db??await client(),auth=db.auth
    if(a.mode==="logout"){
      const {error}=await auth.signOut({scope:"local"})
      return error?reply({message:"Couldn’t sign out. Try again."},502):reply({ok:true})
    }
    const limit=await guard(a.mode==="login"?"login":a.mode==="verify"||a.mode==="reset"?"code":"mail",a.email)
    if(limit==="limit")return slow("guard_limit")
    if(limit==="unavailable")return fail("Account protection is temporarily unavailable. Contact the site owner.",503,"guard_unavailable")
    if(a.mode==="forgot"){
      const {error}=await auth.resetPasswordForEmail(a.email)
      if(error?.status===429)return slow(error.code)
      if(error&&(current||(error.status??0)>=500||error.code==="email_address_not_authorized"))return deliveryIssue(a.mode,error)
      return reply({checkEmail:true})
    }
    if(a.mode==="signup"||a.mode==="resend"){
      const policy=await registration()
      if(policy!=="review"&&policy!=="open")return reply({message:"Registration is currently closed."},403)
      const result=a.mode==="signup"?await auth.signUp({email:a.email,password:a.password}):
        await auth.resend({type:"signup",email:a.email})
      if(result.error?.status===429)return slow(result.error.code)
      if(result.error&&result.error.code!=="user_already_exists"&&result.error.code!=="email_exists")
        return deliveryIssue(a.mode,result.error)
      // Supabase decides whether a code is required. Review-mode accounts
      // stay pending in either flow. Never grant access based on a form field.
      if(a.mode==="signup"&&!result.error&&"session" in result.data&&result.data.session){
        const user=result.data.user
        if(!user?.email_confirmed_at||!user.email||user.id!==result.data.session.user.id){
          await auth.signOut({scope:"local"})
          return fail("Couldn’t confirm your account. Try signing in.",503,"invalid_signup_session")
        }
        const applied=await db.rpc("drape_apply")
        if(applied.error)throw Error()
        if(policy==="review")await notifyOwner(db,user)
        return reply({ok:true})
      }
      return reply({checkEmail:true})
    }
    const {data,error}=a.mode==="login"?await auth.signInWithPassword({email:a.email,password:a.password}):
      await auth.verifyOtp({email:a.email,token:a.token,type:a.mode==="reset"?"recovery":"email"})
    if(error?.status===429)return slow(error.code)
    if(error||!data.user?.email_confirmed_at||!data.session||(current&&current.owner!==data.user.id)){
      if(data.session)await auth.signOut({scope:"local"})
      if(error?.status&&error.status>=500)return fail("Sign-in is temporarily unavailable. Try again later.",503,error.code)
      return fail(a.mode==="login"?"Check your email and Drape password. If you forgot it, choose “Forgot password?” to reset it.":"This code is invalid or expired. Use the latest code or request another.",401,error?.code)
    }
    if(a.mode==="reset"){
      const updated=await auth.updateUser({password:a.password})
      if(updated.error){
        await auth.signOut({scope:"local"})
        return fail("Couldn’t update that password. Request a new code and try a different password.",400,updated.error.code)
      }
    }
    if(current)return reply({ok:true})
    const applied=await db.rpc("drape_apply")
    if(applied.error)throw Error()
    if(a.mode==="verify")await notifyOwner(db,data.user)
    if(a.mode==="login")await track(db,"login")
    return reply({ok:true})
  }catch{return fail("Can’t reach the login service. Try again.",503,"service_unavailable")}
}
