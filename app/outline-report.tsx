"use client"
import {useMemo,useState} from "react"
import {ChevronRight,ScanLine} from "lucide-react"
import type {Piece} from "./catalog"
import {auditExamples} from "./outline-check"

export function OutlineCheck({items,select}:{items:Piece[];select:(kind:string)=>void}){
  const [open,expand]=useState(false)
  const [all,showAll]=useState(false)
  const result=useMemo(()=>open?auditExamples(items):undefined,[open,items])
  return <section className="outline-check">
    <button type="button" aria-expanded={open} className="outline-trigger" onClick={()=>{expand(!open);showAll(false)}}>
      <ScanLine size={18}/>Check my examples<ChevronRight size={17}/>
    </button>
    {result&&<div className="outline-report">
      {result.tested?<p role="status"><b>{result.matches} of {result.tested} matched their type</b>
        <span>{result.uncertain} unclear · {result.other} matched another type</span></p>:
        <p role="status"><b>Choose two different shapes of one type</b>
          <span>For example, try a fitted T-shirt and a loose T-shirt. Check the labels and edges first.</span></p>}
      <p>Each shape is compared with the other selected outlines on this device. Types need two different examples. Use Test photos for new uploads.</p>
      {result.repeats>0&&<p>{result.repeats} similar or repeated {result.repeats===1?"outline was":"outlines were"} skipped.</p>}
      {result.limited&&<p>Partial check of {result.included} of {result.selected} examples, spread across types.</p>}
      {result.rows.slice(0,all?undefined:4).map(row=>
        <button type="button" className="outline-type" onClick={()=>select(row.kind)} key={row.kind}>
          <span><b>{row.kind}</b>
            <small>{row.tested?row.matches+" of "+row.tested+" matched":row.distinct?"Add a different outline":"Outside this check"}</small>
            {row.rival?<small>Check against {row.rival.toLowerCase()}</small>:row.uncertain>0?<small>Check the cutouts and try another shape</small>:null}
          </span><ChevronRight size={17}/>
        </button>)}
      {result.rows.length>4&&<button type="button" className="text" onClick={()=>showAll(v=>!v)}>{all?"Show fewer":"Show all "+result.rows.length+" types"}</button>}
      <p>A mismatch can happen with similar cuts. Keep both labels if they’re correct. This check never changes your wardrobe.</p>
    </div>}
  </section>
}
