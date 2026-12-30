import {supportedTypes} from "./item-types"
import {checkSuggestedType,type Row} from "./import-queue"

// Snapshot the IDs of the rows the user can actually see. Never use the
// position of a photo in a filtered list to identify it.
export const eligibleForType=(r:Row)=>!!r.preview&&!r.skipped&&!r.saved&&!r.problem
export function typeCandidates(rows:Row[],visible:Set<string>){
  return rows.flatMap((r,i)=>eligibleForType(r)&&visible.has(r.item.id)
    ?[{id:r.item.id,number:i+1,photo:r.preview!.url,kind:r.item.kind,check:checkSuggestedType(r),example:!!r.item.typeExample}]:[])
}

export type TypeChange={
  key:symbol
  kind:string
  before:Map<string,{kind:string;chosen?:boolean;example?:boolean;accepted?:string}>
}
export function setBatchType(rows:Row[],visible:Set<string>,selected:Set<string>,kind:string){
  const change:TypeChange={key:Symbol(),kind,before:new Map()}
  if(!supportedTypes.includes(kind))return {rows,change}
  const next=rows.map(r=>{
    const id=r.item.id
    if(!visible.has(id)||!selected.has(id)||!eligibleForType(r)||r.item.kind===kind&&!checkSuggestedType(r))return r
    change.before.set(id,{kind:r.item.kind,chosen:r.chosen,example:r.item.typeExample,accepted:r.accepted})
    if(r.item.kind===kind)return {...r,chosen:true,typeBatch:change.key}
    // A label change must not quietly train a different category. A new
    // cutout warning must also be reviewed for the corrected type.
    return {...r,chosen:true,accepted:undefined,typeBatch:change.key,item:{...r.item,kind,typeExample:undefined}}
  })
  return {rows:next,change}
}

export function canUndoType(r:Row,change:TypeChange){
  return eligibleForType(r)&&r.typeBatch===change.key&&r.item.kind===change.kind&&change.before.has(r.item.id)
}
export function undoBatchType(rows:Row[],change:TypeChange){
  return rows.map(r=>{
    if(!canUndoType(r,change))return r
    const prev=change.before.get(r.item.id)!
    return {...r,chosen:prev.chosen,accepted:prev.accepted,typeBatch:undefined,item:{...r.item,kind:prev.kind,typeExample:prev.example}}
  })
}
