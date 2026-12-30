"use client"
import {switchWidths,parseMeasure,isGirth,widthName,dimensionsCm,type SizeInput,type Dimension} from "./sizing"

export function WidthMode({raw,change}:{raw:SizeInput;change:(next:SizeInput)=>void}){
  const converted=switchWidths(raw),flat=!!raw.flatWidths
  const invalid=(["chestCm","waistCm","hipsCm"] as const).filter(k=>raw[k]?.trim()&&parseMeasure(raw[k]!,flat)===undefined)
  return <section className="width-mode">
    <div className="segments" role="group" aria-label="Measure chest, waist and hips">
      {[false,true].map(on=><button type="button" key={String(on)} aria-pressed={flat===on} disabled={!converted&&flat!==on}
        onClick={()=>{if(converted&&on!==flat)change(converted)}}>{on?"Flat width":"Circumference"}</button>)}
    </div>
    {!converted?<p role="alert">Fix or clear {invalid.map(k=>widthName(k,flat).toLowerCase()).join(", ")} to switch. {flat?"Use a width above 0 and up to 200 cm.":"Use up to 400 cm around."}</p>:
      <p>{flat?"Measure straight across. Drape doubles only chest, waist and hip widths. A 52 cm width saves as 104 cm around.":"Enter the full chest, waist or hip circumference. For a laid-flat garment, choose Flat width."} Other lengths stay as entered.</p>}
  </section>
}
export function Around({raw,field}:{raw:SizeInput;field:Dimension}){
  const value=raw.flatWidths&&isGirth(field)&&parseMeasure(raw[field]??"",true)
  return value?<small className="width-result" aria-live="polite">{dimensionsCm[field]} · {value} cm around</small>:null
}
