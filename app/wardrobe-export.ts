import type {Piece} from "./catalog"
class ExportProblem extends Error {name="ExportProblem"}
type Snapshot={revision:string;wardrobe:{pieces:Piece[];wishes:{item:Piece}[];trashIds:string[];profiles:Record<string,unknown>}}
type Request=(url:string,options:RequestInit)=>Promise<Response>
export function linkedPhotos(snapshot:Snapshot){
  const {pieces,wishes}=snapshot.wardrobe
  const ids=new Set<string>()
  for(const p of [...pieces,...wishes.map(w=>w.item)]){
    for(const id of [p.photo,p.rear?.image]){
      if(!id)continue
      if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id))throw new ExportProblem("An item has an invalid photo reference. Save your data without photos or contact the site owner.")
      ids.add(id)
    }
  }
  return [...ids]
}
export const changed="Your wardrobe changed during the export. Refresh and try again for an up-to-date copy."
const network="Couldn’t finish the export. Check your connection and try again."
export const sessionError="Your account changed or signed out. Reopen Drape and check your account."
// Only addresses from the signed-in wardrobe API are requested. Use sequential
// image reads so peak working memory does not depend on a parallel batch.
export async function exportWardrobe(tag:string,photos:boolean,signal:AbortSignal,progress:(text:string)=>void,request:Request=fetch){
  async function load(query:string,revision?:string){
    signal.throwIfAborted()
    const headers:Record<string,string>={"X-Drape-Account":tag,"X-Drape":"download"}
    if(revision)headers["X-Drape-Revision"]=revision
    const reply=await request("/api/wardrobe"+query,{headers,signal,cache:"no-store",credentials:"same-origin"})
    signal.throwIfAborted()
    if([401,403,409].includes(reply.status)||reply.redirected||reply.headers.get("Content-Type")?.includes("text/html"))throw new ExportProblem(sessionError)
    if(reply.status===404)throw new ExportProblem("A saved photo is missing. Try a data-only download or contact the site owner.")
    if(!reply.ok)throw new ExportProblem(network)
    return reply
  }
  progress("Preparing wardrobe records…")
  const snapshot=await (await load("?download=1")).json() as Snapshot
  signal.throwIfAborted()
  if(!snapshot?.revision||!Array.isArray(snapshot.wardrobe?.pieces))throw new ExportProblem(network)
  const ids=photos?linkedPhotos(snapshot):[]
  const exportedAt=new Date().toISOString()
  // Explicit fields exclude account identity, login details and sync markers.
  const manifest={format:"drape-wardrobe",version:1,exportedAt,includesPhotos:photos,photoCount:ids.length,wardrobe:snapshot.wardrobe}
  const index=new TextEncoder().encode(JSON.stringify(manifest,null,2))
  const filename="Drape-"+exportedAt.slice(0,10)
  if(!photos)return {name:filename+".json",blob:new Blob([index],{type:"application/json"})}
  const {Zip,ZipPassThrough}=await import("three/addons/libs/fflate.module.js")
  const parts:Blob[]=[]
  let complete=false,failed=false,total=index.byteLength
  const archive=new Zip((err,chunk,final)=>{
    if(err){failed=true;return}
    parts.push(new Blob([new Uint8Array(chunk)]))
    if(final)complete=true
  })
  function add(name:string,body:Uint8Array){
    const file=new ZipPassThrough(name)
    archive.add(file)
    file.push(body,true)
    if(failed)throw new ExportProblem(network)
  }
  try{
    add("wardrobe.json",index)
    add("README.txt",new TextEncoder().encode(
      "Drape wardrobe export\n\nKeep this private. wardrobe.json includes saved profiles, garment details, plans, outfits and items in Trash. Each photo or rear.image reference matches a WebP file in photos. Items in trashIds are in Trash. Sample wardrobe images, sign-in details and temporary fitting photos are excluded.\n\nThis is a portable copy. Drape does not automatically import it.\n"))
    for(const [i,id] of ids.entries()){
      progress("Adding photo "+(i+1)+" of "+ids.length+"…")
      const response=await load("?image="+id)
      if(response.headers.get("Content-Type")?.split(";")[0]!=="image/webp")throw new ExportProblem(network)
      const bytes=new Uint8Array(await response.arrayBuffer())
      signal.throwIfAborted()
      if(!bytes.length)throw new ExportProblem(network)
      total+=bytes.byteLength
      if(total>200*1024*1024)throw new ExportProblem("Photos exceed the 200 MB browser limit for this export. Download data only or contact the site owner for a larger copy.")
      add("photos/"+id+".webp",bytes)
    }
    const check=await (await load("",snapshot.revision)).json() as {unchanged?:boolean;account?:{tag:string};revision?:number|string}
    if(check.account?.tag!==tag)throw new ExportProblem(sessionError)
    if(!check.unchanged||String(check.revision)!==snapshot.revision)throw new ExportProblem(changed)
    signal.throwIfAborted()
    archive.end()
    if(failed||!complete)throw new ExportProblem(network)
    return {name:filename+".zip",blob:new Blob(parts,{type:"application/zip"})}
  }finally{if(!complete)archive.terminate()}
}
