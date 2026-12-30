"use client"
import {useState} from "react"
import {Images,ChevronDown} from "lucide-react"

function Tile({src,title,name}:{src?:string;title:string;name:string}){
  const [failed,setFailed]=useState("")
  return <figure>
    <div className="checker">{src&&failed!==src?<img alt={name||title} src={src} onError={()=>setFailed(src)}/>:<span>Photo unavailable</span>}</div>
    <figcaption><b>{title}</b>{name}</figcaption>
  </figure>
}

// Request an owned photo only after the user opens the comparison. A failed
// image must not be replaced by an illustration when deciding on a duplicate.
export function DuplicateReview({current,other,name,source,skip}:{current:string;other?:string;name:string;source:string;skip?:()=>void}){
  const [open,toggle]=useState(false)
  return <details className="copy-review" onToggle={e=>toggle(e.currentTarget.open)}>
    <summary><Images size={17} aria-hidden="true"/><span>Compare photos</span><ChevronDown size={17} aria-hidden="true"/></summary>
    {open&&<>
      <div className="copy-photos">
        <Tile src={other} title={source} name={name}/>
        <Tile src={current} title="New photo" name=""/>
      </div>
      {skip?<><p>Skip only this upload. You can undo it before finishing the batch.</p>
        <button type="button" className="btn outline" onClick={skip}>Skip this photo</button></>:
        <p>Choose a different photo or save this item to keep both.</p>}
    </>}
  </details>
}
