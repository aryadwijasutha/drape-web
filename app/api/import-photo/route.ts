import {validPhoto} from "../../../lib/validate-photo"
import {headers,locked,identity,sameSite,signedOut,reply} from "../../../lib/server"
import {getPhoto,LinkError} from "../../../lib/image-link"

export const runtime="nodejs"
export async function POST(req:Request){
  if(!sameSite(req,"import-photo"))return reply({message:"Reopen Drape and try again."},403)
  const size=Number(req.headers.get("content-length"))
  if(size>8192||!req.body||!req.headers.get("content-type")?.startsWith("text/plain"))return reply({message:"Enter a shorter image link."},400)
  try{
    const user=await identity()
    if(!user)return signedOut()
    if(!user.active)return locked(user.status)
    const quota=await user.db.rpc("drape_reserve_import")
    if(quota.error)return reply({message:"Image import is temporarily unavailable."},503)
    if(!quota.data)return reply({message:"Wait a minute before importing more photos."},429)
    const reader=req.body.getReader()
    const input=new Uint8Array(8192)
    let length=0
    for(;;){
      const next=await reader.read()
      if(next.done)break
      if(length+next.value.length>input.length){
        await reader.cancel()
        return reply({message:"Enter a shorter image link."},400)
      }
      input.set(next.value,length)
      length+=next.value.length
    }
    const address=new TextDecoder().decode(input.subarray(0,length)).trim()
    const {bytes,type}=await getPhoto(address,req.signal)
    if(!await validPhoto(bytes,type))return reply({message:"Choose a readable still image up to 20 megapixels and 8,192 pixels per side."},422)
    return new Response(new Uint8Array(bytes),{headers:{...headers,"Content-Type":type,"X-Content-Type-Options":"nosniff","Content-Disposition":"attachment"}})
  }catch(e){
    return reply({message:e instanceof LinkError?e.message:"Couldn’t load this photo. Check the address or try another image host."},422)
  }
}
