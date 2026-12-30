"use client"
import {useState} from "react"
import {Check} from "lucide-react"
import {Modal,ChooseType} from "./ui"
import type {typeCandidates} from "./batch-types"

export function BatchTypes({candidates,filter,close,apply}:{
  candidates:ReturnType<typeof typeCandidates>;filter:string;close:()=>void;apply:(ids:Set<string>,kind:string)=>void
}){
  const [kind,pick]=useState("")
  const empty=candidates.filter(p=>!p.kind).map(p=>p.id)
  const [selected,set]=useState(()=>new Set(empty))
  const targets=candidates.filter(p=>selected.has(p.id)&&(p.kind!==kind||p.check))
  const count=kind?targets.length:0
  const examples=targets.filter(p=>p.example&&p.kind!==kind).length
  function toggle(id:string){
    const next=new Set(selected)
    if(!next.delete(id))next.add(id)
    set(next)
  }
  return <Modal wide title="Set a type together" close={close}>
    <div className="batch-select">
      <header>
        <h2>Set a type together</h2>
        <p>{filter==="All"?"Pick the photos that belong together.":"Only photos in "+filter+" are shown."} {empty.length?"Untyped photos are preselected.":""}</p>
        <ChooseType value={kind} label="New item type" choose={pick}/>
        <div className="batch-scope">
          <button type="button" onClick={()=>set(new Set(candidates.map(p=>p.id)))}>All shown ({candidates.length})</button>
          {!!empty.length&&<button type="button" onClick={()=>set(new Set(empty))}>Untyped ({empty.length})</button>}
          <button type="button" disabled={!selected.size} onClick={()=>set(new Set())}>Clear</button>
        </div>
      </header>
      <div className="batch-photos" role="group" aria-label="Photos to change">
        {candidates.map(p=><button type="button" key={p.id} aria-pressed={selected.has(p.id)} onClick={()=>toggle(p.id)}>
          <img alt="" src={p.photo}/>
          <span>Item {p.number}</span>
          <b>{p.check?"Check · ":""}{p.kind||"No type"}</b>
          {selected.has(p.id)&&<i><Check aria-hidden size={15}/></i>}
        </button>)}
      </div>
      <div className="batch-apply">
        <p role="status">{!kind?selected.size+" selected. Choose a type.":!selected.size?"Select photos to change.":!count?"Your selection already has this type.":count+" "+(count===1?"item":"items")+" will use "+kind+"."}
          {!!kind&&!!examples&&" This clears the example setting on "+examples+" "+(examples===1?"item.":"items.")}</p>
        <div><button type="button" className="btn outline" onClick={close}>Cancel</button>
        <button type="button" className="btn primary" disabled={!count} onClick={()=>apply(selected,kind)}>Apply{count?" to "+count:""}</button></div>
      </div>
    </div>
  </Modal>
}
