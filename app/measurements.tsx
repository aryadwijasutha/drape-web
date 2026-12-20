"use client"
import type {Profile} from "./closet"
import type {Section} from "./catalog"
import {limits,estimate,type Measurements,type Metric} from "./measure"
import {Ruler} from "lucide-react"

const labels:Record<Metric,string>={
  heightCm:"Height",weightKg:"Weight",shouldersCm:"Shoulder width",chestCm:"Chest / bust",waistCm:"Waist",hipsCm:"Hips"
}
const examples={heightCm:170,weightKg:90,shouldersCm:46,chestCm:106,waistCm:96,hipsCm:105}
export type Inputs=Partial<Record<Metric,string>>
export function initialValues(p:Profile):Inputs {
  return Object.fromEntries(Object.entries(p.measurements??{}).map(([k,v])=>[k,String(v)]))
}
export function readValues(raw:Inputs){
  const active=Object.values(raw).some(v=>!!v?.trim())
  const errors:Partial<Record<Metric,string>>={}
  const m:Partial<Measurements>={}
  if(active) for(const key of Object.keys(limits) as Metric[]){
    const text=raw[key]?.trim()||""
    if(!text&&key!=="heightCm"&&key!=="weightKg")continue
    const [lo,hi]=limits[key],num=Number(text.replace(",","."))
    if(!text)errors[key]="Required"
    else if(!/^\d+(?:[.,]\d{1,2})?$/.test(text)||num<lo||num>hi)errors[key]="Enter "+lo+"–"+hi+" "+(key==="weightKg"?"kg":"cm")
    else m[key]=num
  }
  const invalid=!!Object.keys(errors).length
  return {errors,active,invalid,metrics:active&&!invalid?m as Measurements:undefined}
}
export function MeasurementFields({raw,change,section,p,set}:{raw:Inputs;change:(r:Inputs)=>void;section:Section;p:Profile;set:(v:Profile)=>void}){
  const {errors,active,metrics}=readValues(raw)
  function edit(next:Inputs){
    change(next)
    const v=readValues(next)
    if(v.metrics)set({...p,...estimate(v.metrics,section)})
    if(!v.active)set({...p,measurements:undefined,waist:0,hips:0,shoulders:0,height:0})
  }
  function field(k:Metric){
    const unit=k==="weightKg"?"kg":"cm"
    return <label className="measure-field" key={k}>
      {labels[k]}
      <span><input type="text" inputMode="decimal" autoComplete="off" maxLength={7} value={raw[k]||""}
        aria-label={labels[k]+" ("+unit+")"} placeholder={String(examples[k])} aria-invalid={!!errors[k]}
        onChange={e=>edit({...raw,[k]:e.currentTarget.value})}/>{unit}</span>
      {errors[k]&&<small role="alert">{errors[k]}</small>}
    </label>
  }
  return <div className="measure-fields">
    <p className="hint">Enter height and weight for a starting shape. The preview updates as you type.</p>
    <div className="measure-grid">{field("heightCm")}{field("weightKg")}</div>
    <h3><Ruler size={18}/>Refine your shape <span>Optional</span></h3>
    <div className="measure-grid">{field("shouldersCm")}{field("chestCm")}{field("waistCm")}{field("hipsCm")}</div>
    <p className="hint">Measure across the back from shoulder to shoulder. For chest, waist and hips, measure around your body.</p>
    {metrics&&<div className="measure-summary" aria-live="polite">Previewing {metrics.heightCm} cm · {metrics.weightKg} kg. Fine-tune the shape in Body.</div>}
    <div className="measure-end"><p className="hint">These measurements apply only to your {section.toLowerCase()}’s avatar.</p>
      {active&&<button className="text" onClick={()=>edit({})}>Clear measurements</button>}</div>
  </div>
}
