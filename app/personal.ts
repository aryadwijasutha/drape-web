import {type Piece,type Section,sectionOf} from "./catalog"
import type {CustomLook} from "./closet"
import type {Measurements} from "./measure"
import {labelFit,type UsualSizes,chartFor,differences,dimensionsCm,sizeLabel} from "./sizing"

export const aesthetics=["Minimalist","Old money","Korean casual","Streetwear","Smart casual","Sporty"] as const
export type Aesthetic=typeof aesthetics[number]
export const themes:Record<Aesthetic,{detail:string;kinds:string[];colors:string[];fits:string[]}>={
  Minimalist:{detail:"Clean lines, quiet colors",kinds:["T-shirt","Knit top","Midi dress","Jeans","Chinos","Sneakers","Dress trousers"],colors:["White","Black","Cream","Gray","Charcoal","Beige"],fits:["Regular"]},
  "Old money":{detail:"Knit polos, loafers, tailored layers",kinds:["Loafers","Polo shirt","Oxford shirt","Blazer","Linen trousers","Wide-leg trousers","Cardigan","Watch","Ballet flats","Satin skirt","Blouse"],colors:["Navy","Cream","White","Beige","Brown"],fits:["Regular","Slim"]},
  "Korean casual":{detail:"Soft tones, relaxed silhouettes",kinds:["Overshirt","Cardigan","Sweater","Wide-leg trousers","Jeans","Midi skirt","Knit top","Sneakers","Blouse","Blazer"],colors:["Cream","Light blue","Beige","Gray","White","Pink"],fits:["Relaxed","Oversized"]},
  Streetwear:{detail:"Loose cuts, graphics, sneakers",kinds:["T-shirt","Hoodie","Cargo pants","Jeans","Trainers","Cap","Denim jacket","Crop top","Sneakers"],colors:["Black","Charcoal","Blue","Olive"],fits:["Oversized","Relaxed"]},
  "Smart casual":{detail:"Sharp shirts and easy tailoring",kinds:["Oxford shirt","Blouse","Batik shirt","Blazer","Chinos","Midi skirt","Polo shirt","Loafers","Ballet flats","Watch","Dress trousers"],colors:["Navy","Light blue","White","Beige","Brown"],fits:["Regular","Slim"]},
  Sporty:{detail:"Activewear and lightweight layers",kinds:["Athletic top","Athletic shorts","Running shoes","Trainers","Joggers","Leggings","Cap","Windbreaker"],colors:["Black","White","Navy","Gray"],fits:["Regular","Slim"]}
}
export const climates=["Mild","Hot","Rainy","Cold"] as const
export type Climate=typeof climates[number]
export type Rating={comfort:number;confidence:number;appearance:number}
export const passReasons=["Colors clash","Too formal","Too casual","Too many layers","Too many patterns","Just this combination"] as const
export type PassReason=typeof passReasons[number]
export type Vote={reason?:PassReason;outerShirt?:string;ids:string[];like:boolean;section:Section}
export type Wish={item:Piece;priority:"High"|"Medium"|"Low"}
export type Studio={votes:Vote[];wishes:Wish[]}
export type Preferences={completeWith?:Piece[];excluded?:Set<string>;bias?:(p:Piece)=>number;pair?:(pieces:Piece[])=>number;collect?:boolean;climate?:Climate;styles?:Aesthetic[];favorites?:string[]}
export function affinity(p:Piece,styles:Aesthetic[]){
  return Math.max(0,...styles.map(style=>{
    const t=themes[style]
    const main=p.group==="Tops"||p.group==="Bottoms"||p.group==="One-pieces"
    return (t.kinds.includes(p.kind)?3:0)+(t.colors.includes(p.color)?1:0)+(main&&t.fits.includes(p.fit)?1:0)+
      (style==="Minimalist"&&p.pattern==="Solid"?1:style==="Streetwear"&&p.pattern==="Printed"?1:0)
  }))
}
export type Entry=CustomLook&{tripId?:string;day:string;worn:boolean;rating?:Rating}
export type Personal={calendar:Entry[];tastes:Partial<Record<Section,Aesthetic[]>>;favorites:string[]}
export function dayKey(d=new Date()){
  return [String(d.getFullYear()),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")
}
export function validDay(day:string){return /^\d{4}-\d{2}-\d{2}$/.test(day)&&dayKey(new Date(day+"T12:00:00"))===day}
export const rupiah=(n:number)=>"Rp"+Math.round(n).toLocaleString("id-ID")
export const prettyDay=(day:string)=>new Date(day+"T12:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})
// A jacket can appear in several outfits on a trip day. Keep every calendar
// entry but use one local date per item for usage and cost.
export function confirmedDays(entries:Entry[],today=dayKey()){
  const days=new Map<string,Map<string,number>>()
  for(const e of entries){
    if(!e.worn||e.day>today||!validDay(e.day))continue
    for(const id of new Set(e.ids)){
      let byDay=days.get(id)
      if(!byDay){byDay=new Map();days.set(id,byDay)}
      byDay.set(e.day,(byDay.get(e.day)??0)+1)
    }
  }
  return days
}
export function usage(item:Piece,days:ReturnType<typeof confirmedDays>){
  const dates=days.get(item.id),count=dates?.size??0
  let last:string|undefined
  if(dates)for(const day of dates.keys())if(!last||last<day)last=day
  return {count,last,cost:count&&item.price!==undefined?item.price/count:undefined}
}
export function wearInfo(item:Piece,entries:Entry[],today=dayKey()){
  return usage(item,confirmedDays(entries,today))
}
export function fitReport(piece:Piece,body?:Measurements,usual?:UsualSizes){
  const notes:string[]=[]
  const comparisons=differences(piece.garment,body)
  const tight:string[]=[],close:string[]=[],loose:string[]=[]
  for(const {field,delta} of comparisons){
    const name=dimensionsCm[field].toLowerCase()
    const upper=field==="chestCm",shoulder=field==="shouldersCm"
    if(delta<0)tight.push(name)
    else if(delta<(upper?5:shoulder?0.5:2))close.push(name)
    else if(delta>=(upper?18:shoulder?5:12))loose.push(name)
    notes.push(dimensionsCm[field]+" "+(delta>0?"+":"")+delta+" cm")
  }
  if(comparisons.length){
    const title=tight.length?"May be tight at "+tight.join(", "):close.length?"Close fit at "+close.join(", "):loose.length?"Roomy at "+loose.join(", "):"Likely comfortable"
    return {title,detail:notes.join(" · "),source:"Garment minus avatar. Approximate for unstretched fabric.",caution:!!tight.length}
  }
  const guide=chartFor(piece.brand,sectionOf(piece),piece.group)
  const row=guide?.rows.find(r=>r.label===sizeLabel(piece.size))
  const compared=row?.ranges.filter(r=>body?.[r.field])??[]
  if(compared.length&&body){
    const small=compared.filter(r=>body[r.field]!>r.max)
    const large=compared.filter(r=>body[r.field]!<r.min)
    return {title:small.length?"Size may be too small":large.length?"Size may be roomy":"Within the brand’s range",
      detail:compared.map(r=>dimensionsCm[r.field]+" "+body[r.field]+" cm · guide "+r.text+" cm").join(" / "),
      source:"Based on the brand’s body chart. Individual cuts vary.",caution:!!small.length}
  }
  const relative=labelFit(piece,usual,body)
  if(relative)return {title:relative.description,detail:relative.detail,source:relative.assumed?"Using M as a visual reference. Add your usual size in Body & sizes.":"Estimated from the size reference. Brands and cuts vary.",caution:false}
  return undefined
}
