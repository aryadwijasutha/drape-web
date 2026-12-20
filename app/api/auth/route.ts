import {z} from "zod"
import {access,allowed,client,reply,sameSite} from "../../../lib/server"

const email=z.string().trim().email().max(254)
const password=z.string().min(10).max(128)
const request=z.discriminatedUnion("mode",[
  z.object({mode:z.literal("login"),email,password:z.string().min(1).max(256)}),
  z.object({mode:z.literal("signup"),email,password}),
  z.object({mode:z.literal("forgot"),email}),
  z.object({mode:z.literal("reset"),email,token:z.string().trim().regex(/^\d{6,10}$/),password}),
  z.object({mode:z.literal("logout")})
])
export async function POST(req:Request){
  if(!sameSite(req,"auth")||!req.headers.get("content-type")?.startsWith("application/json"))return reply({message:"Reopen Drape and try again."},403)
  if(Number(req.headers.get("content-length"))>4096)return reply({message:"Check your details."},413)
  const input=request.safeParse(await req.json().catch(()=>null))
  if(!input.success)return reply({message:"Check your email, password or recovery code."},400)
  const a=input.data
  const cfg=access()
  if(!cfg.ready)return reply({message:"Finish the server setup before signing in."},503)
  if(a.mode==="signup"&&!cfg.signup)return reply({message:"Registration is closed."},403)
  try{
    const auth=(await client()).auth
    if(a.mode==="logout"){
      const {error}=await auth.signOut({scope:"local"})
      return error?reply({message:"Couldn’t sign out. Try again."},502):reply({ok:true})
    }
    if(a.mode==="forgot"){
      const {error}=await auth.resetPasswordForEmail(a.email)
      if(error?.status===429)return reply({message:"Please wait before requesting another code."},429)
      return reply({checkEmail:true})
    }
    if(a.mode==="reset"){
      const {data,error}=await auth.verifyOtp({email:a.email,token:a.token,type:"recovery"})
      if(error||!data.user||!allowed(data.user.id)){
        if(data.session)await auth.signOut({scope:"local"})
        return reply({message:"Check the code or request a new one."},400)
      }
      const updated=await auth.updateUser({password:a.password})
      if(updated.error){
        await auth.signOut({scope:"local"})
        return reply({message:"Couldn’t update that password. Request a new code and try a different password."},400)
      }
      return reply({ok:true})
    }
    const credentials={email:a.email,password:a.password}
    const {data,error}=a.mode==="login"?await auth.signInWithPassword(credentials):await auth.signUp(credentials)
    if(error?.status===429)return reply({message:"Too many attempts. Please wait and try again."},429)
    if(a.mode==="signup"){
      if(error)return reply({message:"Couldn’t create an account. Check your details or try signing in."},400)
      if(!data.session)return reply({checkEmail:true})
    }
    if(error||!data.user?.email_confirmed_at||!allowed(data.user.id)){
      if(data.session)await auth.signOut({scope:"local"})
      return reply({message:"Check your email and password or ask the owner for access."},401)
    }
    return reply({ok:true})
  }catch{return reply({message:"Can’t reach the login service. Try again."},503)}
}
