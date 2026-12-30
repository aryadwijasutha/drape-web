"use client"
import {useState} from "react"
import {Minus,Plus,RotateCcw} from "lucide-react"
import type {Piece,Section} from "./catalog"
import type {Profile,Styling} from "./closet"
import {shoeBounds,shoeFit,type ShoeTrial} from "./shoe-size"
import {FitPair} from "./fit-pair"

type Props={chosen:Piece;profile:Profile;section:Section;outfit:Piece[];styling?:Styling;trial?:ShoeTrial;change:(size:ShoeTrial|string)=>void;edit?:()=>void}
export function ShoeOptions({chosen,profile,section,outfit,styling,trial,change,edit}:Props){
  const [side,viewSide]=useState(true)
  const body=profile.measurements
  const current={...chosen.garment,...trial}
  const fit=shoeFit(current,body)
  function field(key:keyof ShoeTrial,label:string,ref:number,step:number){
    const [min,max]=shoeBounds[key]
    const value=current[key]??ref
    const adjust=(scale:number)=>{
      const n=Math.round((value+step*scale)*100)/100
      viewSide(key==="insoleCm")
      change({...trial,[key]:Math.max(min,Math.min(max,n))})
    }
    return <div className="shoe-step" role="group" aria-label={label}>
      <span>{label}<small>{current[key]===undefined?"Starting point":trial?.[key]!==undefined?"Preview":"Saved"}</small></span>
      <button type="button" aria-label={"Decrease "+label} disabled={value<=min} onClick={()=>adjust(-1)}><Minus size={16}/></button>
      <output aria-label={label}>{value} cm</output>
      <button type="button" aria-label={"Increase "+label} disabled={value>=max} onClick={()=>adjust(1)}><Plus size={16}/></button>
    </div>
  }
  return <>
    <div className="try-heading"><strong>Try insole dimensions</strong>
      <button type="button" className="text" disabled={!trial} onClick={()=>change("")}><RotateCcw size={15}/>Original</button>
    </div>
    <div className="shoe-steps">
      {field("insoleCm","Length",fit.length,.5)}
      {field("widthCm","Width",fit.width,.25)}
    </div>
    {trial?<FitPair chosen={chosen} profile={profile} section={section} outfit={outfit} styling={styling} size="" dimensions={trial} shoeSide={side} reference="" choose={()=>{}}/>:
      <button type="button" className="btn outline pair-demo" onClick={()=>{viewSide(true);change({insoleCm:Math.min(shoeBounds.insoleCm[1],Math.round(fit.length*108)/100),widthCm:Math.min(shoeBounds.widthCm[1],Math.round(fit.width*110)/100)})}}>Compare with a roomy cut</button>}
    <div className="try-result" role="status">
      <b>{body?.footLengthCm?"Foot length":"Reference length"} {fit.length} cm · {body?.footWidthCm?"Your width":"Reference width"} {fit.width} cm</b>
      <p>{fit.note}</p>
    </div>
    {edit&&<button type="button" className="text" onClick={edit}>Edit foot measurements</button>}
    <p className="hint">Temporary 3D comparison. The ankle and ground stay fixed. Closing discards unsaved changes. Check the actual shoes for comfort.</p>
  </>
}
