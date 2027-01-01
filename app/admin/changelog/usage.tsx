"use client"
import {useEffect,useState} from "react"
import {BarChart3,ChevronDown,RefreshCw} from "lucide-react"
import type {Report} from "../usage/report"

const label=(day:string)=>new Date(day+"T00:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"short",timeZone:"UTC"})
export function Usage({account}:{account:string}){
  const [open,toggle]=useState(false)
  const [report,setReport]=useState<Report>()
  const [attempt,reload]=useState(0)
  const [error,warn]=useState("")
  useEffect(()=>{
    if(!open)return
    const controller=new AbortController()
    const signal=controller.signal
    setReport(undefined);warn("")
    async function load(){
      try{
        const r=await fetch("/api/admin",{method:"POST",body:JSON.stringify({op:"usage"}),cache:"no-store",credentials:"same-origin",signal,
          headers:{"X-Drape":"admin","Content-Type":"application/json"}})
        if(!r.ok)throw Error()
        const next=await r.json() as Report
        if(!next.features||!Array.isArray(next.days)||next.days.length<7)throw Error()
        if(!signal.aborted)setReport(next)
      }catch{if(!signal.aborted)warn("Activity is unavailable. Check the owner account and try again.")}
    }
    void load()
    return ()=>controller.abort()
  },[open,attempt,account])
  return <section className="owner-activity">
    <button type="button" className="activity-toggle" aria-expanded={open} aria-controls="usage-report" onClick={()=>toggle(v=>!v)}>
      <BarChart3 size={19}/>Wardrobe activity<span>7 days · WIB</span><ChevronDown size={17}/>
    </button>
    <div id="usage-report" hidden={!open}>
      {open&&report&&<>
        <div className="usage-totals">
          {([["Active members",report.weekly],["Added clothing",report.features.add],["Saved a look",report.features.save],["Planned outfits",report.features.plan]] as const).map(([name,value])=>
            <div key={name}><strong>{value.toLocaleString()}</strong><span>{name}</span></div>)}
        </div>
        <table>
          <caption>{label(report.days.at(-7)!.date)} – {label(report.days.at(-1)!.date)} · Jakarta time</caption>
          <thead><tr><th scope="col">Date</th><th scope="col">Active</th><th scope="col">Logins</th><th scope="col">Signed in</th><th scope="col">Outfit users</th></tr></thead>
          <tbody>{report.days.slice(-7).reverse().map(d=><tr key={d.date}><th scope="row">{label(d.date)}</th><td>{d.active}</td><td>{d.logins}</td><td>{d.people}</td><td>{d.outfits}</td></tr>)}</tbody>
        </table>
        <p>Each weekly total counts distinct members. Logins counts sign-ins, including repeated visits. Outfit users saved, planned or wore a look with their own clothes.</p>
        <p>Owner and demo activity are excluded. <a href="/admin/usage">Open full usage report</a></p>
      </>}
      {error?<p role="alert">{error}</p>:!report&&open?<p role="status">Loading activity…</p>:null}
      {(report||error)&&<button type="button" className="text" onClick={()=>reload(n=>n+1)}><RefreshCw size={15}/>Refresh activity</button>}
    </div>
  </section>
}
