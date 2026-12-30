"use client"
import {useMemo,useState} from "react"
import {ArrowRightLeft,ChevronDown,RotateCcw} from "lucide-react"
import {wardrobeReferences,referenceInputs} from "./wardrobe-reference"
import {isGirth} from "./sizing"
import {FitPair} from "./fit-pair"
import {cmReading,trialValue,type MeasurePlan} from "./garment-study"
import type {Piece,Section} from "./catalog"
import type {Profile,Styling} from "./closet"
import type {TrialDimensions} from "./try-on"

type Props={visible:Piece[];favorites:string[];chosen:Piece;profile:Profile;section:Section;outfit:Piece[];styling?:Styling
  plans:MeasurePlan[];change:(value:TrialDimensions|string)=>void;edit?:()=>void}
const gapText=(n:number)=>n===0?"Same as reference":Math.abs(n)+" cm "+(n<0?"under":"over")

function Reading({a,b,plan,flat,section}:{a:number;b:number;plan:MeasurePlan;flat:boolean;section:Section}){
  const r=cmReading(plan,a,b)
  const delta=r.change===0?"Same measurement":Math.abs(r.change)+" cm "+(r.change>0?"more":"less")+" on the right"
  if(r.baseline===undefined)return <p role="status" className="cm-note">{delta}</p>
  const field=plan.key==="chestCm"?(section==="Women"?"bust":"chest"):plan.label.toLowerCase()
  return <div className="cm-reading" role="status" aria-atomic="true">
    <div className="cm-reading-head">{r.estimated?"Estimated "+field:"Your "+field} · {r.baseline} cm</div>
    <div className="cm-gaps">
      {[r.left,r.right].map((v,i)=><div key={i}>
        <span>{i?b:a} cm{flat?" around":""}</span>
        <b>{gapText(v)}</b>
      </div>)}
    </div>
    <span>{delta}{flat&&r.change!==0?" around":""}</span>
  </div>
}

export function GarmentOptions({visible,favorites,chosen,profile,section,outfit,styling,plans,change,edit}:Props){
  const [axis,pick]=useState(plans[0].key)
  const plan=plans.find(p=>p.key===axis)??plans[0]
  const options=useMemo(()=>wardrobeReferences(chosen,plan.key,visible,favorites),[chosen,plan.key,visible,favorites])
  const [copied,remember]=useState("")
  const [flat,layFlat]=useState(false)
  const [values,write]=useState([String(plan.start),String(plan.example)])
  const [a,b]=values.map(v=>trialValue(chosen,plan.key,v,flat))
  const source=options.find(p=>p.id===copied&&p.cm===a)
  const study=useMemo(()=>a&&b?{
    base:{[plan.key]:a},next:{[plan.key]:b},label:plan.label,a:a+" cm",b:b+" cm"
  }:undefined,[plan.key,plan.label,a,b])
  function select(next:MeasurePlan){
    remember("");layFlat(false);pick(next.key)
    write([String(next.start),String(next.example)])
    change({[next.key]:next.example})
  }
  function update(next:string[],id=""){
    remember(id);write(next)
    const value=trialValue(chosen,plan.key,next[1],flat)
    if(value&&trialValue(chosen,plan.key,next[0],flat))change({[plan.key]:value})
    else change("")
  }
  const hasGirth=isGirth(plan.key)
  function switchMode(){
    if(a&&b){
      const div=flat?1:2
      write([String(a/div),String(b/div)])
      layFlat(!flat)
    }
  }

  return <div className="cm-study">
    <label className="cm-axis">Measurement
      <span className="select"><select aria-label="Measurement to compare" value={plan.key} onChange={e=>select(plans.find(p=>p.key===e.currentTarget.value)!)}>
        {plans.map(p=><option key={p.key} value={p.key}>{p.label}</option>)}
      </select><ChevronDown size={16}/></span>
    </label>
    {hasGirth&&<div className="cm-units">
      <span>{flat?"Flat width":"Circumference"}</span>
      <button type="button" className="text" disabled={!a||!b} onClick={switchMode}>{flat?"Enter circumference":"Enter flat widths"}</button>
    </div>}
    {!!options.length&&<label className="cm-reference">
      <span>Compare with my wardrobe</span>
      <span className="select"><select aria-label="Copy a comparison measurement" value={source?.id??""} onChange={e=>{
        const next=options.find(p=>p.id===e.currentTarget.value)
        if(next)update(referenceInputs(next.cm,values[1],flat),next.id)
        else update(referenceInputs(plan.start,values[1],flat))
      }}>
        <option value="">{source?"Return to "+plan.start+" cm":"Choose another "+chosen.kind.toLowerCase()}</option>
        {options.map(p=><option key={p.id} value={p.id}>{p.label}</option>)}
      </select><ChevronDown size={16}/></span>
      {source&&<small>{source.name} supplies the left value. Both previews keep the current cut.</small>}
    </label>}
    <div className="cm-pair">
      {values.map((value,i)=><label className="cm-box" key={i}>
        <b>{i?"On avatar":"Compare with"}</b>
        <span><input aria-label={(i?"On avatar":"Compare with")+(flat?" flat width":"")+" in centimeters"} inputMode="decimal" autoComplete="off"
          maxLength={7} aria-invalid={i?!b:!a} value={value} onChange={e=>update(i?[values[0],e.currentTarget.value]:[e.currentTarget.value,values[1]],i?copied:"")}/>cm</span>
      </label>)}
      <button type="button" className="cm-swap" aria-label="Swap measurements" title="Swap measurements" disabled={!a||!b||a===b}
        onClick={()=>update([values[1],values[0]])}><ArrowRightLeft size={18}/></button>
    </div>
    <div className="cm-support">
      <span>{plan.origin==="Saved"?"Original":plan.origin} · {plan.start} cm{flat?" around":""}</span>
      <button type="button" className="text" onClick={()=>select(plan)} disabled={!flat&&!source&&a===plan.start&&b===plan.example}><RotateCcw size={14}/>Reset pair</button>
    </div>
    {!study||!a||!b?<p className="error" role="alert">Use a number above 0 and up to {flat?200:400} cm, with up to two decimal places. Showing the original until both values are valid.</p>:<>
      <Reading plan={plan} a={a} b={b} section={section} flat={flat}/>
      <FitPair chosen={chosen} profile={profile} section={section} outfit={outfit} styling={styling} size="" dimensions={study.next} measured={study} reference="" choose={()=>{}}/>
    </>}
    <p className="hint">{hasGirth?flat?"Flat widths are doubled for the comparison. ":"Use the full circumference or switch to flat widths. ":""}Only the right value appears on the main avatar. Other measurements stay fixed. The preview limits extreme sizes. Closing discards unsaved changes.</p>
    {plan.reference&&a&&b&&Math.min(a,b)<(plan.body??plan.reference)&&<p className="hint">A smaller garment may feel snug. The preview limits compression, so smaller sizes can look alike.</p>}
    {plan.reference&&!plan.body&&<p className="hint">This estimate comes from the avatar’s shape. {edit?<button className="text" type="button" onClick={edit}>Add your measurement</button>:null}</p>}
    {chosen.garment?.inseamCm&&<p className="hint">Saved inseam controls the hem, so total length is left out.</p>}
  </div>
}
