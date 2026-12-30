import {accountTag,identity,locked,reply,sameSite,signedOut} from "../../../lib/server"

export async function POST(req:Request){
  if(!sameSite(req,"edit"))return reply({},403)
  try{
    const session=await identity()
    if(!session)return signedOut()
    if(!session.active)return locked(session.status)
    if(req.headers.get("x-drape-account")!==await accountTag(session.owner))return reply({},409)
    if(!session.admin){
      const result=await session.db.rpc("drape_activity",{kind:"edit"})
      if(result.error)return reply({},503)
    }
    return reply({ok:true})
  }catch{return reply({},503)}
}
