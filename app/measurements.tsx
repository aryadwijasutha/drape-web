"use client"
import type {Profile} from "./closet"
import type {Section} from "./catalog"
import {calibrate} from "./portrait"
import {limits,type Measurements,type Metric} from "./measure"
import {letters} from "./sizing"
import {Ruler} from "lucide-react"

const labels:Record<Metric,string>={
  heightCm:"Height",weightKg:"Weight",shouldersCm:"Shoulder width",chestCm:"Chest / bust",underbustCm:"Underbust",waistCm:"Waist",hipsCm:"Hips",footLengthCm:"Foot length",footWidthCm:"Foot width"
}
const examples={heightCm:170,weightKg:90,shouldersCm:46,chestCm:106,underbustCm:88,waistCm:96,hipsCm:105,footLengthCm:26,footWidthCm:10}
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
  if(m.underbustCm!==undefined){
    if(m.chestCm===undefined)errors.chestCm??="Add your full bust measurement"
    else if(m.underbustCm>m.chestCm)errors.underbustCm="Check both values. Underbust should be at most your full bust."
  }
  const invalid=!!Object.keys(errors).length
  return {errors,active,invalid,metrics:active&&!invalid?m as Measurements:undefined}
}
export function MeasurementFields({raw,change,section,p,set}:{raw:Inputs;change:(r:Inputs)=>void;section:Section;p:Profile;set:(v:Profile)=>void}){
  const {errors,active,metrics}=readValues(raw)
  function edit(next:Inputs){
    change(next)
    const v=readValues(next)
    if(v.metrics)set(calibrate(p,v.metrics,section))
    if(!v.active)set(calibrate(p,undefined,section))
  }
  function field(k:Metric){
    const unit=k==="weightKg"?"kg":"cm"
    const label=k==="chestCm"&&section==="Women"?"Full bust":labels[k]
    return <label className="measure-field" key={k}>
      {label}
      <span><input type="text" inputMode="decimal" autoComplete="off" maxLength={7} value={raw[k]||""}
        aria-label={label+" ("+unit+")"} placeholder={String(examples[k])} aria-invalid={!!errors[k]}
        onChange={e=>edit({...raw,[k]:e.currentTarget.value})}/>{unit}</span>
      {errors[k]&&<small role="alert">{errors[k]}</small>}
    </label>
  }
  return <div className="measure-fields">
    <h3>Usual sizes <span>Optional</span></h3>
    <p className="hint">Use a label you normally wear. A larger label adds room to the preview and a smaller one brings the fabric closer. Brands vary.</p>
    <div className="measure-grid">
      {(["usualTop","usualBottom"] as const).map(field=><label className="measure-field" key={field}>
        {field==="usualTop"?"Tops & dresses":"Bottoms"}
        <select value={p[field]??""} onChange={e=>set({...p,[field]:e.target.value||undefined})}>
          <option value="">Not set</option>
          {letters.map(letter=><option key={letter}>{letter}</option>)}
        </select>
      </label>)}
    </div>
    <h3>Body measurements</h3>
    <p className="hint">Enter height and weight for a starting shape. The preview updates as you type.</p>
    <div className="measure-grid">{field("heightCm")}{field("weightKg")}</div>
    <h3><Ruler size={18}/>Refine your shape <span>Optional</span></h3>
    {section==="Women"?<>
      <div className="measure-grid">{field("chestCm")}{field("underbustCm")}</div>
      <p className="hint">Measure around the fullest part of your bust and just below it around your ribs. Both values shape the preview. Sizing uses your full bust.</p>
      <div className="measure-grid">{field("waistCm")}{field("hipsCm")}{field("shouldersCm")}<p className="hint shoulder-guide">Measure across your back from shoulder to shoulder.</p></div>
    </>:<>
      <div className="measure-grid">{field("shouldersCm")}{field("chestCm")}{field("waistCm")}{field("hipsCm")}</div>
      <p className="hint">Measure across the back from shoulder to shoulder. For chest, waist and hips, measure around your body.</p>
    </>}
    <h3>Feet <span>Optional</span></h3>
    <p className="hint">For a closer shoe preview, measure heel to longest toe and across the widest part of the forefoot. Include height and weight above.</p>
    <div className="measure-grid">{field("footLengthCm")}{field("footWidthCm")}</div>
    {metrics&&<div className="measure-summary" aria-live="polite">Previewing {metrics.heightCm} cm · {metrics.weightKg} kg. Fine-tune the shape in Body.</div>}
    <div className="measure-end"><p className="hint">These measurements apply only to your {section==="Men"?"male":"female"} avatar.</p>
      {active&&<button className="text" onClick={()=>edit({})}>Clear measurements</button>}</div>
  </div>
}
