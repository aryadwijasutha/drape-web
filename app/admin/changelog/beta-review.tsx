"use client"
import {useState} from "react"
import {ArrowUpRight,ChevronDown,Copy} from "lucide-react"
import {previews,openPlan,reviewFilters,testKey,testStates,validState,type Review,type TestRecords,type TestState} from "./schema"
import type {Progress} from "./review"

export function useTestResults(progress?:Progress|null){
  const [records,set]=useState<TestRecords>(progress?.beta??{})
  const [saving,wait]=useState("")
  const [error,warn]=useState("")
  const [message,report]=useState("")
  async function save(key:string,title:string,state:TestState){
    if(!progress?.beta||saving||error||(records[key]?.state??"To check")===state)return
    wait(key)
    report("")
    try{
      const response=await fetch("/api/admin/changelog",{
        method:"POST",cache:"no-store",
        headers:{"content-type":"application/json","x-drape":"changelog","x-drape-account":progress.account},
        body:JSON.stringify({op:"beta",key,state,previous:records[key]?.revision??""})
      })
      if([409,401,403].includes(response.status)){
        warn("This result or your account changed. Reload to see the latest.")
        return
      }
      if(!response.ok)throw Error()
      const saved=await response.json() as {state:TestState;revision:string}
      if(!validState(saved.state)||saved.state!==state||typeof saved.revision!=="string"||!saved.revision)throw Error()
      set(before=>({...before,[key]:saved}))
      report(title+" · "+state+" saved.")
    }catch{warn("Couldn’t confirm that save. Reload to check before editing again.")}
    finally{wait("")}
  }
  return {available:!!progress?.beta,records,saving,error,message,save}
}

export function BetaReview({rows,id,tracker}:{rows:Review[];id:string;tracker:ReturnType<typeof useTestResults>}){
  const [scope,select]=useState("")
  const [copy,setCopy]=useState<"idle"|"copying"|"copied"|"manual">("idle")
  const [copied,setPlan]=useState("")
  const tracked=rows.some(r=>r.key)
  const state=(r:Review)=>r.key?tracker.records[testKey(id,r.key)]?.state??"To check":"To check"
  const options=reviewFilters(rows,state)
  const visible=options.find(o=>o.value===scope)?.rows??rows
  const pending=options[1].rows
  const tasks=visible.filter(r=>pending.includes(r))
  const plan=openPlan(id,tasks,state)
  async function copyPlan(){
    setCopy("copying")
    setPlan(plan)
    try{await navigator.clipboard.writeText(plan);setCopy("copied")}
    catch{setCopy("manual")}
  }
  const disabled=!!tracker.error||!!tracker.saving||copy==="copying"
  return <section aria-label="Beta checks" className="release-review">
    <h2>Beta checks · {pending.length} open</h2>
    {tracked&&<div className="beta-intro">
      <p>Record your own test results here. Mark a check Verified after you run it. This leaves the release notes and access settings unchanged.</p>
      {(!tracker.available||tracker.error)&&<p role="alert">{tracker.error||"Results are read-only while progress is unavailable."} <button type="button" className="text" onClick={()=>location.reload()}>Reload</button></p>}
    </div>}
    <div className="beta-tools">
      <span className="select"><select aria-label="Filter beta checks" disabled={!!tracker.saving||copy==="copying"} value={scope} onChange={e=>{select(e.target.value);setCopy("idle")}}>
        {options.map(f=><option key={f.value} value={f.value}>{f.label} ({f.rows.length})</option>)}
      </select><ChevronDown size={15}/></span>
      {tasks.length>0&&<button type="button" className="text" disabled={copy==="copying"||!!tracker.saving} onClick={copyPlan}><Copy size={16}/>{scope&&scope!=="pending"?"Copy open in this filter":"Copy all open checks"}</button>}
    </div>
    {copied===plan&&copy==="manual"&&<label className="beta-fallback">Select and copy the checks below
      <textarea readOnly rows={6} value={plan} onFocus={e=>e.currentTarget.select()}/>
    </label>}
    <div role="status" className="beta-count">{tracked&&(tracker.saving?"Saving… ":tracker.message+" ")}{copied===plan&&copy==="copied"?"Copied "+tasks.length+" open "+(tasks.length===1?"check. ":"checks. "):""}Showing {visible.length} of {rows.length}.</div>
    {visible.map(r=>{
      const preview=r.preview&&previews[r.preview]
      const key=r.key&&testKey(id,r.key)
      const level=key&&state(r)!=="To check"?state(r):r.status
      return <details key={r.title}>
        <summary><span>{r.title}</span><b data-level={level}>{level}</b><ChevronDown size={17}/></summary>
        <p>{key&&state(r)!=="To check"&&<strong>At release · {r.status}. </strong>}{r.result} {r.related&&<a href={"#cp-"+r.related}>See #{r.related}</a>}</p>
        <p><strong>Next</strong> {r.next}</p>
        {preview&&<a className="beta-demo" href={preview.url} target="_blank" rel="noopener noreferrer">{preview.label}<ArrowUpRight size={16} aria-hidden="true"/></a>}
        {key&&tracker.available&&<div role="group" aria-label={"Your result for "+r.title} className="beta-actions">
          {testStates.map(value=><button key={value} type="button" disabled={disabled} aria-pressed={state(r)===value} onClick={()=>{setCopy("idle");void tracker.save(key,r.title,value)}}>{value}</button>)}
        </div>}
      </details>
    })}
  </section>
}
