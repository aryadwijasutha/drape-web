import {identity,reply,sameSite,accountTag} from "../../../../lib/server"
import {readState,commit,type Entries} from "../../../../lib/records"
import {entries} from "./entries"
import {testKey,validState,type TestRecords} from "../../../admin/changelog/schema"

export const dynamic="force-dynamic"
const marker="admin/changelog"
const prefix="admin/beta/"
const valid=(v:unknown):v is string=>v===""||entries.some(e=>e.id===v)
const checks=new Set(entries.flatMap(e=>(e.review??[]).flatMap(r=>r.key&&r.status!=="Passed offline"?[testKey(e.id,r.key)]:[])))
const fail=(message:string,status:number)=>reply({message},status)
const stale=()=>fail("Review progress changed. Reload this page before saving.",409)
async function authorize(){
  const user=await identity()
  if(!user)return fail("Sign in to view the changelog.",401)
  if(!user.active||!user.admin)return fail("Owner access required.",403)
  const ready=await user.db.rpc("drape_admin_ready")
  if(ready.error)return fail("Cannot verify owner access right now.",503)
  if(ready.data!==true)return fail("Verify your authenticator in the admin dashboard.",428)
  return {...user,account:await accountTag(user.owner)}
}
function progress(rows:Entries,account:string){
  const beta:TestRecords={}
  for(const key of checks){
    const row=rows[prefix+key]
    if(!row)continue
    const value=JSON.parse(row.details)
    if(!validState(value.state)||typeof value.revision!=="string")throw Error()
    beta[key]={state:value.state,revision:value.revision}
  }
  const through=rows[marker]?JSON.parse(rows[marker].details).through:""
  if(!valid(through))throw Error()
  return {through,account,beta}
}
export async function GET(){
  try{
    const user=await authorize()
    if(user instanceof Response)return user
    try{
      const state=await readState(user.db,user.owner)
      return reply({entries,progress:progress(state.entries,user.account)})
    }catch{return reply({entries,progress:null})}
  }catch{return fail("Cannot verify owner access right now.",503)}
}
export async function POST(req:Request){
  if(!sameSite(req,"changelog")||!req.headers.get("content-type")?.startsWith("application/json"))return fail("Invalid request.",403)
  if(Number(req.headers.get("content-length"))>2048)return fail("Request too large.",413)
  try{
    const user=await authorize()
    if(user instanceof Response)return user
    if(req.headers.get("x-drape-account")!==user.account)return fail("Your account changed. Reload.",409)
    const data=await req.json().catch(()=>null)
    if(!data||typeof data.previous!=="string")return fail("Choose a checkpoint or check.",400)
    const state=await readState(user.db,user.owner)
    const prev=progress(state.entries,user.account)
    let key:string,result:object
    if(data.op==="beta"){
      if(!checks.has(data.key)||!validState(data.state))return fail("Choose a beta check and result.",400)
      if((prev.beta[data.key]?.revision??"")!==data.previous)return stale()
      key=prefix+data.key
      result={state:data.state,revision:crypto.randomUUID()}
    }else{
      if(data.op!==undefined||!valid(data.through)||!valid(data.previous)||data.previous===data.through)return fail("Choose a checkpoint in this list.",400)
      if(prev.through!==data.previous)return stale()
      key=marker
      result={through:data.through}
    }
    state.entries[key]={details:JSON.stringify(result),updated:Date.now()}
    if(Buffer.byteLength(JSON.stringify(state.entries))>3_000_000)return fail("Free up wardrobe space first.",413)
    if(await commit(user.db,user.owner,state)==="conflict")return stale()
    return reply(result)
  }catch{return fail("Couldn’t save review progress. Refresh and try again.",503)}
}
