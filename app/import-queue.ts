import {layShape} from "./flat-shape"
import {groupOf,picture,type Section,type Piece} from "./catalog"
import {concerns,duplicate,similarPhoto} from "./photo-review"
import {parseCm,type SizeInput} from "./sizing"
import type {TypeHint} from "./identify"
import type {Photo} from "./photo"
export type Row={canFlatten?:boolean;skipped?:boolean;typeBatch?:symbol;rear?:import("./back-panel").BackEdit;hint?:TypeHint;chosen?:boolean;colorChosen?:boolean;file:File;item:Piece;preview?:Photo;problem?:string;saveError?:boolean;manual?:boolean;mask?:Uint8ClampedArray;accepted?:string;cm?:SizeInput;saved?:boolean}
export const checkSuggestedType=(r:Row)=>!!r.item.kind&&!r.manual&&!r.chosen&&r.hint?.kind===r.item.kind&&!!r.hint.review
export function skipUpload(rows:Row[],id:string,skipped:boolean){
  return rows.map(r=>r.item.id===id&&!r.saved&&!r.saveError&&!r.problem&&r.preview?
    {...r,skipped,accepted:undefined,typeBatch:undefined}:r)
}
export function reviewQueue(rows:Row[],owned:Piece[],target:Section){
  return rows.map((row,i)=>{
    const {item:p,preview}=row
    const group=groupOf(p.kind)
    const {garment,errors}=parseCm(row.cm??{},group,p.kind)
    const key=preview?.quality?.key
    const match=duplicate(key,owned,p.id)
    const earlier=rows.findIndex((r,j)=>j<i&&!r.skipped&&similarPhoto(key,r.preview?.quality?.key))
    const duplicateOf=match?.name||(earlier>=0?"item "+(earlier+1):"")
    const reference=match?{name:match.name,source:"In wardrobe",other:picture(match)}:earlier>=0?
      {name:rows[earlier].item.name||rows[earlier].item.kind,source:"Item "+(earlier+1),other:rows[earlier].preview?.url}:undefined
    const flags=row.manual?["Select the garment to remove any person or background."]:row.mask?[]:concerns(preview?.quality,p.kind,!!preview?.quality)
    const checkType=checkSuggestedType(row)
    if(checkType)flags.unshift("Check the suggested type ("+p.kind+").")
    if(duplicateOf)flags.unshift("Possible duplicate of "+duplicateOf+".")
    const token=[p.kind,match?.id??rows[earlier]?.item.id,match?.imageKey??rows[earlier]?.preview?.quality?.key,key,...flags.slice(duplicateOf?1:0)].join("|")
    const pending=checkType||!!flags.length&&row.accepted!==token
    const ready=!row.skipped&&!row.manual&&!row.saved&&!!p.kind&&!!preview&&!row.problem&&!pending&&!errors.length
    const item:Piece={...p,flatLay:layShape(p.kind)?p.flatLay:undefined,section:target,group,garment,imageKey:key,name:p.name.trim()||p.color+" "+p.kind.toLowerCase(),
      size:p.size?.trim()||undefined,brand:p.brand?.trim()||undefined}
    return {row,index:i,item,ready,flags,token,pending,errors,checkType,reference}
  })
}
// Only process previously confirmed rows. The stable item ID makes retries
// idempotent even when a response was lost after the server accepted it.
export async function saveQueue(queue:ReturnType<typeof reviewQueue>,save:(item:Piece,photo:Blob,rear?:import("./back-panel").BackEdit)=>Promise<boolean>,progress:(id:string,i:number,saved:boolean)=>void){
  let saved=0
  for(const {item,row,ready} of queue){
    if(!ready||row.skipped||row.saved||!row.preview)continue
    progress(item.id,saved,false)
    let ok=false
    try{ok=await save(item,row.preview.blob,row.rear)}catch{}
    if(!ok)return {saved,failed:item.id}
    progress(item.id,saved,true)
    saved++
  }
  return {saved}
}
