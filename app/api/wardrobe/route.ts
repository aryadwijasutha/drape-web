import {headers,identity,sameSite,signedOut} from "../../../lib/server"
import {commit,readState,photoPath,storage,type Entries} from "../../../lib/records"
import { type Piece, type Saved, groups, colors, fits, patterns, kinds, occasions, samples, women, sections, validOutfit, keyOf } from "../../catalog"
import { z } from "zod"
import {aesthetics,validDay,type Personal,type Studio} from "../../personal"
import {sectionOf} from "../../catalog"
import {limits,type Metric} from "../../measure"
import {dimensionsCm,measuresFor,type Dimension} from "../../sizing"
import {resolve, validSelection, type CustomLook, type Profile} from "../../closet"

export const dynamic = "force-dynamic"
const id=z.string().uuid()
const measureKey=z.enum(Object.keys(dimensionsCm) as [Dimension,...Dimension[]])
const item=z.object({
  fitNote:z.enum(["Tight","Just right","Loose"]).optional(),
  price:z.number().int().nonnegative().max(999999999999).optional(),
  brand:z.string().trim().min(1).max(50).optional(),size:z.string().trim().min(1).max(24).optional(),
  garment:z.record(measureKey,z.number().finite().positive().max(400)).optional(),
  id,section:z.enum(sections).optional(),name:z.string().trim().min(1).max(70),group:z.enum(groups),kind:z.string(),
  color:z.enum(colors as [typeof colors[number],...typeof colors[number][]]),
  fit:z.enum(fits),pattern:z.enum(patterns),unavailable:z.boolean().optional(),
}).refine(p=>Object.hasOwn(kinds[p.group],p.kind)&&
  Object.keys(p.garment??{}).every(k=>measuresFor(p.group,p.kind).includes(k as Dimension)))
const saved=z.object({ids:z.array(z.string().regex(/^[a-z0-9-]{1,40}$/)).min(2).max(5),occasion:z.enum(occasions),title:z.string().max(90).optional()})
const within=(n:number)=>z.number().min(-n).max(n)
const option=(n:number)=>z.number().int().min(0).max(n)
const metric=(key:Metric)=>z.number().finite().min(limits[key][0]).max(limits[key][1])
const measurements=z.object({
  heightCm:metric("heightCm"),weightKg:metric("weightKg"),
  shouldersCm:metric("shouldersCm").optional(),chestCm:metric("chestCm").optional(),
  waistCm:metric("waistCm").optional(),hipsCm:metric("hipsCm").optional()
})
const profile=z.object({
  measurements:measurements.optional(),
  arms:within(6).optional(),thighs:within(8).optional(),torso:within(8).optional(),
  skin:option(6),hair:option(5),style:option(9),beard:z.boolean(),
  shoulders:within(21),waist:within(25),hips:within(21),height:within(16)
})
const pos=z.object({x:within(500),y:within(800),w:z.number().min(10).max(450),h:z.number().min(10).max(450),r:within(180)})
const custom=z.object({
  styling:z.object({
    cuffs:z.enum(["normal","single","double"]).optional(),buttons:z.enum(["closed","one","two"]).optional(),
    watch:z.enum(["left","right"]).optional(),layerFit:z.enum(["standard","relaxed"]).optional(),
    tuck:z.enum(["out","front","in"]).optional(),
    closure:z.enum(["open","half","closed"]).optional(),
    sleeves:z.enum(["down","rolled"]).optional()
  }).optional(),
  id,section:z.enum(sections),title:z.string().trim().min(1).max(60),
  ids:z.array(z.string().regex(/^[a-z0-9-]{1,40}$/)).min(1).max(13),
  view:z.enum(["Illustrated","Item photos"]),
  layout:z.record(z.string().regex(/^[a-z0-9-]{1,60}$/),pos).refine(obj=>Object.keys(obj).length<=52)
})
const star=z.number().int().min(1).max(5)
const calendarItem=custom.extend({day:z.string().refine(validDay),worn:z.boolean(),rating:z.object({comfort:star,confidence:star,appearance:star}).optional()})
const vote=z.object({ids:saved.shape.ids,section:z.enum(sections),like:z.boolean()})
const action=z.discriminatedUnion("op",[
  z.object({op:z.literal("tutorial")}),
  z.object({op:z.literal("vote"),vote,undo:z.boolean().optional()}),
  z.object({op:z.literal("wish"),piece:item,priority:z.enum(["High","Medium","Low"])}),
  z.object({op:z.literal("forgetWish"),id}),
  z.object({op:z.literal("trip"),entries:z.array(calendarItem).min(1).max(14)}),
  z.object({op:z.literal("taste"),section:z.enum(sections),styles:z.array(z.enum(aesthetics)).max(3).refine(v=>new Set(v).size===v.length)}),
  z.object({op:z.literal("favorite"),id:z.string().regex(/^[a-z0-9-]{1,40}$/),on:z.boolean()}),
  z.object({op:z.literal("schedule"),entry:calendarItem}),
  z.object({op:z.literal("cancel"),id}),
  z.object({op:z.literal("design"),look:custom}),
  z.object({op:z.literal("discard"),id}),
  z.object({op:z.literal("avatar"),section:z.enum(sections),profile}),
  z.object({op:z.literal("put"),piece:item}),
  z.object({op:z.literal("delete"),id}),
  z.object({op:z.literal("save"),look:saved}),
  z.object({op:z.literal("unsave"),look:saved}),
])
// This public tag only detects an account change in an older tab. The owner for
// every record and image always comes from the server's authenticated request.
async function accountTag(owner:string){
  const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("drape:"+owner))
  return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,"0")).join("")
}
const error=(message:string,status=400)=>Response.json({message},{status,headers})
function records(entries:Entries){
  const rows=Object.entries(entries).map(([key,row])=>({key,...row}))
    .sort((a,b)=>b.updated-a.updated||a.key.localeCompare(b.key))
  let guided=false
  const personal:Personal&Studio={tastes:{},favorites:[],calendar:[],votes:[],wishes:[]}
  const pieces:Piece[]=[],saved:Saved[]=[]
  const designs:CustomLook[]=[], profiles:Record<string,Profile>={}
  for(const row of rows){
    const value=JSON.parse(row.details)
    if(row.key==="intro")guided=true
    else if(row.key.startsWith("v/"))personal.votes.push(value)
    else if(row.key.startsWith("w/"))personal.wishes.push(value)
    else if(row.key.startsWith("t/"))personal.tastes[value.section as typeof sections[number]]=value.styles
    else if(row.key.startsWith("f/"))personal.favorites.push(value.id)
    else if(row.key.startsWith("c/"))personal.calendar.push(value)
    else if(row.key.startsWith("a/"))profiles[row.key.slice(2)]=value
    else if(row.key.startsWith("d/"))designs.push(value)
    else if(row.key.startsWith("p/"))pieces.push(value)
    else if(row.key.startsWith("s/"))saved.push(value)
  }
  return {guided,pieces,saved,designs,profiles,...personal}
}
export async function GET(req:Request){
  try{
    const session=await identity()
    if(!session)return signedOut()
    const {owner,email,db}=session
    const image=new URL(req.url).searchParams.get("image")
    if(image){
      if(!id.safeParse(image).success)return error("Unknown photo.",404)
      const {data:file,error:problem}=await storage(db).download(photoPath(owner,image))
      if(problem||!file)return error("Photo unavailable.",404)
      return new Response(file,{headers:{...headers,"Content-Type":"image/webp"}})
    }
    const state=await readState(db,owner)
    const account={tag:await accountTag(owner),name:null,email}
    return Response.json({account,wardrobe:records(state.entries)},{headers})
  }catch{return error("Can’t load the wardrobe. Verify your Supabase setup and connection.",503)}
}
export async function POST(req:Request){
  try{return await save(req)}
  catch{return error("Couldn’t save. Check your connection and try again.",503)}
}
async function save(req:Request){
  if(!sameSite(req,"wardrobe"))return error("Invalid request.",403)
  const session=await identity()
  if(!session)return signedOut()
  const {db,owner}=session
  if(req.headers.get("x-drape-account")!==await accountTag(owner))return error("Your account changed. Reopen Drape before saving.",409)
  if(Number(req.headers.get("content-length"))>4_500_000)return error("Choose a smaller photo.",413)
  const form=await req.formData()
  let payload:unknown
  try{payload=JSON.parse(String(form.get("data")||"null"))}catch{return error("Invalid request.")}
  const data=action.safeParse(payload)
  if(!data.success)return error("Check the item details and try again.")
  const a=data.data
  const state=await readState(db,owner)
  const {entries}=state
  const put=(key:string,obj:object)=>{entries[key]={details:JSON.stringify(obj),updated:Date.now()}}
  const remove=(key:string)=>{delete entries[key]}
  const {pieces,saved:stored,designs,calendar,wishes,votes}=records(entries)
  const common=[...pieces,...samples,...women]
  if(a.op==="tutorial")put("intro",{completed:true})
  if(a.op==="vote"){
    const key="v/"+a.vote.section+"/"+a.vote.ids.slice().sort().join("~")
    const outfit=resolve(a.vote.ids,common)
    if(!a.undo&&(outfit.length!==a.vote.ids.length||!validSelection(outfit,a.vote.section)||!validOutfit(outfit)))return error("Check the outfit and try again.")
    if(a.undo)remove(key)
    else put(key,a.vote)
  }
  if(a.op==="trip"){
    if(a.entries.some(e=>e.worn||e.rating||!validSelection(resolve(e.ids,common),e.section)||resolve(e.ids,common).length!==e.ids.length||calendar.some(c=>c.id===e.id)))return error("Check your travel outfits and try again.")
    for(const e of a.entries)put("c/"+e.id,e)
  }
  if(a.op==="favorite"){
    if(!common.some(p=>p.id===a.id))return error("This piece is no longer available.")
    if(a.on)put("f/"+a.id,{id:a.id})
    else remove("f/"+a.id)
  }
  if(a.op==="taste")put("t/"+a.section,{section:a.section,styles:a.styles})
  if(a.op==="schedule"){
    const worn=resolve(a.entry.ids,common)
    if(worn.length!==a.entry.ids.length||!validSelection(worn,a.entry.section))
      return error("Choose compatible pieces from the same wardrobe.")
    const latest=new Date(Date.now()+14*3600000).toISOString().slice(0,10)
    if(a.entry.worn&&a.entry.day>latest)return error("A future outfit can only be planned.")
    put("c/"+a.entry.id,{...a.entry,rating:a.entry.worn?a.entry.rating:undefined})
  }
  if(a.op==="cancel")remove("c/"+a.id)
  function unlink(pieceId:string,replacement?:Piece){
    const next=replacement?common.map(p=>p.id===pieceId?replacement:p):undefined
    for(const e of calendar.filter(e=>e.ids.includes(pieceId)&&(!next||!validSelection(resolve(e.ids,next),e.section)))){
      const ids=e.ids.filter(k=>k!==pieceId)
      if(ids.length)put("c/"+e.id,{...e,ids})
      else remove("c/"+e.id)
    }
  }
  if(a.op==="avatar")put("a/"+a.section,a.profile)
  if(a.op==="design"){
    const worn=resolve(a.look.ids,[...pieces,...samples,...women])
    if(worn.length!==a.look.ids.length||!validSelection(worn,a.look.section))
      return error("Check the items in your look and try again.")
    put("d/"+a.look.id,a.look)
  }
  if(a.op==="discard")remove("d/"+a.id)
  let obsolete:string|undefined,uploaded:string|undefined
  if(a.op==="forgetWish"){
    obsolete=wishes.find(w=>w.item.id===a.id)?.item.photo
    remove("w/"+a.id)
  }
  if(a.op==="wish"||a.op==="put") {
    const old=pieces.find(p=>p.id===a.piece.id)
    const wish=wishes.find(w=>w.item.id===a.piece.id)
    if(a.op==="wish"&&old)return error("Already in your wardrobe.")
    const piece:Piece={...a.piece,photo:old?.photo??wish?.item.photo}
    const file=form.get("photo")
    if(file instanceof File){
      if(file.size>4000000||file.type!=="image/webp")return error("Choose a different image.")
      const bytes=await file.arrayBuffer()
      const tag=(at:number)=>new TextDecoder().decode(bytes.slice(at,at+4))
      if(tag(0)!=="RIFF"||tag(8)!=="WEBP")return error("Unsupported photo format.")
      obsolete=piece.photo
      piece.photo=crypto.randomUUID()
      uploaded=photoPath(owner,piece.photo)
      const result=await storage(db).upload(uploaded,bytes,{contentType:"image/webp",upsert:false,cacheControl:"0"})
      if(result.error)return error("Couldn’t upload the photo. Check the private storage bucket.",503)
    }
    if(a.op==="wish"){
      put("w/"+piece.id,{item:piece,priority:a.priority})
    }else{
      put("p/"+piece.id,piece)
      if(wish)remove("w/"+piece.id)
      if(old&&(sectionOf(old)!==sectionOf(piece)||old.kind!==piece.kind||old.group!==piece.group))unlink(piece.id,piece)
      if(old&&old.group!==piece.group){
        for(const s of stored)if(s.ids.includes(piece.id))remove("s/"+keyOf(s))
        for(const d of designs)if(d.ids.includes(piece.id))remove("d/"+d.id)
      }
    }
  }
  if(a.op==="delete"){
    obsolete=pieces.find(p=>p.id===a.id)?.photo
    remove("p/"+a.id)
    remove("f/"+a.id)
    unlink(a.id)
    for(const v of votes)if(v.ids.includes(a.id))remove("v/"+v.section+"/"+v.ids.slice().sort().join("~"))
    for(const d of designs)if(d.ids.includes(a.id))remove("d/"+d.id)
    for(const s of stored)if(s.ids.includes(a.id))remove("s/"+keyOf(s))
  }
  if(a.op==="save"){
    const source=[...pieces,...samples,...women]
    const items=a.look.ids.map(i=>source.find(p=>p.id===i))
    if(items.some(x=>!x)||!validOutfit(items as Piece[]))
      return error("An item is no longer available. Refresh your wardrobe.")
    put("s/"+keyOf(a.look),a.look)
  }
  if(a.op==="unsave")remove("s/"+keyOf(a.look))
  const saved=await commit(db,owner,state)
  if(saved==="conflict"){
    if(uploaded)await storage(db).remove([uploaded]).catch(()=>{})
    return error("Another device changed your wardrobe. Refresh and try again.",412)
  }
  if(obsolete)await storage(db).remove([photoPath(owner,obsolete)]).catch(()=>{})
  return Response.json(records(entries),{headers})
}
