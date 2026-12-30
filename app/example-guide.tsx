"use client"
import {useMemo,useState} from "react"
import {ChevronRight,ScanLine} from "lucide-react"
import {type Piece} from "./catalog"
import {reviewType,trainingOverview} from "./example-review"
import {PieceImage} from "./ui"

type Table=ReturnType<typeof trainingOverview>
export function TypeList({table,select}:{table:Table;select:(kind:string)=>void}){
  const {missing,rows}=table
  return <section className="example-types">
    <h3>By clothing type</h3>
    <p>{missing.length?missing.length+(missing.length===1?" type has":" types have")+" photos ready for a first example.":"Choose a type to check its shapes."}</p>
    {rows.map(r=><button key={r.kind} type="button" onClick={()=>select(r.kind)}>
      <b>{r.kind}</b>
      <small data-ready={!!r.ready&&!r.chosen}>{r.chosen?r.chosen+" selected":r.ready?"Choose first":"Edit cutout"}</small>
      <ChevronRight size={16}/>
    </button>)}
  </section>
}

type GuideProps={kind:string;items:Piece[];saving:boolean;toggle:(p:Piece,on:boolean)=>void;next?:string;select:(kind:string)=>void}
export function ExampleGuide({kind,items,saving,toggle,next,select}:GuideProps){
  const audit=useMemo(()=>reviewType(items,kind),[kind,items])
  const [index,set]=useState(0)
  const count=audit.conflicts.length||audit.suggested.length
  const cursor=index%Math.max(1,count)
  const conflict=audit.conflicts[cursor],candidate=audit.suggested[cursor]
  const title=conflict?"Check two similar shapes":candidate?audit.chosen?"A different outline":"A first example for "+kind:
    !audit.ready?"Check the cutouts":audit.unclear?"Similar to another type":"No new shape to suggest"
  const message=conflict?"Different labels share a similar outline. Keep both if they’re correct. Drape may ask you to choose on the next upload.":
    candidate?"Check that the whole piece is visible and the type is right before selecting it.":
    !audit.ready?"Edit a piece below and check its background first.":
    audit.unclear?"The remaining cutouts look like another type you selected. Pick a distinct shape if you have one.":
    audit.similar?"Other cutouts look like examples already in use.":"You’ve selected the available cutouts."
  function row(p:Piece,on:boolean){
    return <div className="guide-piece" key={p.id}>
      <span className="tiny"><PieceImage p={p}/></span>
      <span><b>{p.name}</b><small>{p.kind}</small></span>
      <button type="button" className="text" disabled={saving} aria-label={(on?"Use as example · ":"Stop using as example · ")+p.name}
        onClick={()=>{set(0);toggle(p,on)}}>{on?"Use example":"Stop using"}</button>
    </div>
  }
  return <section className="example-guide" aria-label={"Suggestions for "+kind}>
    <h3><ScanLine size={17}/>{title}</h3>
    <small>{message}</small>
    {conflict?<>{row(conflict.item,false)}{row(conflict.other,false)}</>:candidate?row(candidate,true):null}
    {audit.limited&&<small>Only part of this large selection was compared. All your items are listed below.</small>}
    {(count>1||next)&&<div className="guide-nav">
      {count>1&&<button type="button" disabled={saving} className="text" onClick={()=>set((cursor+1)%count)}>Another {conflict?"pair":"option"} · {cursor+1}/{count}</button>}
      {next&&<button type="button" className="text" disabled={saving} onClick={()=>select(next)}>Next type<ChevronRight size={14}/></button>}
    </div>}
  </section>
}
