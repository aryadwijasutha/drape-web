"use client"
import type {Startup} from "./first-draw"
import {useState} from "react"
import {testSummary,type Run} from "./test-summary"

export function TestHistory({runs,clear,startup}:{runs:Run[];clear:()=>void;startup?:Startup}){
  const [status,set]=useState<"idle"|"copied"|"select">("idle")
  if(!runs.length)return null
  const report=testSummary(runs,startup)
  async function copy(){
    try{await navigator.clipboard.writeText(report);set("copied")}
    catch{set("select")}
  }
  return <details className="test-history" onToggle={()=>set("idle")}>
    <summary>Recent tests ({runs.length})</summary>
    <p>Last three runs in this room. Compare the same outfit and pose across settings. These numbers stay in memory until you leave.</p>
    <p>Copy includes settings, item count, frame statistics and the current 3D startup reading when available.</p>
    <textarea readOnly aria-label="Rotation results" value={report} rows={6} onFocus={e=>e.currentTarget.select()}/>
    <div><button type="button" onClick={copy}>Copy results</button><button type="button" onClick={clear}>Clear tests</button></div>
    {status!=="idle"&&<p role="status">{status==="copied"?"Copied.":"Clipboard unavailable. Select the results above and copy them manually."}</p>}
  </details>
}
