"use client"
import {useEffect,useRef,useState} from "react"
import {Check,ImagePlus,LoaderCircle,LockKeyhole,ScanFace,PersonStanding,ScanLine,Undo2,X} from "lucide-react"
import {fromPhoto,calibrate,type InputPhoto} from "./portrait"
import type {Profile} from "./closet"
import {skins,hairs} from "./figure"
import type {Section} from "./catalog"

const demo="/portrait/example.jpg"
function PhotoSlot({type,value,choose,disabled}:{type:"Full body"|"Selfie";value?:InputPhoto;choose:(file?:InputPhoto)=>void;disabled:boolean}){
  const input=useRef<HTMLInputElement>(null)
  const [url,preview]=useState("")
  const full=type==="Full body"
  useEffect(()=>{
    if(!value||typeof value==="string"){preview(value||"");return}
    const u=URL.createObjectURL(value)
    preview(u)
    return ()=>URL.revokeObjectURL(u)
  },[value])
  return <div className="photo-slot">
    <input ref={input} hidden type="file" accept="image/jpeg,image/png,image/avif,image/webp" aria-label={type+" image"} disabled={disabled} onChange={e=>{
      const file=e.currentTarget.files?.[0]
      if(file)choose(file)
      e.currentTarget.value=""
    }}/>
    <button type="button" disabled={disabled} className={"pick-source"+(url?" selected":"")} aria-label={(value?"Change ":"Choose ")+type.toLowerCase()+" photo"}
      onClick={()=>input.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{
        e.preventDefault()
        if(!disabled&&e.dataTransfer.files.length)choose(e.dataTransfer.files[0])
      }}>
      <span className="source-art">{url?<img alt="" src={url}/>:full?<PersonStanding size={30} strokeWidth={1.7}/>:<ScanFace size={27} strokeWidth={1.7}/>}</span>
      <span><strong>{type}</strong><small>{url?value===demo?"Sample photo":"Change photo":full?"Head to toe":"Face detail"}</small></span>
      {!url&&<ImagePlus size={18}/>}
    </button>
    {value&&<button className="icon remove-source" disabled={disabled} aria-label={"Remove "+type.toLowerCase()+" photo"} onClick={()=>choose()}><X size={16}/></button>}
  </div>
}
type Props={p:Profile;set:(p:Profile)=>void;section:Section;current?:string;working:boolean;lock:(value:boolean)=>void;pending:(hasPhoto:boolean)=>void;review:()=>void;body:()=>void}
export function PhotoAvatar({p,set,section,current,working,lock,pending,review,body}:Props){
  const [full,chooseFull]=useState<InputPhoto|undefined>(current)
  const [selfie,chooseSelfie]=useState<InputPhoto>()
  const [status,message]=useState("")
  const [error,problem]=useState("")
  const [note,tell]=useState("")
  const [before,remember]=useState<Profile>()
  const controller=useRef<AbortController|null>(null)
  useEffect(()=>()=>{controller.current?.abort()},[])
  function reset(){problem("");tell("")}
  function cancel(){controller.current?.abort();controller.current=null;lock(false);message("")}
  async function create(photo?:InputPhoto,portrait?:InputPhoto){
    if(!photo&&!portrait||working||controller.current)return
    const job=new AbortController()
    controller.current=job
    lock(true);reset();message("Preparing photo…")
    try{
      const result=await fromPhoto(photo,portrait,p,section,skins,hairs,message,job.signal)
      if(job.signal.aborted)return
      remember(p);set(result.profile);review()
      tell(result.warning||(photo?"Face and body preview ready. Check the fit in Measurements.":"Face preview ready. Your body settings are unchanged."))
      chooseFull(undefined);chooseSelfie(undefined)
    }catch(e){
      if(!job.signal.aborted)problem(e instanceof Error?e.message:"Try another photo.")
    }finally{
      if(!job.signal.aborted){controller.current=null;lock(false);message("")}
    }
  }
  const face=p.portrait
  const hasInput=!!(full||selfie)
  useEffect(()=>pending(hasInput),[hasInput,pending])
  function undo(){
    if(before)set(before)
    remember(undefined);reset();chooseFull(undefined);chooseSelfie(undefined)
  }
  return <div className="make-avatar">
    <div className="from-heading">
      <h3>Photo to 3D avatar</h3>
      <button disabled={working} className="text sample-face" onClick={()=>{chooseSelfie(undefined);chooseFull(demo);void create(demo)}}>
        <img src={demo} alt=""/>Try a sample
      </button>
    </div>
    <p className="hint">Use either photo or both. Face the camera in even light. For body shape, stand with your arms slightly away from your sides and your feet visible.</p>
    <div className="source-pair">
      <PhotoSlot type="Full body" value={full} choose={f=>{chooseFull(f);reset()}} disabled={working}/>
      <PhotoSlot type="Selfie" value={selfie} choose={f=>{chooseSelfie(f);reset()}} disabled={working}/>
    </div>
    {current&&full!==current&&!working&&!note&&<button className="text" onClick={()=>{chooseFull(current);reset()}}>Use My photo for the body</button>}
    {working?<div className="scanning" role="status"><LoaderCircle size={19} className="spin"/>{status}<button className="text" onClick={cancel}>Cancel</button></div>
      :hasInput&&<button className="btn primary scan-action" onClick={()=>create(full,selfie)}><ScanLine size={18}/>Preview 3D avatar</button>}
    {error&&<p role="alert" className="error">{error}</p>}
    {note&&<p className="scan-feedback" role="status"><Check size={17}/>{note}</p>}
    {before&&!working&&<button className="text undo-scan" onClick={undo}><Undo2 size={15}/>Undo preview</button>}
    {face&&!working&&<div className="face-tools">
      <div className="from-heading"><h3>Face details</h3>
        <button className="text" onClick={()=>{remember(p);set({...p,portrait:undefined});tell("Restored the illustrated face. Save to keep the change.")}}>Remove face</button>
      </div>
      <div className="tracks">
        {(["width","jaw","depth","softness"] as const).map(key=>{
          const [label,range]=({width:["Face width",12],jaw:["Jawline",15],depth:["Nose depth",18],softness:["Smoothing",100]} as const)[key]
          return <label className="track" key={key}><span>{label}<output>{face[key]}{key==="softness"?"%":""}</output></span>
            <input aria-label={label} type="range" min={key==="softness"?0:-range} max={range} value={face[key]} onChange={e=>set({...p,portrait:{...face,[key]:Number(e.target.value)}})}/>
          </label>
        })}
      </div>
    </div>}
    {p.photoBuild&&!working&&<div className="shape-tools"><button className="text" onClick={body}>Fine-tune body</button>
      <button className="text" onClick={()=>{remember(p);set(calibrate({...p,photoBuild:undefined},p.measurements,section));tell("Photo proportions removed. Your measurements are unchanged.")}}>Clear photo proportions</button></div>}
    <p className="photo-privacy"><LockKeyhole size={16}/>Your original photos stay in this tab. Saving syncs the cropped face texture, 3D shape and settings to your private account.</p>
  </div>
}
