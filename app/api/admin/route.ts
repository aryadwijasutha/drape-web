import {guard} from "../../../lib/metrics"
import {feedback} from "../../../lib/auth-feedback"
import {z} from "zod"
import {identity,reply,sameSite,signedOut} from "../../../lib/server"
const status=z.enum(["pending","approved","suspended","declined"])
const filter=z.object({
  tab:z.union([status,z.literal("all")]),term:z.string().trim().max(254),page_no:z.number().int().min(0).max(100000)
})
const version=z.number().int().positive().max(2147483647)
const request=z.discriminatedUnion("op",[
  z.object({op:z.literal("usage")}).strict(),
  z.object({op:z.literal("enroll")}).strict(),
  z.object({op:z.literal("verify"),factorId:z.string().uuid(),code:z.string().regex(/^[0-9]{6}$/)}).strict(),
  filter.extend({op:z.literal("list")}).strict(),
  z.object({op:z.literal("mode"),choice:z.enum(["closed","review","open"]),expected:version}).strict(),
  z.object({op:z.literal("member"),choice:z.enum(["approved","declined","suspended"]),person:z.string().uuid(),expected:version}).strict()
])
export async function POST(req:Request){
  if(!sameSite(req,"admin")||!req.headers.get("content-type")?.startsWith("application/json"))return reply({message:"Invalid request."},403)
  if(Number(req.headers.get("content-length"))>4096)return reply({message:"Request too large."},413)
  try{
    const session=await identity()
    if(!session)return signedOut()
    if(!session.admin)return reply({message:"Only the Drape owner can manage access."},403)
    const parsed=request.safeParse(await req.json().catch(()=>null))
    if(!parsed.success)return reply({message:"Invalid action."},400)
    const a=parsed.data
    const ready=await session.db.rpc("drape_admin_ready")
    if(ready.error||typeof ready.data!=="boolean")return reply({message:"Admin checks unavailable. Verify the 4.3 Supabase setup and try again."},503)
    if(!ready.data){
      const mfa=session.db.auth.mfa
      const factors=await mfa.listFactors()
      if(factors.error)return reply({message:"Couldn’t check your authenticator. Sign in again."},503)
      const verified=factors.data.totp
      const pending=factors.data.all.filter(f=>f.factor_type==="totp"&&f.status==="unverified"&&f.friendly_name==="Drape owner")
      if(!verified.length&&factors.data.all.some(f=>f.status==="verified"))
        return reply({message:"This owner account needs a verified authenticator app. Check your factors in Supabase."},403)
      if(a.op==="enroll"&&!verified.length){
        for(const f of pending){
          const removed=await mfa.unenroll({factorId:f.id})
          if(removed.error)return reply({message:"Couldn’t restart setup. Sign in again."},409)
        }
        const result=await mfa.enroll({factorType:"totp",friendlyName:"Drape owner",issuer:"Drape"})
        if(result.error)return reply({message:"Couldn’t start setup. Check that authenticator apps are enabled in Supabase."},503)
        const {id,totp}=result.data
        const svg=totp.qr_code.slice(totp.qr_code.indexOf(",")+1)
        return reply({id,qr:"data:image/svg+xml;base64,"+Buffer.from(svg).toString("base64"),secret:totp.secret})
      }
      if(a.op==="verify"){
        if(!(verified.length?verified:pending).some(f=>f.id===a.factorId))return reply({message:"Authenticator changed. Reload this page."},409)
        const result=await mfa.challengeAndVerify({factorId:a.factorId,code:a.code})
        if(result.error)return feedback("adminMfa")("Check your authenticator code and try again.",result.error.status===429?429:400,"mfa_verification_failed")
        return reply({ok:true})
      }
      return reply({mfa:true,factors:verified.map((f,i)=>({id:f.id,name:f.friendly_name||"Authenticator "+(i+1)}))},428)
    }
    if(a.op==="verify"||a.op==="enroll")return reply({ok:true})
    if(a.op==="usage"){
      const [report,protection]=await Promise.all([session.db.rpc("drape_usage"),guard("probe")])
      if(report.error||!report.data)throw Error()
      return reply({...report.data,protection})
    }
    if(a.op==="list"){
      const {data,error}=await session.db.rpc("drape_panel",filter.parse(a))
      if(error||!data)throw Error()
      return reply(data)
    }
    const {data,error}=await session.db.rpc("drape_decide",{person:a.op==="member"?a.person:null,choice:a.choice,expected:a.expected})
    if(error)throw Error()
    if(data!==true)return reply({message:"This entry has changed. Review its latest status first."},409)
    return reply({ok:true})
  }catch{return reply({message:"Couldn’t reach account management. Refresh before trying again."},503)}
}
