"use client"
import {Minus,Plus,RotateCcw} from "lucide-react"
import type {Piece,Section} from "./catalog"
import type {Profile,Styling} from "./closet"
import {accessoryFit} from "./accessory-size"
import {FitPair} from "./fit-pair"
import type {TrialDimensions} from "./try-on"

type Props={
  chosen:Piece;profile:Profile;section:Section;outfit:Piece[];styling?:Styling
  trial?:TrialDimensions;change:(size:TrialDimensions|string)=>void
}

const round=(value:number)=>Math.round(value*100)/100
export function AccessoryOptions({chosen,profile,section,outfit,styling,trial,change}:Props){
  const spec=accessoryFit(chosen.kind,chosen.garment)
  if(!spec)return <p>This piece has no size preview yet.</p>
  const {key,reference,step,label,low,high}=spec
  const min=Math.ceil(reference*low*100)/100,max=Math.floor(reference*high*100)/100
  const value=trial?.[key]??spec.cm??reference
  const bound=(n:number)=>Math.max(min,Math.min(max,round(n)))
  function set(n:number){change({[key]:bound(n)})}
  const alternate=spec.factor>1.04?min:max
  return <>
    <div className="try-heading"><strong>{chosen.name}</strong>
      <button type="button" className="text" disabled={!trial} onClick={()=>change("")}><RotateCcw size={15}/>Original</button>
    </div>
    <div className="shoe-step accessory-step" role="group" aria-label={label}>
      <span>{label}<small>{trial?"Preview":spec.cm?"Saved":"Drawing reference"}</small></span>
      <button type="button" aria-label={"Decrease "+label.toLowerCase()} disabled={value<=min} onClick={()=>set(value-step)}><Minus size={17}/></button>
      <output aria-label={label}>{value} cm</output>
      <button type="button" aria-label={"Increase "+label.toLowerCase()} disabled={value>=max} onClick={()=>set(value+step)}><Plus size={17}/></button>
    </div>
    {trial?<FitPair chosen={chosen} profile={profile} section={section} outfit={outfit} styling={styling}
       size="" dimensions={trial} reference="" choose={()=>{}}/>:
      <button type="button" className="btn outline pair-demo" onClick={()=>set(alternate)}>Compare with {alternate} cm</button>}
    <div className="try-result" role="status">
      <b>3D preview range · {min}–{max} cm</b>
      <p>{spec.limited?"The original is outside this range. The drawing uses the nearest limit. ":!spec.cm?"The original uses a "+reference+" cm drawing reference. ":""}
        {trial?label+" "+(round(value-(spec.cm??reference))>0?"+":"")+round(value-(spec.cm??reference))+" cm from the original.":"Use the buttons to compare sizes on the same avatar."}</p>
    </div>
    <p className="hint">Only {label.toLowerCase()} changes in 3D. Closing discards unsaved changes. Check the actual item for fit.</p>
  </>
}
