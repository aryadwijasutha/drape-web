import type {Piece} from "./catalog"
import {rupiah} from "./personal"

type TextField="name"|"price"
export type EditPick=Partial<Record<TextField,{key:string;side:"mine"|"saved"}>>
const fieldLabels:Partial<Record<keyof Piece,string>>={
  section:"collection",kind:"type",group:"category",color:"color",fit:"fit",pattern:"pattern",
  brand:"brand",size:"size",garment:"measurements",fitNote:"fit note",typeExample:"training example",
  flatLay:"flat lay",fabricFamily:"fabric",photo:"front photo",imageKey:"cutout",rear:"back details"
}
const display=(v:string|number|undefined)=>typeof v==="number"?rupiah(v):v??"No price"
export function reviewEdit(original:Piece,latest:Piece|undefined,draft:Piece,picks:EditPick={}){
  if(!latest||latest.id!==original.id||draft.id!==original.id)return {status:"removed"} as const
  // Color, type, measurements, fit and photos can depend on one another.
  // Only combine independent text fields or an availability change.
  const changed=[...new Set([...Object.keys(original),...Object.keys(latest)])] as (keyof Piece)[]
  const conflicts=changed.filter(k=>!["name","price","unavailable","inLaundry"].includes(k)&&
    JSON.stringify(original[k])!==JSON.stringify(latest[k]))
  if(conflicts.length)return {status:"conflict",fields:[...new Set(conflicts.map(k=>fieldLabels[k]??"item details"))]} as const
  const piece={...draft,unavailable:latest.unavailable}
  const matching=!!original.unavailable!==!!latest.unavailable
  const fields=[]
  for(const field of ["name","price"] as const){
    const before=original[field],saved=latest[field],mine=draft[field]
    if(saved===before||saved===mine)continue
    const key=JSON.stringify([saved,mine])
    const side=before===mine?"saved":picks[field]?.key===key?picks[field]?.side:undefined
    if(side==="saved"){
      if(field==="name")piece.name=latest.name
      else piece.price=latest.price
    }
    fields.push({field,key,label:field==="name"?"Name":"Price",saved:display(saved),mine:display(mine),both:before!==mine,side})
  }
  return {status:fields.length||matching?"review":"same",matching,fields,piece,ready:fields.every(f=>!!f.side)} as const
}
