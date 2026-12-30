import {accessoryFit} from "./accessory-size"
import {shoeFit} from "./shoe-size"
import {sectionOf, type Group, type Piece, type Section} from "./catalog"
import type {Measurements} from "./measure"

export const dimensionsCm={
  chestCm:"Chest / bust", shouldersCm:"Shoulder width", waistCm:"Waist", hipsCm:"Hips",
  sleeveCm:"Sleeve length", lengthCm:"Length", inseamCm:"Inseam", insoleCm:"Insole length",
  widthCm:"Width", circumferenceCm:"Circumference"
} as const
export type Dimension=keyof typeof dimensionsCm
export type Garment=Partial<Record<Dimension,number>>
export type SizeFields={brand?:string;size?:string;garment?:Garment}
export type SizeInput=Partial<Record<Dimension,string>>&{flatWidths?:true}
export type SizeKey=Pick<Piece,"kind"|"section"|"group"|"size"|"brand">

export function measuresFor(group:Group,kind:string):Dimension[]{
  switch(group){
    case "Shoes":return ["insoleCm","widthCm"]
    case "Accessories":return ["lengthCm","widthCm","circumferenceCm"]
    case "Bottoms":return kind.toLowerCase().includes("skirt")?["waistCm","hipsCm","lengthCm"]:["waistCm","hipsCm","inseamCm","lengthCm"]
    case "One-pieces":return ["chestCm","waistCm","hipsCm","lengthCm","shouldersCm","sleeveCm",...(["Jumpsuit","Romper"].includes(kind)?["inseamCm" as const]:[])]
    default:return ["chestCm","shouldersCm","lengthCm","sleeveCm","waistCm"]
  }
}
export const letters=["XXS","XS","S","M","L","XL","XXL","3XL","4XL","5XL"]
export function sizeLabel(label=""){
  const value=label.trim(),upper=value.toUpperCase()
  if(upper==="2XL")return "XXL"
  if(upper==="2XS")return "XXS"
  if(upper==="XXXL")return "3XL"
  return letters.includes(upper)?upper:value
}
export type UsualSizes={usualTop?:string;usualBottom?:string}
type Sized=SizeKey&Pick<Piece,"garment">
export function clothingSize(item:Pick<Piece,"group">){
  return item.group!=="Shoes"&&item.group!=="Accessories"
}
export function jeansSize(item:Sized){
  if(item.group!=="Bottoms"||!item.size)return
  // W/L labels denote inches. Leave unqualified numbers alone (EU, US, etc).
  const match=/^W\s*(\d{2})(?:\s*(?:L|[x×/])\s*(\d{2}))?$/i.exec(item.size.trim())
  if(!match||+match[1]<20||+match[1]>66||match[2]&&(+match[2]<20||+match[2]>44))return
  return {waist:+match[1]*2.54,inseam:match[2]?+match[2]*2.54:undefined}
}
export function sizeReference(item:Sized,usual?:UsualSizes,body?:Measurements){
  const lower=item.group==="Bottoms",field=lower?"waistCm":"chestCm"
  const given=sizeLabel(lower?usual?.usualBottom:usual?.usualTop)
  if(letters.includes(given))return {base:given,source:"your usual "+given,assumed:false}
  const n=body?.[field]
  if(n){
    const chart=chartFor(item.brand,sectionOf(item),item.group)
    const row=chart?.rows.find(r=>r.ranges.some(v=>v.field===field&&n>=v.min&&n<v.max))
    if(row)return {base:row.label,source:row.label+" from the brand’s body chart",assumed:false}
  }
  return {base:"M",source:"an M reference",assumed:true}
}
export function labelFit(item:Sized,usual?:UsualSizes,body?:Measurements){
  if(!item.kind||!clothingSize(item))return
  const lower=item.group==="Bottoms",field=lower?"waistCm":"chestCm"
  if(item.garment?.[field]&&body?.[field])return
  const size=sizeLabel(item.size)
  if(!letters.includes(size))return
  const ref=sizeReference(item,usual,body)
  const steps=letters.indexOf(size)-letters.indexOf(ref.base)
  const description=ref.assumed?(steps<0?"Closer cut":steps>0?"Roomier cut":"Reference size"):
    steps<0?"Closer than usual":steps>0?"Roomier than usual":"Your usual label"
  return {...ref,steps,description,detail:size+" compared with "+ref.source+" for "+(lower?"bottoms":"tops")}
}
export function fitBasis(item:Sized,usual?:UsualSizes,body?:Measurements){
  if(!item.kind||!item.size?.trim()&&!item.garment)return ""
  if(item.group==="Shoes")return shoeFit(item.garment,body).note
  if(item.group==="Accessories")return accessoryFit(item.kind,item.garment)?.note??"Size is recorded for reference."
  const lower=item.group==="Bottoms"
  const key=lower?"waistCm":"chestCm"
  const unit=lower?"waist":"chest"
  const garment=item.garment?.[key],person=body?.[key]
  if(garment&&person){
    const delta=Math.round((garment-person)*100)/100
    return "Measured fit · "+(delta>0?"+":"")+delta+" cm at the "+unit+". These measurements take priority over the label."
  }
  if(garment&&!person)return "The preview uses a drawing reference for the "+unit+". Add your "+unit+" in Body & sizes for a personal comparison."
  const relative=labelFit(item,usual,body)
  if(relative)return "Estimated fit · "+relative.description+". "+relative.detail+"."+(relative.assumed?" Set your usual size in Body & sizes for a personal comparison.":"")
  if(jeansSize(item))return "Estimated from the W/L label in inches. Garment measurements take priority."
  if(item.garment){
    const partial=(["shouldersCm","waistCm","hipsCm"] as const).find(k=>item.garment?.[k]&&!body?.[k])
    if(partial)return "The preview uses a drawing reference for "+dimensionsCm[partial].toLowerCase()+". Add your measurement in Body & sizes to compare."
    return "The preview uses your garment measurements where the cut allows. Styling can change how much is visible."
  }
  return "For a width preview, enter the garment’s "+unit+" measurement."
}
export const brandKey=(s="")=>s.trim().toLowerCase().replace(/\s+/g," ")
export const isGirth=(key:Dimension)=>key==="chestCm"||key==="waistCm"||key==="hipsCm"
export const widthName=(key:Dimension,flat?:boolean)=>flat&&isGirth(key)?
  key==="chestCm"?"Chest width":key==="waistCm"?"Waist width":"Hip width":dimensionsCm[key]

// The three full circumferences stay canonical. A half width may have a
// third decimal ending in 5 when switching from an odd hundredth.
export function parseMeasure(input:string,flat=false){
  const clean=input.trim().replace(",",".")
  if(!(flat?/^\d+(?:\.\d{1,2}5?)?$/:/^\d+(?:\.\d{1,2})?$/).test(clean))return
  const n=Number(clean)*(flat?2:1)
  if(n<=0||n>400)return
  return Math.round(n*100)/100
}
// Convert all prior widths, including fields momentarily hidden by a
// category change. Never reinterpret an invalid half-width as a full one.
export function switchWidths(raw:SizeInput){
  const next:SizeInput={...raw}
  for(const k of ["chestCm","waistCm","hipsCm"] as const){
    if(!raw[k]?.trim())continue
    const cm=parseMeasure(raw[k]!,!!raw.flatWidths)
    if(cm===undefined)return
    next[k]=String(raw.flatWidths?cm:cm/2)
  }
  if(raw.flatWidths)delete next.flatWidths
  else next.flatWidths=true
  return next
}

export function parseCm(raw:SizeInput,group:Group,kind:string){
  const garment:Garment={},errors:Dimension[]=[]
  for(const key of measuresFor(group,kind)){
    const input=raw[key]?.trim()
    if(!input)continue
    const value=parseMeasure(input,!!raw.flatWidths&&isGirth(key))
    if(value===undefined)errors.push(key)
    else garment[key]=value
  }
  return {garment:Object.keys(garment).length?garment:undefined,errors}
}

export function brandAverage(items:Piece[],key:SizeKey){
  const brand=brandKey(key.brand),size=sizeLabel(key.size).toLowerCase()
  if(!brand||!size)return []
  const matches=items.filter(p=>!p.sample&&sectionOf(p)===sectionOf(key)&&p.kind===key.kind&&
    brandKey(p.brand)===brand&&sizeLabel(p.size).toLowerCase()===size)
  return measuresFor(key.group,key.kind).flatMap(field=>{
    const values=matches.flatMap(p=>p.garment?.[field]?[p.garment[field]!]:[])
    if(values.length<2)return []
    return [{field,mean:Math.round(values.reduce((a,b)=>a+b,0)*10/values.length)/10,count:values.length}]
  })
}
export function differences(g?:Garment,body?:Measurements){
  return (["chestCm","waistCm","hipsCm","shouldersCm"] as const).flatMap(field=>{
    const a=g?.[field], b=body?.[field]
    return a&&b?[{field,delta:Math.round((a-b)*100)/100}]:[]
  })
}
export function sizeText(p:SizeFields){
  const first=Object.entries(p.garment??{})[0]
  const label=p.size || (first?dimensionsCm[first[0] as Dimension]+" "+first[1]+" cm":undefined)
  return [p.brand,label].filter(Boolean).join(" · ")
}

// Reference data from the linked Indonesia body size charts. H&M letter
// labels span the corresponding EU columns. Nike inch endpoints are converted
// to cm at display time. Never use body chart entries as garment dimensions.
type RangeKey="chestCm"|"waistCm"|"hipsCm"
type Scales=Partial<Record<RangeKey,number[]>>
const menHM:Scales={chestCm:[74,78,86,94,102,110,118,126],waistCm:[62,66,74,82,90,98.5,107.5,116.5]}
const menLower:Scales={waistCm:[66,74,82,90,98.5,107.5,116.5],hipsCm:[85.5,91.5,97.5,103.5,109.5,115.5,121.5]}
const womenHM:Scales={chestCm:[74,78,82,90,98,107,119,131,143],waistCm:[58,62,66,74,82.5,93,105,117.5,131.5],hipsCm:[79,83,87,94.5,100.5,107.5,117.5,128,140]}
const nikeMen:Scales={chestCm:[0,31,33.5,36,38,40.5,43,45.5,49,51.5,Infinity],waistCm:[0,26,28.5,31,33.5,36,38,41,44,46,Infinity],hipsCm:[0,32,34,36,38,40,42,44,46.5,48.5,Infinity]}
const nikeWomen:Scales={chestCm:[27.5,29.5,32.5,35.5,38,41,44.5,48.5],waistCm:[21.25,23.5,26,29,31.5,34.5,38.5,42.5],hipsCm:[30.5,33,35.5,38.5,41,44,47,50]}
export function chartFor(brand:string|undefined,section:Section,group:Group){
  const key=brandKey(brand),hm=key==="h&m"||key==="h & m"
  const man=section==="Men",lower=group==="Bottoms",full=group==="One-pieces"
  if(!(hm||key==="nike")||group==="Accessories"||group==="Shoes"||full&&(!hm||man))return
  const name=(hm?"H&M":man?"Nike · Asian sizing":"Nike · Standard sizing")+" · "+section+"’s "+(lower?"bottoms":full?"one-pieces":"tops")
  const url=hm?"https://id.hm.com/en/pages/size-guide-"+section.toLowerCase():
    "https://www.nike.com/id/size-fit/"+(man?"mens":"womens")+"-"+(lower?"bottoms":"tops")+(man?"-asian":"")+"-alpha"
  const data=hm?(man?(lower?menLower:menHM):womenHM):(man?nikeMen:nikeWomen)
  const fields:RangeKey[]=lower?["waistCm","hipsCm"]:full?["chestCm","waistCm","hipsCm"]:man&&!hm?["chestCm"]:["chestCm","waistCm"]
  const cm=(n:number)=>hm?n:Math.round(n*25.4)/10
  const start=hm&&man&&lower?1:0
  const rows=letters.slice(start,start+data[fields[0]]!.length-1).map((label,i)=>({
    label,ranges:fields.map(field=>{
      const values=data[field]!
      const min=cm(values[i]),max=cm(values[i+1])
      return {field,min,max,text:min===0?"< "+max:!isFinite(max)?min+"+":min+"–"+max}
    })
  }))
  return {name,url,fields,rows,converted:!hm}
}
