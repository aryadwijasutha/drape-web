import type {Piece,Section} from "./catalog"
import {dimensions,type Profile,type Styling} from "./closet"
import {drawingScale} from "./drawing-scale"
import {clothing,ease,sleeves} from "./fit"
import {clothingSize,dimensionsCm,jeansSize,measuresFor,parseCm,type Dimension} from "./sizing"

export type Axis=Exclude<Dimension,"insoleCm"|"widthCm"|"circumferenceCm">
export type MeasurePlan={key:Axis;label:string;start:number;example:number;origin:string;body?:number;reference?:number}
const round=(n:number)=>Math.round(n*100)/100

// One dimension at a time. Both sides use the same measurement path so a
// change to a label, pose or camera can't masquerade as a change in cm.
export function measurementPlans(item:Piece,profile:Profile,section:Section,outfit:Piece[],styling?:Styling){
  const plans:MeasurePlan[]=[]
  if(!clothingSize(item))return plans
  const shape=dimensions(profile,section==="Women",styling)
  const m=clothing(item,shape,outfit),refs=drawingScale(shape),h=refs.heightCm
  const jeans=jeansSize(item),saved=item.garment
  const keys=measuresFor(item.group,item.kind)
  function add(key:Axis,base:number,delta:number){
    if(!keys.includes(key))return
    const fromLabel=key==="waistCm"?jeans?.waist:key==="inseamCm"&&!saved?.lengthCm?jeans?.inseam:undefined
    const start=saved?.[key]??round(fromLabel??Math.round(base))
    const width=key==="chestCm"||key==="waistCm"||key==="hipsCm"||key==="shouldersCm"?key:undefined
    const reference=width?refs[width]:undefined
    const body=width?profile.measurements?.[width]:undefined
    const threshold=key==="shouldersCm"?4:20
    const target=reference!==undefined?reference+threshold:base+delta*.6
    const example=start>=target?Math.max(1,Math.min(start-delta,base)):Math.max(start+delta,base)
    plans.push({key,start,example:round(Math.min(400,example)),origin:saved?.[key]?"Saved":fromLabel?"Jeans label":"Example",
      label:dimensionsCm[key],body,reference})
  }
  const space=ease(item)
  add("chestCm",refs.chestCm+Math.round(space/.74),10)
  add("waistCm",refs.waistCm+Math.max(1,Math.round((space-(m.bottom?2:0))/.74)),10)
  add("hipsCm",refs.hipsCm+Math.max(2,Math.round((space-2)/.58)),10)
  if(m.cuff){
    add("shouldersCm",refs.shouldersCm+1,4)
    const sleeve=sleeves(item.kind,m.layer)
    if(!m.rolled)add("sleeveCm",h*(sleeve>250?.345:sleeve<215?.12:.21),4)
  }
  if(m.pants){
    add("inseamCm",h*(m.short?(item.kind==="Athletic shorts"?54:70)/595:.45),m.short?5:7)
    if(!saved?.inseamCm)add("lengthCm",h*(m.short?m.one?.49:.265:m.one?.81:.58),m.short?5:7)
  }else if(!m.tuck){
    const ratio=m.skirt?(m.hem-(m.one?119:257))/595:item.kind==="Crop top"?.23:item.kind==="Tunic"?.43:item.kind==="Coat"?.55:m.layer?.41:.405
    add("lengthCm",h*ratio,item.kind==="Crop top"?4:7)
  }
  return plans
}
export function trialValue(item:Piece,key:Axis,value:string,flat=false){
  return parseCm({[key]:value,flatWidths:flat?true:undefined},item.group,item.kind).garment?.[key]
}


// Compare like units. trialValue already converts flat widths to full
// circumferences. Sleeve and hem lengths have no matching body reference.
export function cmReading(plan:MeasurePlan,a:number,b:number){
  const baseline=plan.body??plan.reference
  const change=round(b-a)
  if(baseline===undefined)return {change}
  const gap=(n:number)=>round(n-baseline)
  const left=gap(a),right=gap(b)
  return {change,baseline,left,right,estimated:plan.body===undefined}
}
