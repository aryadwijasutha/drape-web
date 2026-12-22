import {z} from "zod"
import {access,accountTag,client,identity,registration,reply,sameSite} from "../../../lib/server"

async function notifyOwner(email:string){
  const key=process.env.RESEND_API_KEY?.trim()
  const owner=process.env.DRAPE_OWNER_EMAIL?.trim()
  if(!key||!owner)return
  try{
    await fetch("https://api.resend.com/emails",{
      method:"POST",
      headers:{Authorization:`Bearer ${key}`,"Content-Type":"application/json"},
      body:JSON.stringify({
        from:"Drape <onboarding@resend.dev>",
        to:[owner],
        subject:"New Drape request",
        text:`${email} asked to join Drape. Sign in and review the request in the Admin panel.`
      }),
      signal:AbortSignal.timeout(8000)
    })
  }catch{}
}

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
  const slow=()=>reply({message:"Too many attempts. Please wait a minute before trying again."},429)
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
    if(a.mode==="forgot"){
      const {error}=await auth.resetPasswordForEmail(a.email)
      if(error?.status===429)return slow()
      if(error&&current)return reply({message:"Couldn’t send a recovery code. Try again later."},502)
      return reply({checkEmail:true})
    }
    if(a.mode==="signup"||a.mode==="resend"){
      const policy=await registration()
      if(policy!=="review"&&policy!=="open")return reply({message:"Registration is currently closed."},403)
      const result=a.mode==="signup"?await auth.signUp({email:a.email,password:a.password}):
        await auth.resend({type:"signup",email:a.email})
      if(result.error?.status===429)return slow()
      if(result.error&&result.error.code!=="user_already_exists"&&result.error.code!=="email_exists")
        return reply({message:"Couldn’t create your request. Check your details or try signing in."},400)
      if(a.mode==="signup"&&!result.error)await notifyOwner(a.email)
      return reply({ok:true})
    }
    const {data,error}=a.mode==="login"?await auth.signInWithPassword({email:a.email,password:a.password}):
      await auth.verifyOtp({email:a.email,token:a.token,type:a.mode==="reset"?"recovery":"email"})
    if(error?.status===429)return slow()
    if(error||!data.user?.email_confirmed_at||!data.session||(current&&current.owner!==data.user.id)){
      if(data.session)await auth.signOut({scope:"local"})
      return reply({message:a.mode==="login"?"Check your email and password, or finish email verification.":"Check the code or request a new one."},401)
    }
    if(a.mode==="reset"){
      const updated=await auth.updateUser({password:a.password})
      if(updated.error){
        await auth.signOut({scope:"local"})
        return reply({message:"Couldn’t update that password. Request a new code and try a different password."},400)
      }
    }
    if(current)return reply({ok:true})
    const applied=await db.rpc("drape_apply")
    if(applied.error)throw Error()
    return reply({ok:true})
  }catch{return reply({message:"Can’t reach the login service. Try again."},503)}
}
