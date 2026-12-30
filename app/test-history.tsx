"use client"
import {useState} from "react"
import {testSummary,type Run} from "./test-summary"

export function TestHistory({runs,clear}:{runs:Run[];clear:()=>void}){
  const [status,set]=useState<"idle"|"copied"|"select">("idle")
  if(!runs.length)return null
  const report=testSummary(runs)
  async function copy(){
    try{await navigator.clipboard.writeText(report);set("copied")}
    catch{set("select")}
  }
  return <details className="test-history" onToggle={()=>set("idle")}>
    <summary>Recent tests ({runs.length})</summary>
    <p>Last three runs in this room. Compare the same outfit and pose across settings. These numbers stay in memory until you leave.</p>
    <p>Copy includes the settings, item count and frame statistics.</p>
    <textarea readOnly aria-label="Rotation results" value={report} rows={6} onFocus={e=>e.currentTarget.select()}/>
    <div><button type="button" onClick={copy}>Copy results</button><button type="button" onClick={clear}>Clear tests</button></div>
    {status!=="idle"&&<p role="status">{status==="copied"?"Copied.":"Clipboard unavailable. Select the results above and copy them manually."}</p>}
  </details>
}
