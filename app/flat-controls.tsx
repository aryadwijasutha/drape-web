"use client"
import {useEffect,useState} from "react"
import {Download,SlidersHorizontal,RotateCcw,Shirt,ScanLine} from "lucide-react"
import {automaticLay,displayKey,layShape,type FlatLay} from "./flat-shape"
import {TourButton} from "./section-tour"
import {flatPreview} from "./photo"

export function useFlatPreview(blob:Blob|undefined,kind:string,lay?:FlatLay){
  const key=lay&&blob&&layShape(kind)?displayKey("local",kind,lay):undefined
  const [result,set]=useState<{blob:Blob;key:string;url?:string}>()
  useEffect(()=>{
    if(!key||!blob||!lay){set(undefined);return}
    let active=true
    // Batch edits from dragging a slider. Discard any late canvas results.
    const timer=setTimeout(async()=>{
      const next=await flatPreview(blob,kind,lay).catch(()=>undefined)
      if(!active){if(next)URL.revokeObjectURL(next);return}
      set({blob,key,url:next})
    },65)
    return ()=>{active=false;clearTimeout(timer)}
  },[key,blob,kind,lay])
  const url=result?.url
  useEffect(()=>()=>{if(url)URL.revokeObjectURL(url)},[url])
  const same=!!key&&result?.blob===blob
  const current=same&&result?.key===key
  // Keep the previous rendering visible while adjusting the sliders.
  return {url:same?url:undefined,busy:!!key&&!current,failed:current&&!url}
}
export function FlatControls({value,change,busy,failed,shirt,correct,download,print=false,compact=false}:{
  value?:FlatLay;change:(v?:FlatLay)=>void;busy:boolean;failed:boolean;shirt?:boolean;correct?:()=>void;download?:string;print?:boolean;compact?:boolean
}){
  function slider(field:"axis"|"width"|"printAngle"|"printScale",title:string,limit:number){
    if(!value)return
    const n=value[field]??0
    const formatted=(n>0?"+":"")+n+(field==="printAngle"?"°":"%")
    return <label><span>{title}<output>{formatted}</output></span>
      <input aria-label={title} aria-valuetext={formatted} type="range" value={n} min={-limit} max={limit} step={1}
        onChange={e=>{
          const next={...value,[field]:e.currentTarget.valueAsNumber}
          if(!next.printAngle)delete next.printAngle
          if(!next.printScale)delete next.printScale
          change(next)
        }}/></label>
  }
  return <div className={"flat-choice"+(compact?" compact":"")}>
    <div className="flat-switch"><div className="segments" role="group" aria-label="Garment shape">
      <button type="button" aria-pressed={!value} onClick={()=>change(undefined)}><ScanLine size={15}/>Cutout</button>
      <button type="button" aria-pressed={!!value} onClick={()=>{if(!value)change(automaticLay())}}><Shirt size={15}/>Flat lay</button>
    </div>{!compact&&<TourButton topic="flat" place="inline"/>}</div>
    {shirt&&correct&&<p className="flat-suggest">Looks like a long-sleeve shirt. <button className="text" type="button" onClick={correct}>Use Dress shirt</button></p>}
    {value&&<p className="hint" role="status">{failed?"Showing the cutout. Check the edges or try a clearer photo.":busy?"Straightening the garment…":compact?"Estimated from the visible fabric.":"Estimated from visible fabric on this device. Switch to Cutout to compare."}</p>}
    {value&&!failed&&!compact&&<details>
      <summary><SlidersHorizontal size={15}/>Adjust flat lay</summary>
      {print&&<div className="print-sliders">
        {slider("printAngle","Print angle",20)}
        {slider("printScale","Print size",20)}
      </div>}
      {slider("axis","Center line",15)}
      {slider("width","Garment width",20)}
      <div className="flat-actions">
        <button type="button" className="text" disabled={!value.axis&&!value.width&&!value.printAngle&&!value.printScale} onClick={()=>change(automaticLay())}><RotateCcw size={14}/>Reset</button>
        {!busy&&download?.startsWith("blob:")&&<a className="text" href={download} download="Drape-flat-lay.webp"><Download size={15}/>Download WebP</a>}
      </div>
    </details>}
  </div>
}
