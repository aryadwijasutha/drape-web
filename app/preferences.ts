import type {CollectionFilter,Piece,Section} from "./catalog"
import {defaults,type Profile} from "./closet"
import {calibrate} from "./portrait"
import type {Climate,Aesthetic} from "./personal"
import type {UsualSizes} from "./sizing"
import type {Measurements} from "./measure"

export const sources=["Sample wardrobe","My wardrobe","Mine + samples"] as const
export const starts=["Last used",sources[1],sources[2],sources[0]] as const
export type WardrobeSettings={
  displayName:string
  samplesHidden?:boolean
  laundry:boolean
  favorFresh:boolean
  weather:Climate
  start:typeof starts[number]
  use3D:boolean
  idleMotion:boolean
}
export const baseSettings:WardrobeSettings={
  displayName:"",laundry:false,favorFresh:true,weather:"Mild",start:"Last used",use3D:true,idleMotion:true
}
export type CollectionChoice={filter:CollectionFilter;avatar:Section}
export type FitSettings=UsualSizes&{measurements?:Measurements}
export type SettingsChange={
  op:"settings";prior:string|null;value:WardrobeSettings;collection?:CollectionChoice
  fits?:Partial<Record<Section,FitSettings>>;styles?:Partial<Record<Section,Aesthetic[]>>
}
export type UserOptions={
  settings?:WardrobeSettings;settingsVersion?:string;preference?:CollectionChoice;laundryIds?:string[]
}
export function fitOf(p:Profile):FitSettings{
  return {usualTop:p.usualTop,usualBottom:p.usualBottom,measurements:p.measurements}
}
export function applyFit(profile:Profile|undefined,section:Section,fit:FitSettings):Profile{
  const old=profile??defaults(section)
  const next=JSON.stringify(old.measurements)===JSON.stringify(fit.measurements)?old:calibrate(old,fit.measurements,section)
  return {...next,usualTop:fit.usualTop,usualBottom:fit.usualBottom}
}
export function initialSource(start:WardrobeSettings["start"],last:string|null,pieces:Piece[]){
  if(start!=="Last used")return start
  return pieces.length?sources.find(s=>s===last)??sources[1]:sources[0]
}
// This is a read-only projection. Never persist laundry status as a matching
// pause or include it in the garment's photo revision.
export function withLaundry(pieces:Piece[],info:UserOptions){
  if(!info.settings?.laundry||!info.laundryIds?.length)return pieces
  const ids=new Set(info.laundryIds)
  return pieces.map(p=>!p.sample&&ids.has(p.id)?{...p,inLaundry:true}:p)
}
export function nameFor(account:{name:string|null;email:string},display?:string){
  return display?.trim()||account.name?.trim()||account.email.split("@")[0]||"Drape"
}
export function initialsOf(name:string){
  return name.trim().split(/\s+/).slice(0,2).map(n=>Array.from(n)[0]).join("").toUpperCase()||"D"
}
