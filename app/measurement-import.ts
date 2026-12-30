import {isGirth,measuresFor,parseMeasure,type Dimension,type SizeInput,type SizeKey} from "./sizing"

type Field={key:Dimension;flat?:boolean}
const fields=new Map<string,Field>()
function names(key:Dimension,names:string,flat?:boolean){
  for(const name of names.split("|"))fields.set(name,{key,flat})
}
names("chestCm","chest|bust|chest bust|dada")
names("chestCm","chest width|bust width|pit to pit|p2p|lebar dada|lebar badan|half chest",true)
names("chestCm","chest circumference|chest around|bust circumference|lingkar dada|lingkar badan|ld",false)
names("waistCm","waist|pinggang")
names("waistCm","waist width|half waist|lebar pinggang",true)
names("waistCm","waist circumference|waist around|lingkar pinggang|lp",false)
names("hipsCm","hip|hips|pinggul")
names("hipsCm","hip width|hips width|lebar pinggul",true)
names("hipsCm","hip circumference|hips circumference|hips around|lingkar pinggul",false)
names("shouldersCm","shoulders|shoulder|shoulder width|shoulder to shoulder|lebar bahu|bahu")
names("lengthCm","length|body length|total length|garment length|shirt length|panjang|panjang badan|panjang baju|panjang celana|panjang rok|pb|outseam|chain length|tie length|cuff height|fabric length")
names("sleeveCm","sleeve|sleeves|sleeve length|panjang lengan|panjang tangan|lengan")
names("inseamCm","inseam|inside leg|inner leg|panjang dalam|panjang inseam")
names("insoleCm","insole|insole length|panjang insole|panjang sol dalam")
names("widthCm","width|insole width|frame width|palm width|dial width|belt width|pouch width|handbag width|bracelet width|lebar|lebar insole|lebar telapak")
names("circumferenceCm","circumference|head circumference|headwear circumference|cap circumference|lingkar|lingkar kepala")

type Size=Pick<SizeKey,"group"|"kind">
export type ImportedField={key:Dimension;cm:number;input:string;original:string;occupied:boolean}
export type Readings={values:ImportedField[];unread:string[];conflicts:Dimension[]}
export const limit=1200
// Each token must contain exactly one labelled value. Size ranges, unidentified
// units and multi-size columns must not silently pick the first number.
export function readMeasurements(text:string,item:Size,raw:SizeInput):Readings{
  const allowed=measuresFor(item.group,item.kind)
  const unread:string[]=[], conflicts=new Set<Dimension>()
  const result=new Map<Dimension,ImportedField>()
  if(text.length>limit)return {values:[],unread:["Text exceeds "+limit+" characters"],conflicts:[]}
  for(const chunk of text.split(/[\n;|•]+|,(?=\s*[a-z])/i)){
    const original=chunk.trim().replace(/^[-*]\s+/,"")
    if(!original)continue
    const parts=original.toLowerCase().replace(/\s+/g," ").match(/^([a-z][a-z /-]*?)\s*[:=]?\s*(\d+(?:[.,]\d{1,2})?)\s*(cm|in|inches|inch|inci|"|″|”)?\.?$/)
    const field=parts&&fields.get(parts[1].trim().replace(/[ /-]+/g," "))
    if(!field||!parts||!allowed.includes(field.key)){unread.push(original);continue}
    const {key}=field
    const flat=isGirth(key)&&(field.flat??!!raw.flatWidths)
    const factor=parts[3]&&parts[3]!=="cm"?2.54:1
    const cm=Math.round(Number(parts[2].replace(",","."))*factor*(flat?2:1)*100)/100
    const targetFlat=isGirth(key)&&!!raw.flatWidths
    const input=String(targetFlat?cm/2:cm)
    if(!Number.isFinite(cm)||parseMeasure(input,targetFlat)!==cm){unread.push(original);continue}
    if(result.has(key)&&result.get(key)!.cm!==cm)conflicts.add(key)
    result.set(key,{key,cm,original,input,occupied:!!raw[key]?.trim()})
  }
  return {values:[...result.values()].filter(v=>!conflicts.has(v.key)),unread,conflicts:[...conflicts]}
}
export type Filled={key:Dimension;cm:number;before?:string}
export function fillMeasurements(text:string,item:Size,raw:SizeInput,selected:Set<Dimension>){
  const next={...raw},filled:Filled[]=[]
  for(const v of readMeasurements(text,item,raw).values){
    if(v.occupied||!selected.has(v.key))continue
    filled.push({key:v.key,cm:v.cm,before:raw[v.key]})
    next[v.key]=v.input
  }
  return {next,filled}
}
// A conversion between flat and full width must not break Undo. An edit
// since the import always takes precedence over restoring that field.
export function undoMeasurements(raw:SizeInput,filled:Filled[]){
  const next={...raw}
  for(const {key,cm,before} of filled){
    if(parseMeasure(raw[key]??"",!!raw.flatWidths&&isGirth(key))!==cm)continue
    if(before===undefined)delete next[key]
    else next[key]=before
  }
  return next
}
