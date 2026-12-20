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
export type SizeInput=Partial<Record<Dimension,string>>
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
export const brandKey=(s="")=>s.trim().toLowerCase().replace(/\s+/g," ")
export function parseCm(raw:SizeInput,group:Group,kind:string){
  const garment:Garment={},errors:Dimension[]=[]
  for(const key of measuresFor(group,kind)){
    const input=raw[key]?.trim()
    if(!input)continue
    const value=Number(input.replace(",","."))
    if(!/^\d+(?:[.,]\d{1,2})?$/.test(input)||value<=0||value>400)errors.push(key)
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
