"use client"
import {TourButton,TourScope} from "../../section-tour"
import {Usage} from "./usage"
import {useEffect,useState} from "react"
import {ArrowUpRight,ArrowDown,CheckCircle2,ChevronDown,History,Info,RefreshCw,Search,X} from "lucide-react"
import {caseNames,outfits,builds} from "../../rotation-cases"
import {BetaReview,useTestResults} from "./beta-review"
import {useReview,type Progress} from "./review"
import {areas,previews,findReleases,checkpointHash,updatesAfter,sinceHash,type Release} from "./schema"

function RotationCases(){
  const [look,choose]=useState("1"),[build,change]=useState("Regular")
  return <div className="release-preview case-preview">
    <label>Outfit<select value={look} onChange={e=>choose(e.target.value)}>
      {caseNames.map((name,i)=><option key={i} value={i+1}>{outfits[i][0]} · {name}</option>)}
    </select></label>
    <label>Build<select value={build} onChange={e=>change(e.target.value)}>
      {builds.map(name=><option key={name}>{name}</option>)}
    </select></label>
    <a href={`/demo?view=outfit&case=${look}&build=${build}`} target="_blank" rel="noopener noreferrer">Try this outfit<ArrowUpRight size={17} aria-hidden="true"/></a>
    <span>Opens a sample in a new tab. Turn in 45° steps or choose Walk in 3D.</span>
  </div>
}
const pretty=(day:string)=>new Date(day+"T00:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"})
export function ReleaseList({entries,progress}:{entries:Release[];progress?:Progress|null}){
  const reviewState=useReview(entries,progress)
  const tracker=useTestResults(progress)
  const [query,type]=useState(""),[area,setArea]=useState(""),[notes,onlyNotes]=useState(false)
  const [open,select]=useState<string|null>(null)
  const [after,setAfter]=useState("")
  const [results,showResults]=useState(false)
  const latest=entries[0]
  const review=entries.find(e=>e.review?.length)
  useEffect(()=>{
    function read(){
      const target=checkpointHash(window.location.hash)
      const start=sinceHash(window.location.hash,entries)
      type(target);setArea("");onlyNotes(false);setAfter(start);showResults(!!start);select(start?"":null)
      if(target||start)window.scrollTo({top:0})
    }
    if(checkpointHash(window.location.hash)||sinceHash(window.location.hash,entries))read()
    window.addEventListener("hashchange",read)
    return ()=>window.removeEventListener("hashchange",read)
  },[entries])
  function unlink(){
    if(checkpointHash(location.hash))window.history.replaceState(window.history.state,"",location.pathname+location.search)
  }
  function setWindow(id:string){
    setAfter(id);showResults(!!id);select(id?"":null)
    // A copied link keeps the starting checkpoint. Search terms stay local.
    window.history.replaceState(window.history.state,"",location.pathname+location.search+(id?"#since-"+id:""))
  }
  const visible=findReleases(updatesAfter(entries,after),query,area,notes)
  function reset(){setWindow("");type("");setArea("");onlyNotes(false)}
  return <>
    <div className="release-caption"><History size={17}/>Admin <span>/</span> Drape Web</div>
    <div className="release-title"><h1>Changelog</h1><TourScope account={progress?.account??"owner"}><TourButton topic="admin"/></TourScope><span>Checkpoint {latest.id}</span></div>
    <p className="release-lead">This release includes changes through checkpoint {latest.id}. Version numbers refer to the original development builds. {review&&<a href={"#cp-"+review.id} onClick={e=>{
      if(checkpointHash(location.hash)==="#"+review.id){e.preventDefault();type("#"+review.id);setArea("");onlyNotes(false);select(null)}
    }}>Beta review</a>}</p>
    {progress?.account&&<Usage key={progress.account} account={progress.account}/>}
    {reviewState.summary(id=>{type("");setArea("");onlyNotes(false);setWindow(id)},!query&&!area&&!notes&&results?after:"")}
    <div className="release-filters">
      <label><Search size={18}/><input type="search" aria-label="Find a checkpoint" placeholder="Search changes, #48 or v72" value={query} onChange={e=>{unlink();type(e.target.value);select(results?"":null)}}/>
        {query&&<button type="button" aria-label="Clear search" onClick={()=>{unlink();type("");select(results?"":null)}}><X size={16}/></button>}
      </label>
      <div className="select"><select value={area} aria-label="Filter by area" onChange={e=>{unlink();setArea(e.target.value);select(results?"":null)}}>
        <option value="">All areas</option>{areas.map(a=><option key={a}>{a}</option>)}
      </select><ChevronDown size={17}/></div>
      <button aria-pressed={notes} onClick={()=>{unlink();onlyNotes(!notes);select(results?"":null)}}><Info size={16}/>With notes</button>
    </div>
    <div className="release-range">
      <div className="select">
        <select value={after} aria-label="Show changes after checkpoint" onChange={e=>{
          if(checkpointHash(location.hash))type("")
          setWindow(e.currentTarget.value)
        }}>
          <option value="">All checkpoints</option>
          {entries.map(entry=><option key={entry.id} value={entry.id}>After #{entry.id} · v{entry.version}</option>)}
        </select>
        <ChevronDown size={17}/>
      </div>
      <div className="segments" role="group" aria-label="List detail">
        <button type="button" aria-pressed={!results} onClick={()=>{showResults(false);select(null)}}>Titles</button>
        <button type="button" aria-pressed={results} onClick={()=>{showResults(true);select("")}}>Results</button>
      </div>
    </div>
    <div className="release-total"><span role="status">{visible.length} of {entries.length} checkpoints</span>
      {query||area||notes||after?<button onClick={reset}>Clear filters</button>:<span><ArrowDown size={14}/>Newest first</span>}
    </div>
    {!visible.length?<div className="release-empty"><h2>{after===latest.id?"You’re up to date":"No matching changes"}</h2><p>{after===latest.id?"Checkpoint #"+after+" is the latest release.":"Try another phrase or clear the filters."}</p><button className="text" onClick={reset}>Show all checkpoints</button></div>:
    <ol className="release-list">
      {visible.map((e,i)=>{
        const expanded=open===null?i===0:open===e.id
        const preview=e.preview&&previews[e.preview]
        return <li key={e.id}>
          <button type="button" className="release-toggle" aria-expanded={expanded} aria-controls={"entry-"+e.id} onClick={()=>select(expanded?"":e.id)}>
            <span className="release-number">#{e.id}</span>
            <span className="release-main">
              <span className="release-meta">{e.area} <i/> v{e.version} <i/> {pretty(e.date)} {e===latest&&<em>Current</em>}</span>
              <b>{e.title}</b>
            </span><ChevronDown size={19}/>
          </button>
          {results&&!expanded&&<p className="release-result">{e.result}</p>}
          <div id={"entry-"+e.id} className="release-body" hidden={!expanded}>
            <p>{e.result}</p>
            <div className="release-checks"><CheckCircle2 size={17}/><p><strong>Checked</strong> {e.checks}</p></div>
            {e.note&&<div className="release-note"><Info size={17}/><p><strong>Note</strong> {e.note}</p></div>}
            {e.id==="79"&&<RotationCases/>}
            {e.review&&<BetaReview rows={e.review} id={e.id} tracker={tracker}/>}
            {preview&&<div className="release-preview">
              <a href={preview.url} target="_blank" rel="noopener noreferrer">{preview.label}<ArrowUpRight size={17} aria-hidden="true"/></a>
              <span>Current demo · Sample wardrobe only</span>
            </div>}
            <div className="review-footer">
              <a className="release-link" href={"#cp-"+e.id}>Open checkpoint #{e.id}</a>
              {reviewState.control(e)}
            </div>
          </div>
        </li>
      })}
    </ol>}
  </>
}
export function Changelog(){
  const [entries,show]=useState<Release[]>([])
  const [progress,remember]=useState<Progress|null>()
  const [error,warn]=useState("")
  const [reload,refresh]=useState(0)
  useEffect(()=>{
    const controller=new AbortController()
    async function get(){
      show([]);warn("")
      try{
        const r=await fetch("/api/admin/changelog",{cache:"no-store",signal:controller.signal})
        if(r.status===401||r.status===403){warn("Open this page with the site owner’s account.");return}
        if(r.status===428){warn("Verify your authenticator in the admin dashboard, then return and retry.");return}
        if(!r.ok)throw Error()
        const {entries,progress}=await r.json() as {entries:Release[];progress?:Progress|null}
        if(!entries?.length)throw Error()
        if(!controller.signal.aborted){remember(progress);show(entries)}
      }catch{if(!controller.signal.aborted)warn("Couldn’t load the changelog. Check your connection and try again.")}
    }
    void get()
    const hide=()=>{controller.abort();show([])}
    const restore=(e:PageTransitionEvent)=>{if(e.persisted)refresh(n=>n+1)}
    const sync=typeof BroadcastChannel==="function"?new BroadcastChannel("drape-sync"):undefined
    if(sync)sync.onmessage=e=>{if(e.data==="signout"){hide();warn("Sign in again to view this page.")}}
    window.addEventListener("pagehide",hide)
    window.addEventListener("pageshow",restore)
    return ()=>{controller.abort();sync?.close();window.removeEventListener("pagehide",hide);window.removeEventListener("pageshow",restore)}
  },[reload])
  if(error)return <section className="release-block"><p role="alert">{error}</p><button className="text" onClick={()=>refresh(n=>n+1)}><RefreshCw size={16}/>Retry</button></section>
  if(!entries.length)return <p className="release-block" role="status">Loading changelog…</p>
  return <ReleaseList entries={entries} progress={progress}/>
}
