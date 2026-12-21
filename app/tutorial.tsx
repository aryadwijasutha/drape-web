"use client"
import {useState} from "react"
import {Check,Plus,Smartphone} from "lucide-react"
import {Modal} from "./ui"

const steps=[
  {title:"Welcome to Drape",text:"Your wardrobe travels with you. Sign in with the same account on your phone and laptop to see the clothes and outfits you save.",pieces:["olive","khaki","white"]},
  {title:"Add your clothes",text:"Upload a photo, paste a link or use Bulk add for several items. If someone is wearing it, choose Worn photo first. Mark the garment, preview the cutout, then confirm the details.",pieces:["oxford","denim","cap"]},
  {title:"Find a combination",text:"Start with a top and bottoms. In Mix & Match, choose an occasion or lock a favorite piece. Save a look with the heart, or try sample clothes before uploading yours.",pieces:["rose","satin","purse"]},
  {title:"Create your avatar",text:"In Dressing Room, open Edit avatar and choose From photo. Try a sample or preview your own selfie and full-body photo. Check your measurements, then save your avatar. Drag to turn it.",pieces:["plain","denim","white"]},
  {title:"Make it yours",text:"Try Complete look and Styling tips in Dressing Room. Choose As outer for an open shirt over a tee. Open More for saved looks, Calendar, Pack a trip and Shopping. Tap your initials to install Drape.",pieces:["knit","navy","watch"]},
]
export function Tutorial({finish,busy,failed}:{finish:(action:"samples"|"close"|"add")=>void;busy:boolean;failed:boolean}){
  const [step,set]=useState(0)
  const {title,text,pieces}=steps[step]
  const last=step===steps.length-1
  function close(){if(!busy)finish("close")}
  return <Modal title="Getting started with Drape" close={close}>
    <div className="inset tour">
      <div className="tour-steps" aria-label={"Step "+(step+1)+" of "+steps.length}>
        {steps.map((s,i)=><span key={s.title} className={step>=i?"reached":""}/>)}
      </div>
      <div className={"tour-art tour-"+step} key={step} aria-hidden="true">
        {pieces.map(p=><img key={p} alt="" src={"/pieces/"+p+".webp"}/>)}
      </div>
      <div aria-live="polite"><span className="tour-count">Getting started · {step+1} of {steps.length}</span>
        <h2>{title}</h2><p>{text}</p>
      </div>
      {step===0&&<div className="tour-tip"><Smartphone size={17}/>You can replay this guide from your account.</div>}
      {failed&&<p role="alert">Couldn’t save your progress. Reconnect and try again.</p>}
      {last?<div className="tour-final">
        <button className="btn primary" disabled={busy} onClick={()=>finish("add")}><Plus size={17}/>Add an item</button>
        <button className="btn outline" disabled={busy} onClick={()=>finish("samples")}>Try samples</button>
      </div>:null}
      <div className="tour-actions">
        {step>0?<button className="text" disabled={busy} onClick={()=>set(step-1)}>Back</button>:null}
        <button className="text" disabled={busy} onClick={close}>{last?<><Check size={17}/>Done</>:"Skip"}</button>
        {!last&&<button className="btn primary" onClick={()=>set(step+1)} disabled={busy}>Next</button>}
      </div>
    </div>
  </Modal>
}
