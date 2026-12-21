import {z} from "zod"
import {identity,reply,sameSite,signedOut} from "../../../lib/server"
const status=z.enum(["pending","approved","suspended","declined"])
const filter=z.object({
  tab:z.union([status,z.literal("all")]),term:z.string().trim().max(254),page_no:z.number().int().min(0).max(100000)
})
const version=z.number().int().positive().max(2147483647)
const request=z.discriminatedUnion("op",[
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
