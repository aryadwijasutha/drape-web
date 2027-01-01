import {layShape} from "../../flat-shape"
import {photoIds} from "../../photo-space"
import {stillSize} from "../../still-size"
import {validPhoto} from "../../../lib/validate-photo"
import {track} from "../../../lib/metrics"
import {emptyMember} from "../../member"
import {accountTag,headers,locked,identity,sameSite,signedOut} from "../../../lib/server"
import {commit,readState,readRevision,photoPath,storage,type Entries} from "../../../lib/records"
import { type Piece, type Saved, groups, colors, fits, patterns, kinds, occasions, samples, women, sections, validOutfit, keyOf } from "../../catalog"
import {applyFit,baseSettings,starts,withLaundry,type WardrobeSettings} from "../../preferences"
import {defaultBack,supportsBack} from "../../back-panel"
import {usableExample} from "../../personal-types"
import { z } from "zod"
import {afterRemoval} from "../../calendar-actions"
import {passReasons,aesthetics,climates,validDay,type Personal,type Studio} from "../../personal"
import {events,luggage,validLook,type HistoryTrip} from "../../travel"
import {all,sectionOf} from "../../catalog"
import {limits,type Metric} from "../../measure"
import {fabricFamilies} from "../../cloth-response"
import {clothingSize,letters,dimensionsCm,measuresFor,type Dimension} from "../../sizing"
import {resolve, validSelection, type CustomLook, type Profile} from "../../closet"

export const dynamic = "force-dynamic"
const id=z.string().uuid()
const measureKey=z.enum(Object.keys(dimensionsCm) as [Dimension,...Dimension[]])
const item=z.object({
  flatLay:z.object({
    version:z.literal(1),axis:z.number().int().min(-15).max(15),width:z.number().int().min(-20).max(20),
    printAngle:z.number().int().min(-20).max(20).optional(),printScale:z.number().int().min(-20).max(20).optional()
  }).strict().optional(),
  typeExample:z.boolean().optional(),
  fabricFamily:z.enum(fabricFamilies).optional(),
  imageKey:z.string().regex(/^[0-9a-f]{257}$/).optional(),
  fitNote:z.enum(["Tight","Just right","Loose"]).optional(),
  price:z.number().int().nonnegative().max(999999999999).optional(),
  brand:z.string().trim().min(1).max(50).optional(),size:z.string().trim().min(1).max(24).optional(),
  garment:z.record(measureKey,z.number().finite().positive().max(400)).optional(),
  id,section:z.enum(sections).optional(),name:z.string().trim().min(1).max(70),group:z.enum(groups),kind:z.string(),
  color:z.enum(colors as [typeof colors[number],...typeof colors[number][]]),
  fit:z.enum(fits),pattern:z.enum(patterns),unavailable:z.boolean().optional(),
}).refine(p=>Object.hasOwn(kinds[p.group],p.kind)&&
  (!p.flatLay||!!layShape(p.kind))&&
  (!(p.flatLay?.printAngle||p.flatLay?.printScale)||layShape(p.kind)==="short")&&
  (!p.fabricFamily||clothingSize(p))&&
  (!p.typeExample||usableExample(p.imageKey))&&
  Object.keys(p.garment??{}).every(k=>measuresFor(p.group,p.kind).includes(k as Dimension)))
const saved=z.object({ids:z.array(z.string().regex(/^[a-z0-9-]{1,40}$/)).min(2).max(5),occasion:z.enum(occasions),title:z.string().max(90).optional()})
const within=(n:number)=>z.number().min(-n).max(n)
const option=(n:number)=>z.number().int().min(0).max(n)
const metric=(key:Metric)=>z.number().finite().min(limits[key][0]).max(limits[key][1])
const measurements=z.object({
  heightCm:metric("heightCm"),weightKg:metric("weightKg"),
  shouldersCm:metric("shouldersCm").optional(),chestCm:metric("chestCm").optional(),underbustCm:metric("underbustCm").optional(),
  waistCm:metric("waistCm").optional(),hipsCm:metric("hipsCm").optional(),
  footLengthCm:metric("footLengthCm").optional(),footWidthCm:metric("footWidthCm").optional()
})
const paired=(m:z.infer<typeof measurements>)=>m.underbustCm===undefined||m.chestCm!==undefined&&m.underbustCm<=m.chestCm
// No source photographs or arbitrary URLs. One small, cropped facial material
// and a fixed-size quantized mesh are optional on each private avatar.
const portrait=z.object({
  map:z.string().min(140).max(92000).regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/),
  vertices:z.string().length(1872).regex(/^[A-Za-z0-9+/]+$/),
  width:within(12),jaw:within(15),depth:within(18),softness:option(100),tone:z.string().regex(/^#[0-9a-f]{6}$/),skin:option(6)
}).strict()
const label=z.enum(letters as [string,...string[]]).optional()
const member=z.object({
  name:z.string().trim().max(50).regex(/^[^\x00-\x1f\x7f]*$/),
  photo:z.string().min(100).max(65000).regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/).optional(),
  section:z.enum(["Last used",...sections])
}).strict()
const profile=z.object({
  usualTop:label,usualBottom:label,
  portrait:portrait.optional(),photoBuild:z.object({shoulders:within(16),waist:within(22),hips:within(16)}).optional(),
  measurements:measurements.refine(paired).optional(),
  arms:within(6).optional(),thighs:within(8).optional(),torso:within(8).optional(),
  stomach:within(8).optional(),seat:within(8).optional(),shoulderSlope:within(8).optional(),
  bustDepth:within(8).optional(),bustLift:within(8).optional(),
  faceShape:option(3).optional(),eyes:option(5).optional(),
  skin:option(6),hair:option(11),style:option(23),beard:z.boolean(),facial:option(7).optional(),beardTone:option(11).optional(),
  shoulders:within(21),waist:within(25),hips:within(21),height:within(16)
})
const pos=z.object({x:within(500),y:within(800),w:z.number().min(10).max(450),h:z.number().min(10).max(450),r:within(180)})
const custom=z.object({
  suggested:z.boolean().optional(),
  styling:z.object({
    outerShirt:z.string().regex(/^[a-z0-9-]{1,40}$/).optional(),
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
const calendarItem=custom.extend({tripId:id.optional(),day:z.string().refine(validDay),worn:z.boolean(),rating:z.object({comfort:star,confidence:star,appearance:star}).optional()})
const vote=z.object({ids:custom.shape.ids.min(2),outerShirt:z.string().regex(/^[a-z0-9-]{1,40}$/).optional(),section:z.enum(sections),like:z.boolean(),reason:z.enum(passReasons).optional()}).refine(v=>!v.like||v.reason===undefined)
const tripLook=custom.omit({section:true,id:true})
const ids=z.array(z.string().regex(/^[a-z0-9-]{1,40}$/)).refine(v=>new Set(v).size===v.length)
const travelPlan=z.object({
  id,section:z.enum(sections),name:z.string().trim().min(1).max(30),
  day:z.string().refine(v=>validDay(v)&&v>="1900-01-01"&&v<="9999-12-17"),
  climate:z.enum(climates),freshTops:z.boolean(),extras:ids.refine(v=>v.length<=30),packed:ids,
  days:z.array(z.array(z.object({when:z.string().trim().max(24),goal:z.enum([all,...occasions]),look:tripLook})).min(1).max(4)).min(1).max(14)
})
const calendarChanges=z.array(z.object({
  entry:calendarItem,remove:ids.refine(v=>v.length>0&&v.length<=13)
})).min(1).max(124).refine(v=>new Set(v.map(c=>c.entry.id)).size===v.length)
const backChange=z.object({
  prior:id.optional(),revision:id,remove:z.boolean(),
  settings:z.object({mode:z.enum(["plain","fabric","photo"]),x:z.number().int().min(-35).max(35),
    y:z.number().int().min(-35).max(35),zoom:z.number().int().min(60).max(180)}).strict()
}).strict()
const choice=z.object({filter:z.enum(["Both","Women","Men"]),avatar:z.enum(sections)}).strict()
const fitSettings=z.object({usualTop:label,usualBottom:label,measurements:measurements.strict().refine(paired).optional()}).strict()
const styleList=z.array(z.enum(aesthetics)).max(3).refine(xs=>xs.length===new Set(xs).size)
const settings=z.object({
  displayName:z.string().trim().max(50).regex(/^[^\u0000-\u001f\u007f]*$/),
  laundry:z.boolean(),favorFresh:z.boolean(),weather:z.enum(climates),start:z.enum(starts),
  use3D:z.boolean(),idleMotion:z.boolean(),samplesHidden:z.boolean().optional()
}).strict()
const selection=z.array(id).min(1).refine(list=>new Set(list).size===list.length)
const trialNumber=z.number().finite().positive().max(400)
const trialEdit=z.union([
  z.object({field:z.literal("fabricFamily"),from:z.enum(fabricFamilies).nullable(),to:z.enum(fabricFamilies)}).strict(),
  z.object({field:measureKey,from:trialNumber.nullable(),to:trialNumber.refine(n=>Math.round(n*100)/100===n)}).strict()
])
const action=z.discriminatedUnion("op",[
  z.object({op:z.literal("member"),member}).strict(),
  z.object({op:z.literal("tutorial")}),
  z.object({op:z.literal("saveTrial"),id,kind:z.string().min(1).max(50),photo:id,
    changes:z.array(trialEdit).min(1).max(2).refine(list=>new Set(list.map(c=>c.field)).size===list.length)}).strict(),
  z.object({op:z.literal("settings"),prior:id.nullable(),value:settings,collection:choice.optional(),
    fits:z.object({Men:fitSettings.optional(),Women:fitSettings.optional()}).strict().optional(),
    styles:z.object({Men:styleList.optional(),Women:styleList.optional()}).strict().optional()}).strict(),
  z.object({op:z.literal("laundry"),ids:ids.refine(v=>v.length>0&&v.length<=100),inLaundry:z.boolean()}).strict(),
  z.object({op:z.literal("collection"),filter:z.enum(["Both","Women","Men"]),avatar:z.enum(sections)}).strict(),
  z.object({op:z.literal("saveTrip"),plan:travelPlan,schedule:z.boolean()}),
  z.object({op:z.literal("forgetTrip"),id}),
  z.object({op:z.literal("resetTaste"),section:z.enum(sections)}).strict(),
  z.object({op:z.literal("vote"),vote,undo:z.boolean().optional()}),
  z.object({op:z.literal("wish"),piece:item,priority:z.enum(["High","Medium","Low"])}),
  z.object({op:z.literal("forgetWish"),id}),
  z.object({op:z.literal("trip"),entries:z.array(calendarItem).min(1).max(14)}),
  z.object({op:z.literal("taste"),section:z.enum(sections),styles:z.array(z.enum(aesthetics)).max(3).refine(v=>new Set(v).size===v.length)}),
  z.object({op:z.literal("typeExample"),id,kind:z.string().max(50),photo:id,on:z.boolean()}),
  z.object({op:z.literal("favorite"),id:z.string().regex(/^[a-z0-9-]{1,40}$/),on:z.boolean()}),
  z.object({op:z.literal("calendarRemove"),changes:calendarChanges,undo:z.boolean()}),
  z.object({op:z.literal("availability"),section:z.enum(["Men","Women","Both"]),ids:ids.refine(v=>v.length>0&&v.length<=100),paused:z.boolean()}),
  z.object({op:z.literal("schedule"),entry:calendarItem}),
  z.object({op:z.literal("cancel"),id}),
  z.object({op:z.literal("design"),look:custom}),
  z.object({op:z.literal("discard"),id}),
  z.object({op:z.literal("avatar"),section:z.enum(sections),profile,prior:id.nullable().optional()}),
  z.object({op:z.literal("put"),piece:item,reviewedAt:z.number().int().nonnegative().optional(),back:backChange.optional()}),
  z.object({op:z.literal("rear"),id,back:backChange}).strict(),
  // Old clients may request one deletion. This always goes to Trash.
  z.object({op:z.literal("delete"),id}).strict(),
  z.object({op:z.literal("trash"),ids:selection,prior:id.nullable(),all:z.boolean()}).strict(),
  z.object({op:z.literal("restore"),ids:selection,prior:id}).strict(),
  z.object({op:z.literal("emptyTrash"),ids:selection,prior:id,confirm:z.literal("DELETE")}).strict(),
  z.object({op:z.literal("retryPhotos")}).strict(),
  z.object({op:z.literal("save"),look:saved}),
  z.object({op:z.literal("unsave"),look:saved}),
])
const error=(message:string,status=400)=>Response.json({message},{status,headers})
function records(entries:Entries){
  const rows=Object.entries(entries).map(([key,row])=>({key,...row}))
    .sort((a,b)=>b.updated-a.updated||a.key.localeCompare(b.key))
  let bin:{version:string;ids:string[]}|undefined
  const pending:{key:string;photos:string[]}[]=[]
  let memberProfile=emptyMember
  let guided=false,preference,settingsVersion:string|undefined
  let settings:WardrobeSettings=baseSettings
  const laundryIds:string[]=[]
  const personal:Personal&Studio={tastes:{},favorites:[],calendar:[],votes:[],wishes:[]}
  const pieces:Piece[]=[],saved:Saved[]=[],trips:HistoryTrip[]=[]
  const designs:CustomLook[]=[], profiles:Record<string,Profile>={}
  for(const row of rows){
    const value=JSON.parse(row.details)
    if(row.key==="bin")bin=value
    else if(row.key.startsWith("cleanup/"))pending.push({key:row.key,photos:value.photos})
    else if(row.key==="member")memberProfile=member.safeParse(value).data??emptyMember
    else if(row.key==="intro")guided=true
    else if(row.key==="collection")preference=value
    else if(row.key==="settings")settings={...baseSettings,...value}
    else if(row.key==="settingsVersion")settingsVersion=value.version
    else if(row.key.startsWith("wash/"))laundryIds.push(row.key.slice(5))
    else if(row.key.startsWith("trip/"))trips.push(value)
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
  // Legacy profiles keep their name and section until Settings is explicitly saved.
  if(memberProfile.name&&!settings.displayName)settings={...settings,displayName:memberProfile.name}
  return {member:memberProfile,bin,pending,guided,preference,settings,settingsVersion,laundryIds,pieces,saved,designs,profiles,trips,...personal}
}
// Project from the original entries each time. Restoring a piece never
// overwrites edits made to the rest of the outfit while it was in Trash.
type Records=Awaited<ReturnType<typeof records>>
function view({bin,pending,...data}:Records){
  const ids=new Set(bin?.ids)
  const keep=(key:string)=>!ids.has(key)
  const active=(look:{ids:string[]})=>look.ids.every(keep)
  const stock=[...data.pieces,...samples,...women]
  const byId=new Map(data.pieces.map(p=>[p.id,p]))
  const trash=(bin?.ids??[]).flatMap(key=>byId.get(key)??[])
  const result={...data,trash,trashVersion:bin?.version,cleanupPending:pending.length>0}
  if(!ids.size)return result
  return {...result,pieces:data.pieces.filter(p=>keep(p.id)),favorites:data.favorites.filter(keep),
    laundryIds:data.laundryIds.filter(keep),saved:data.saved.filter(active),
    designs:data.designs.filter(active),votes:data.votes.filter(active),
    calendar:data.calendar.flatMap(entry=>{
      if(active(entry))return [entry]
      return afterRemoval({entry,remove:entry.ids.filter(key=>ids.has(key))},stock)??[]
    })}
}
export async function GET(req:Request){
  try{
    const session=await identity()
    if(!session)return signedOut()
    if(!session.active)return locked(session.status)
    const {owner,email,db}=session
    const query=new URL(req.url).searchParams
    const image=query.get("image")
    const action=req.headers.get("x-drape")
    const tag=await accountTag(owner)
    if(query.has("download")&&action!=="download")return error("Use Download my wardrobe.",403)
    if(query.has("space")||action==="download"){
      if(req.headers.get("sec-fetch-site")==="cross-site")return error("Invalid request.",403)
      if(req.headers.get("x-drape-account")!==tag)return error("Account changed.",409)
      if(query.has("space")){
        if(action!=="space"||query.get("space")!=="1")return error("Invalid request.",403)
        const state=await readState(db,owner)
        if(req.headers.get("x-drape-revision")!==String(state.revision))return error("Refresh your wardrobe.",409)
        const refs=photoIds(records(state.entries))
        let files=0,bytes=0,linked=0,previous=""
        // List only the authenticated member's own folder, without fetching any photo.
        // Stop on a pagination error instead of reporting a partial total.
        const bucket=storage(db)
        for(let page=0;;page++){
          if(page>=21)throw Error()
          const {data,error:problem}=await bucket.list(owner,{limit:500,offset:files,sortBy:{column:"name",order:"asc"}})
          if(problem||!data||data.length>500)throw Error()
          for(const file of data){
            const size=file.metadata?.size
            if(!file.name||file.name<=previous||typeof size!=="number"||!Number.isSafeInteger(size)||size<0)throw Error()
            previous=file.name
            bytes+=size
            files++
            if(file.name.endsWith(".webp")&&refs.delete(file.name.slice(0,-5)))linked++
          }
          if(data.length<500)break
        }
        if(state.revision!==await readRevision(db,owner))return error("Refresh your wardrobe.",409)
        return Response.json({files,bytes,linked,missing:refs.size,other:files-linked},{headers})
      }
      if(query.has("download")){
        if(query.get("download")!=="1"||image)return error("Invalid download.",400)
        const state=await readState(db,owner)
        // Saved pieces include Trash. Exclude account, admin and sync metadata.
        const {bin,pending,settingsVersion,...wardrobe}=records(state.entries)
        return Response.json({revision:String(state.revision),wardrobe:{...wardrobe,trashIds:bin?.ids??[]}},{headers})
      }
    }
    if(image){
      if(!id.safeParse(image).success)return error("Unknown photo.",404)
      const {data:file,error:problem}=await storage(db).download(photoPath(owner,image))
      if(problem||!file)return error("Photo unavailable.",404)
      return new Response(file,{headers:{...headers,"Content-Type":"image/webp"}})
    }
    // Recheck membership and role on every request, even when clothes
    // stayed the same. Never use a client-supplied tag to select an owner.
    const identityFields={tag,email,admin:session.admin,canReadChangelog:session.admin}
    const known=req.headers.get("x-drape-revision")
    if(req.headers.get("x-drape-account")===tag&&known!==null&&/^(0|[1-9]\d*)$/.test(known)&&Number.isSafeInteger(Number(known))){
      const revision=await readRevision(db,owner)
      if(revision===Number(known))return Response.json({unchanged:true,revision,account:identityFields},{headers})
    }
    const state=await readState(db,owner)
    const wardrobe=view(records(state.entries))
    const account={...identityFields,name:wardrobe.member.name||null}
    return Response.json({account,wardrobe:{...wardrobe,revision:state.revision}},{headers})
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
  if(!session.active)return locked(session.status)
  const {db,owner}=session
  if(req.headers.get("x-drape-account")!==await accountTag(owner))return error("Your account changed. Reopen Drape before saving.",409)
  if(Number(req.headers.get("content-length"))>4_500_000)return error("Choose a smaller photo.",413)
  const form=await req.formData()
  let payload:unknown
  try{payload=JSON.parse(String(form.get("data")||"null"))}catch{return error("Invalid request.")}
  const data=action.safeParse(payload)
  if(!data.success)return error("Check the item details and try again.")
  const a=data.data
  if(form.has("back")&&(a.op!=="rear"&&a.op!=="put"||!a.back))return error("Choose a garment for the back photo.")
  if(form.has("photo")&&a.op!=="put"&&a.op!=="wish")return error("Only an item can have a front photo.")
  const state=await readState(db,owner)
  if(req.headers.get("x-drape-revision")!==String(state.revision))return error("Your wardrobe changed. Refresh and try again.",412)
  const {entries}=state
  // Mutate this request's private copy only. The revision check on commit
  // makes the entire change atomic across tabs, including dependent looks.
  const put=(key:string,obj:object)=>{entries[key]={details:JSON.stringify(obj),updated:Date.now()}}
  const remove=(key:string)=>{delete entries[key]}
  const raw=records(entries)
  const uploads:{key:string;bytes:ArrayBuffer}[]=[]
  const snapshot=(revision:number)=>({...view(records(entries)),revision})
  const current=view(raw)
  const {pieces,saved:stored,designs,calendar,wishes}=current
  const common=[...withLaundry(pieces,current),...samples,...women]
  const bump=()=>put("settingsVersion",{version:crypto.randomUUID()})
  if(a.op==="delete"||a.op==="trash"||a.op==="emptyTrash"||a.op==="restore"){
    const adding=a.op==="delete"||a.op==="trash"
    const purge=a.op==="emptyTrash"
    const targets=new Set(a.op==="delete"?[a.id]:a.ids)
    const previous=current.trashVersion??null
    const pool=adding?pieces:current.trash
    const affected=pool.filter(p=>targets.has(p.id))
    const all=purge||a.op==="trash"&&a.all
    const stale=()=>error("Your wardrobe changed. Refresh and review the items before trying again.",412)
    if(a.op!=="delete"&&a.prior!==previous||affected.length!==targets.size||all&&pool.length!==targets.size)return stale()
    const prior=raw.bin?.ids??[]
    const next={version:crypto.randomUUID(),ids:adding?[...targets,...prior]:prior.filter(key=>!targets.has(key))}
    put("bin",next)
    if(purge){
      const touches=(entry:{ids:string[]})=>entry.ids.some(key=>targets.has(key))
      const keys=affected.flatMap(p=>["p/"+p.id,"wash/"+p.id,"f/"+p.id])
      for(const v of raw.votes.filter(touches))keys.push("v/"+v.section+"/"+v.ids.slice().sort().join("~"))
      for(const d of raw.designs.filter(touches))keys.push("d/"+d.id)
      for(const s of raw.saved.filter(touches))keys.push("s/"+keyOf(s))
      const calendarById=new Map(calendar.map(e=>[e.id,e]))
      for(const entry of raw.calendar.filter(touches)){
        const remaining=calendarById.get(entry.id)
        if(remaining)put("c/"+entry.id,remaining)
        else keys.push("c/"+entry.id)
      }
      for(const key of keys)remove(key)
      const photos=affected.flatMap(p=>[p.photo,p.rear?.image]).filter((v):v is string=>!!v)
      if(photos.length){
        const key="cleanup/"+next.version
        put(key,{photos})
      }
    }
  }
  if(a.op==="member"){
    put("member",a.member)
    put("settings",{...current.settings,displayName:a.member.name})
    bump()
  }
  if(a.op==="settings"){
    if(a.prior!==(current.settingsVersion??null))return error("Your settings changed on another device. Refresh and review them before saving.",412)
    put("settings",a.value)
    if(current.member.name!==a.value.displayName)put("member",{...current.member,name:a.value.displayName})
    bump()
    if(a.collection)put("collection",a.collection)
    for(const section of sections){
      const fit=a.fits?.[section],styles=a.styles?.[section]
      if(fit)put("a/"+section,applyFit(current.profiles[section],section,fit))
      if(styles)put("t/"+section,{section,styles})
    }
  }
  if(a.op==="laundry"){
    if(!current.settings.laundry)return error("Laundry tracking is off. Turn it on in Settings first.",412)
    const owned=new Set(pieces.map(p=>p.id))
    if(a.ids.some(key=>!owned.has(key)))return error("Choose items from your own wardrobe. Refresh if an item was removed.",412)
    for(const key of a.ids)a.inLaundry?put("wash/"+key,{id:key}):remove("wash/"+key)
  }
  if(a.op==="collection"){put("collection",{filter:a.filter,avatar:a.avatar});bump()}
  if(a.op==="tutorial")put("intro",{completed:true})
  if(a.op==="resetTaste"){
    bump();remove("t/"+a.section)
    for(const key of Object.keys(entries))if(key.startsWith("v/"+a.section+"/"))remove(key)
  }
  if(a.op==="vote"){
    const key="v/"+a.vote.section+"/"+a.vote.ids.slice().sort().join("~")
    const outfit=resolve(a.vote.ids,common,{outerShirt:a.vote.outerShirt})
    const base=outfit.filter(p=>p.group!=="Accessories")
    const extras=outfit.filter(p=>p.group==="Accessories")
    const complete=extras.length?extras.every(p=>validOutfit([...base,p])):validOutfit(base)
    if(!a.undo&&(outfit.length!==a.vote.ids.length||!validSelection(outfit,a.vote.section)||!complete))return error("Check the outfit and try again.")
    if(a.undo)remove(key)
    else put(key,a.vote)
  }
  if(a.op==="forgetTrip")remove("trip/"+a.id)
  if(a.op==="saveTrip"){
    const plan=a.plan
    if(plan.days.flat().some(c=>!validLook(c.look,common,plan.section)))return error("Replace missing, paused or unavailable pieces before saving.")
    const bag=luggage(plan.days,plan.extras,common,plan.section)
    if(bag.missing.length||plan.packed.some(id=>!bag.pieces.some(p=>id===p.id)))return error("Check your packing list and try again.")
    put("trip/"+plan.id,plan)
    if(a.schedule){
      if(calendar.some(e=>e.tripId===plan.id))return error("This trip is already on the calendar. Reuse it for another date.")
      for(const entry of events(plan))put("c/"+entry.id,entry)
    }
  }
  if(a.op==="trip"){
    if(a.entries.some(e=>e.worn||e.rating||!validSelection(resolve(e.ids,common,e.styling),e.section)||resolve(e.ids,common,e.styling).length!==e.ids.length||calendar.some(c=>c.id===e.id)))return error("Check your travel outfits and try again.")
    for(const e of a.entries)put("c/"+e.id,e)
  }
  if(a.op==="saveTrial"){
    if(form.has("photo"))return error("Change photos in Edit item.")
    const p=pieces.find(item=>item.id===a.id)
    const stale=()=>error("This piece changed elsewhere. Reopen Sizes and check the current values.",412)
    if(!p||p.sample||p.kind!==a.kind||p.photo!==a.photo)return stale()
    const next={...p}
    for(const c of a.changes){
      if(c.field==="fabricFamily"){
        if(!clothingSize(p))return error("This piece has no fabric setting.")
        if((p.fabricFamily??null)!==c.from)return stale()
        next.fabricFamily=c.to
      }else{
        if(!measuresFor(p.group,p.kind).includes(c.field))return error("Check the measurement for this type.")
        if((p.garment?.[c.field]??null)!==c.from)return stale()
        next.garment={...next.garment,[c.field]:c.to}
      }
    }
    entries["p/"+p.id].details=JSON.stringify(next)
  }
  if(a.op==="typeExample"){
    const p=pieces.find(item=>item.id===a.id)
    const stale=()=>error("This piece changed. Reopen your examples and check its type and photo.",412)
    if(!p||p.photo!==a.photo||p.kind!==a.kind||p.sample)return stale()
    if(a.on&&!usableExample(p.imageKey))return error("Refine this cutout before using it as an example.")
    if(!!p.typeExample!==a.on){
      // Neither reorder the wardrobe nor overwrite a concurrent photo or type edit.
      const next={...p,typeExample:a.on||undefined}
      entries["p/"+p.id].details=JSON.stringify(next)
    }
  }
  if(a.op==="favorite"){
    if(!common.some(p=>p.id===a.id))return error("This piece is no longer available.")
    if(a.on)put("f/"+a.id,{id:a.id})
    else remove("f/"+a.id)
  }
  if(a.op==="taste"){put("t/"+a.section,{section:a.section,styles:a.styles});bump()}
  if(a.op==="availability"){
    const targets=pieces.filter(p=>a.ids.includes(p.id)&&(a.section==="Both"||sectionOf(p)===a.section))
    if(targets.length!==a.ids.length)return error("Some pieces changed. Refresh your wardrobe and try again.",412)
    for(const p of targets)put("p/"+p.id,{...p,unavailable:a.paused})
  }
  if(a.op==="calendarRemove"){
    const current=new Map(calendar.map(e=>[e.id,e]))
    const latest=new Date(Date.now()+14*3600000).toISOString().slice(0,10)
    // Validate the whole set before writing. An old tab must never overwrite a newer edit.
    for(const change of a.changes){
      const {entry,remove:removed}=change
      if(removed.some(key=>!entry.ids.includes(key)))
        return error("Check the selected pieces.")
      const remaining=afterRemoval(change,common)
      const before=a.undo?remaining:entry
      const next=a.undo?entry:remaining
      const stored=current.get(entry.id)
      if(!!stored!==!!before||(stored&&before&&JSON.stringify(calendarItem.parse(stored))!==JSON.stringify(calendarItem.parse(before))))
        return error("This calendar changed. Refresh and check the selected outfits.",412)
      if(next){
        const worn=resolve(next.ids,common,next.styling)
        if(worn.length!==next.ids.length||!validSelection(worn,next.section)||(next.worn&&next.day>latest))
          return error("Some items are unavailable. Check your calendar.")
      }
      if(next)put("c/"+entry.id,next)
      else remove("c/"+entry.id)
    }
  }
  if(a.op==="schedule"){
    const worn=resolve(a.entry.ids,common,a.entry.styling)
    if(worn.length!==a.entry.ids.length||!validSelection(worn,a.entry.section))
      return error("Choose compatible pieces.")
    const latest=new Date(Date.now()+14*3600000).toISOString().slice(0,10)
    if(a.entry.worn&&a.entry.day>latest)return error("A future outfit can only be planned.")
    put("c/"+a.entry.id,{...a.entry,rating:a.entry.worn?a.entry.rating:undefined})
  }
  if(a.op==="cancel")remove("c/"+a.id)
  function unlink(pieceId:string,replacement?:Piece){
    const next=replacement?common.map(p=>p.id===pieceId?replacement:p):undefined
    calendar.filter(e=>e.ids.includes(pieceId)&&(!next||!validSelection(resolve(e.ids,next,e.styling),e.section))).forEach(e=>{
      const ids=e.ids.filter(k=>k!==pieceId)
      return ids.length?put("c/"+e.id,{...e,suggested:undefined,ids}):remove("c/"+e.id)
    })
  }
  if(a.op==="avatar"){
    if(a.prior!==undefined&&a.prior!==(current.settingsVersion??null))return error("Your settings changed. Review the latest avatar before saving.",412)
    put("a/"+a.section,a.profile);bump()
  }
  if(a.op==="design"){
    const worn=resolve(a.look.ids,common,a.look.styling)
    if(worn.length!==a.look.ids.length||!validSelection(worn,a.look.section))
      return error("Check the items in your look and try again.")
    put("d/"+a.look.id,a.look)
  }
  if(a.op==="discard")remove("d/"+a.id)
  let obsolete:string|undefined,obsoleteRear:string|undefined
  if(a.op==="forgetWish"){
    obsolete=wishes.find(w=>w.item.id===a.id)?.item.photo
    remove("w/"+a.id)
  }
  if(a.op==="wish"||a.op==="put"||a.op==="rear"){
    const key=a.op==="rear"?a.id:a.piece.id
    if(current.trash.some(p=>p.id===key))return error("This piece is in Trash. Restore it before editing.",412)
    const old=pieces.find(p=>p.id===key)
    // A background refresh can advance the tab's revision between the
    // editor's last render and upload. Bind edits to what the user saw.
    if(a.op==="put"&&a.reviewedAt!==undefined&&(!old||a.reviewedAt!==state.revision))
      return error("This piece changed. Check the latest version before saving.",412)
    const wish=wishes.find(w=>w.item.id===key)
    if(a.op==="wish"&&old)return error("Already in your wardrobe.")
    if(a.op==="rear"&&!old)return error("This piece is no longer in your wardrobe.",404)
    const piece:Piece=a.op==="rear"?{...old!}:{...a.piece,photo:old?.photo??wish?.item.photo}
    const change=a.op==="wish"?undefined:a.back
    const front=form.get("photo"),back=form.get("back")
    if(piece.flatLay&&!front&&!piece.photo)return error("Add a garment cutout first.")
    if(piece.typeExample&&(a.op==="wish"||!front&&!piece.photo))return error("Only a saved wardrobe cutout can be an example.")
    if(a.op==="put"&&piece.typeExample&&!front&&old?.imageKey&&old.imageKey!==piece.imageKey)
      return error("The photo changed. Reopen this piece and check its cutout.",412)
    if(a.op==="rear"&&front)return error("Change the front photo in Edit item.")
    if(change){
      if(!supportsBack(piece.group))return error("Choose a top, layer or one-piece for this back.")
      if(change.revision===old?.rear?.revision)return Response.json(snapshot(state.revision),{headers})
      if(change.prior!==old?.rear?.revision)return error("The back changed elsewhere. Reopen the item to check the latest photo.",412)
      if(back&&change.remove)return error("Choose whether to replace or remove the back photo.")
      if(change.settings.mode==="photo"&&!back&&(change.remove||!old?.rear?.image))return error("Choose a back photo first.")
    }
    if(supportsBack(piece.group)&&a.op!=="wish"){
      piece.rear=change?{version:1,...change.settings,revision:change.revision,image:change.remove?undefined:old?.rear?.image}
        :old?.rear??{version:1,...defaultBack}
    }
    // Validate both sides before writing either object. Keep the previous pair
    // reachable until the complete item record is committed.
    for(const [side,file,limit] of [["front",front,4000000],["back",back,1500000]] as const){
      if(file===null)continue
      if(!(file instanceof File)||file.size>limit||file.type!=="image/webp")return error("Choose a smaller "+side+" image.")
      const bytes=await file.arrayBuffer()
      if(!stillSize(bytes))return error("The "+side+" cutout is incomplete or too large. Choose the original photo again to rebuild it.")
      if(!await validPhoto(new Uint8Array(bytes),file.type))return error("Choose a readable "+side+" WebP still image up to 20 megapixels and 8,192 pixels per side.")
      const image=crypto.randomUUID()
      if(side==="back"){
        if(!piece.rear)return error("This item has no back panel.")
        piece.rear.image=image
      }else{obsolete=piece.photo;piece.photo=image}
      uploads.push({key:photoPath(owner,image),bytes})
    }
    if(old?.rear?.image!==piece.rear?.image)obsoleteRear=old?.rear?.image
    if(a.op==="wish")put("w/"+piece.id,{item:piece,priority:a.priority})
    else{
      put("p/"+piece.id,piece)
      if(wish)remove("w/"+piece.id)
      if(old&&(old.kind!==piece.kind||old.group!==piece.group))unlink(piece.id,piece)
      if(old&&old.group!==piece.group){
        for(const s of stored)if(s.ids.includes(piece.id))remove("s/"+keyOf(s))
        for(const d of designs)if(d.ids.includes(piece.id))remove("d/"+d.id)
      }
    }
  }
  if(a.op==="save"){
    const source=[...pieces,...samples,...women]
    const items=a.look.ids.map(i=>source.find(p=>p.id===i))
    if(items.some(x=>!x)||!validOutfit(items as Piece[]))
      return error("An item is no longer available. Refresh your wardrobe.")
    put("s/"+keyOf(a.look),a.look)
  }
  if(a.op==="unsave")remove("s/"+keyOf(a.look))
  // Never delete photos before their references have been removed atomically.
  // Cleanup is idempotent. A failed request leaves an owner-only retry job.
  const replaced=[obsolete,obsoleteRear].filter((s):s is string=>!!s)
  if(replaced.length)put("cleanup/"+crypto.randomUUID(),{photos:replaced})
  if(Buffer.byteLength(JSON.stringify(entries))>3_000_000)
    return error("Your wardrobe data limit was reached. Remove an older plan or look first.",413)
  if(uploads.reduce((sum,u)=>sum+u.bytes.byteLength,0)>4_450_000)
    return error("Save the front photo first, then add the back separately.",413)
  for(let i=0;i<uploads.length;i++){
    const limit=await db.rpc("drape_reserve_upload")
    if(limit.error)return error("Photo storage is unavailable. Contact support.",503)
    if(limit.data==="quota")return error("Photo allowance reached. Empty Trash or contact support.",413)
    if(limit.data!=="ok")return error("Too many uploads. Wait a minute before trying again.",429)
  }
  const uploaded:string[]=[]
  const cleanup=async()=>{
    if(uploaded.length)await storage(db).remove(uploaded).catch(()=>{})
  }
  try{
    for(const upload of uploads){
      const result=await storage(db).upload(upload.key,upload.bytes,{contentType:"image/webp",upsert:false,cacheControl:"0"})
      if(result.error)throw Error()
      uploaded.push(upload.key)
    }
  }catch{
    await cleanup()
    return error("Photo upload failed. Check your connection before retrying.",503)
  }
  // An interrupted acknowledgement can follow a successful save. Never
  // delete new objects unless we know the wardrobe update was rejected.
  const saved=await commit(db,owner,state)
  if(saved==="conflict"){
    await cleanup()
    return error("Another device changed your wardrobe. Refresh and try again.",412)
  }
  state.revision++
  const pending=records(entries).pending
  if(pending.length){
    const cleared:string[]=[]
    try{
      for(const job of pending){
        if(!job.photos.every(k=>id.safeParse(k).success))break
        let ok=true
        for(let i=0;i<job.photos.length;i+=100){
          const result=await storage(db).remove(job.photos.slice(i,i+100).map(k=>photoPath(owner,k)))
          if(result.error){ok=false;break}
        }
        if(!ok)break
        cleared.push(job.key)
      }
      if(cleared.length){
        const next={...entries}
        for(const key of cleared)delete next[key]
        if(await commit(db,owner,{entries:next,revision:state.revision})==="ok"){
          state.revision++
          for(const key of cleared)remove(key)
        }
      }
    }catch{/* A later save or Retry will finish the jobs. */}
  }
  if(!session.admin){
    const owned=(ids:string[])=>ids.some(i=>pieces.some(p=>p.id===i))
    if(a.op==="put"&&!pieces.some(p=>p.id===a.piece.id))await track(db,"add")
    if(a.op==="design"||a.op==="save")await track(db,owned(a.look.ids)?"owned_save":"save")
    if(a.op==="schedule")await track(db,a.entry.worn?(owned(a.entry.ids)?"owned_wear":"wear"):(owned(a.entry.ids)?"owned_plan":"plan"))
    if(a.op==="trip")await track(db,a.entries.some(e=>owned(e.ids))?"owned_plan":"plan")
    if(a.op==="saveTrip"&&a.schedule)await track(db,a.plan.days.flat().some(e=>owned(e.look.ids))?"owned_plan":"plan")
  }
  return Response.json(snapshot(state.revision),{headers})
}
