"use client"
import {useState} from "react"
import {impactReport,type Judged} from "./type-check"

export function ExampleImpact({rows,review}:{rows:Judged[];review?:(kind:string)=>void}){
  const report=impactReport(rows)
  const [selection,choose]=useState("")
  if(!report.total)return null
  const current=report.variants.find(r=>r.kind===selection)??report.variants[0]
  const checks=(confirm:number,missing:number)=>confirm+" to confirm · "+missing+" with no first choice"
  if(!current)return <small>{checks(report.confirm,report.missing)}. No close personal examples to compare.</small>
  return <details className="trial-impact">
    <summary>See what your examples changed</summary>
    <p>Compared with catalog alone, {report.helped} became correct and {report.lost} stopped being correct. Each test photo counts once.</p>
    <label>Preview without examples of
      <select value={current.kind} onChange={e=>choose(e.currentTarget.value)}>
        {report.variants.map(r=><option key={r.kind}>{r.kind}</option>)}
      </select>
    </label>
    <div className="impact-table" role="status">
      <div><span>All examples</span><strong>{report.exact} / {report.total} correct</strong>
        <small>{checks(report.confirm,report.missing)}</small></div>
      <div><span>Without {current.kind}</span><strong>{current.correct} / {report.total} correct</strong>
        <small>{checks(current.confirm,current.missing)}</small></div>
      <p>{current.regained||current.lost?"Correct first choices gained "+current.regained+" · Lost "+current.lost+".":"The same photos have correct first choices in both versions."}</p>
    </div>
    <p>This preview leaves your wardrobe unchanged. Check the labels on a few different photos before changing your examples.</p>
    {review&&<button type="button" className="text" onClick={()=>review(current.kind)}>Clear tests &amp; review {current.kind} examples</button>}
  </details>
}
