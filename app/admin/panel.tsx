"use client"
import {useCallback,useEffect,useRef,useState} from "react"
import {Check,Copy,LoaderCircle,RefreshCw,Search,ShieldCheck,Users,X} from "lucide-react"
import {OwnerCheck,type Factor} from "./verify"
import {Usage,type Report} from "./usage/report"
import {Brand} from "../brand"

const labels={pending:"Pending",approved:"Approved",declined:"Declined",suspended:"Suspended"}
const modes={closed:"Closed",review:"Approval required",open:"Open"}
type Mode=keyof typeof modes
type Status=keyof typeof labels
type Tab=Status|"all"
type Member={id:string;email:string;status:Status;created_at:string;version:number}
type Entry={decision:Mode|Status;email:string|null;happened_at:string}
type Data={members:Member[];events:Entry[];mode:Mode;version:number;total:number;counts:Record<Tab,number>}
type Change={op:"member";choice:Exclude<Status,"pending">;person:string;expected:number}|{op:"mode";choice:Mode;expected:number}
type Action={body:Change;title:string;text:string;button:string}
const tabs:Tab[]=["pending","approved","declined","suspended","all"]
const date=(iso:string)=>new Date(iso).toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"})
const describe:Record<Mode,string>={
  review:"New members wait for your approval. Check their identity before granting access.",
  closed:"Stop new requests. Existing members keep access and you can still review pending requests.",
  open:"New accounts get access immediately. Enable email confirmation in Supabase before opening registration. Existing pending, declined and suspended accounts keep their status."
}
async function send(payload:object){
  return fetch("/api/admin",{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json","X-Drape":"admin"},body:JSON.stringify(payload)})
}

function Confirm({action,cancel,save}:{action:Action;cancel:()=>void;save:()=>void}){
  const box=useRef<HTMLDialogElement>(null)
  useEffect(()=>{const dialog=box.current!;dialog.showModal();return ()=>dialog.close()},[])
  return <dialog ref={box} className="confirm-access" aria-labelledby="decision-title" onCancel={cancel}>
    <h2 id="decision-title">{action.title}</h2><p>{action.text}</p>
    <div><button className="btn outline" onClick={cancel}>Cancel</button>
    <button className="btn primary" onClick={save}>{action.button}</button></div>
  </dialog>
}

export function Panel({usage=false}:{usage?:boolean}){
  const [report,stats]=useState<Report>()
  const [factors,verify]=useState<Factor[]>()
  const [view,setView]=useState<{tab:Tab;term:string;page_no:number}>({tab:"pending",term:"",page_no:0})
  const [draft,type]=useState("")
  const [data,show]=useState<Data>()
  const [loading,load]=useState(true)
  const [busy,work]=useState(false)
  const [blocked,block]=useState(false)
  const [error,warn]=useState("")
  const [note,tell]=useState("")
  const [link,fallback]=useState("")
  const [action,ask]=useState<Action>()
  const serial=useRef(0)
  const refresh=useCallback(async()=>{
    const id=++serial.current
    load(true);warn("");ask(undefined)
    try{
      const r=await send(usage?{op:"usage"}:{op:"list",...view})
      if(id!==serial.current)return
      const snapshot=await r.json()
      if(id!==serial.current)return
      if(!r.ok){
        show(undefined);stats(undefined)
        if(r.status===428&&snapshot.mfa){block(false);verify(snapshot.factors);return}
        verify(undefined)
        if(r.status===401||r.status===403){block(true);return}
        warn(snapshot.message||"Can’t load this page. Retry when connected.");return
      }
      verify(undefined);block(false)
      if(usage){stats(snapshot);return}
      if(!snapshot.members.length&&view.page_no){setView({...view,page_no:0});return}
      show(snapshot);block(false)
    }catch{if(id===serial.current){show(undefined);stats(undefined);warn("Can’t load requests. Check the connection and retry.")}}
    finally{if(id===serial.current)load(false)}
  },[view,usage])
  useEffect(()=>{
    warn("");tell("");void refresh()
    const clear=()=>{show(undefined);stats(undefined);ask(undefined);serial.current++}
    const resume=()=>{if(!document.hidden)void refresh()}
    const visibility=()=>{if(document.hidden)clear();else resume()}
    const channel=typeof BroadcastChannel==="function"?new BroadcastChannel("drape-sync"):null
    if(channel)channel.onmessage=e=>{if(e.data==="signout"){clear();window.location.replace("/")}}
    const hide=()=>{clear();verify(undefined)}
    window.addEventListener("pagehide",hide);window.addEventListener("pageshow",resume)
    document.addEventListener("visibilitychange",visibility)
    return ()=>{serial.current++;channel?.close();window.removeEventListener("pagehide",hide);window.removeEventListener("pageshow",resume);document.removeEventListener("visibilitychange",visibility)}
  },[refresh])
  const disabled=busy||loading
  function decide(m:Member,choice:Exclude<Status,"pending">,button:string){
    const text=choice==="approved"?"They can sign in to their own wardrobe immediately.":choice==="declined"?"They won’t get access. You can approve them later.":"This stops future wardrobe requests without deleting their data. Data already loaded may remain visible until the next check."
    ask({title:button+" this account?",button,text:m.email+" — "+text,body:{op:"member",choice,person:m.id,expected:m.version}})
  }
  async function save(){
    if(!action||busy)return
    ask(undefined);work(true);warn("");tell("")
    try{
      const res=await send(action.body)
      if(res.ok)tell(action.body.op==="mode"?"Registration updated.":"Account updated. The member can check their status by signing in.")
      else warn(res.status===409?"The status changed in another tab. Review the updated list.":"Couldn’t apply the change. Check your access.")
    }catch{warn("Connection interrupted. Check the current status before retrying.")}
    finally{await refresh();work(false)}
  }
  async function copy(){
    const url=location.origin+"/register"
    fallback("");tell("")
    try{await navigator.clipboard.writeText(url);tell("Registration link copied.")}
    catch{fallback(url)}
  }
  const mode=data?.mode
  const notices=<>{note&&<p className="panel-note" role="status">{note}</p>}{error&&<p className="panel-error" role="alert">{error}</p>}</>
  return <div className="front front-width admin-view">
    <div className="front-bar"><a href="/wardrobe"><Brand/></a><a className="btn outline" href="/wardrobe">My wardrobe</a></div>
    <main>
      {(data||report)&&<div className="admin-nav"><a href="/admin" aria-current={!usage?"page":undefined}>Access</a><a href="/admin/usage" aria-current={usage?"page":undefined}>Usage</a><a href="/admin/changelog">Changelog</a></div>}
      {blocked?<div className="admin-empty"><ShieldCheck/><h2>Owner access required</h2><p>Sign in with the owner account to manage registration.</p><a className="btn primary" href="/login?next=admin">Admin sign in</a></div>:
      factors?<OwnerCheck factors={factors} send={send} ready={()=>{verify(undefined);void refresh()}}/>:
      report?<Usage data={report} refresh={refresh} loading={loading}/>:
      !data?<div className="admin-empty">{loading?<LoaderCircle className="spin" aria-label="Loading"/>:<>{notices}<button className="btn outline" onClick={()=>{warn("");void refresh()}}>Retry</button></>}</div>:
      <>
        <div className="admin-title"><div><h1>Manage access</h1><p>Review account requests and decide who can join Drape.</p></div>
          <button className="btn primary" disabled={mode==="closed"||disabled} onClick={copy}><Copy size={17}/>Copy sign-up link</button></div>
        {link&&<input aria-label="Registration link" className="manual-link" readOnly onFocus={e=>e.target.select()} value={link}/>}
        {notices}
        <section className="policy">
          <div><h2>Registration</h2><p>{describe[data.mode]}</p></div>
          <div className="policy-buttons" role="group" aria-label="Registration mode">{(Object.keys(modes) as Mode[]).map(m=><button key={m} aria-pressed={mode===m} disabled={disabled} onClick={()=>{
            if(mode!==m)ask({title:"Change registration?",text:describe[m],button:m==="open"?"Open registration":m==="closed"?"Close registration":"Require approval",body:{op:"mode",choice:m,expected:data.version}})
          }}>{modes[m]}</button>)}</div>
        </section>
        <div className="queue-head"><h2>Members</h2><button className="text" onClick={()=>{warn("");tell("");void refresh()}} disabled={disabled}><RefreshCw size={16} className={loading?"spin":""}/>Refresh</button></div>
        <div className="queue-tools">
          <div className="queue-tabs">{tabs.map(t=><button key={t} aria-pressed={view.tab===t} onClick={()=>{type("");setView({tab:t,term:"",page_no:0})}}>{t==="all"?"All":labels[t]} <span>{data.counts[t]}</span></button>)}</div>
          <form onSubmit={e=>{e.preventDefault();setView({...view,term:draft.trim(),page_no:0})}}>
            <input maxLength={254} placeholder="Search email" aria-label="Search email" value={draft} onChange={e=>type(e.target.value)}/>
            {(draft||view.term)&&<button type="button" aria-label="Clear search" onClick={()=>{type("");setView({...view,term:"",page_no:0})}}><X size={16}/></button>}
            <button aria-label="Search" disabled={disabled}><Search size={18}/></button>
          </form>
        </div>
        {view.term&&<p>Showing matches for “{view.term}”</p>}
        <section className="people" aria-label="Member accounts" aria-busy={loading}>
          {!data.members.length&&<div className="admin-empty"><Users size={30}/><h3>{view.term?"No matching accounts":view.tab==="pending"?"No pending requests":"No accounts here"}</h3>
            <p>{view.term?"Try a different email address.":view.tab==="pending"?"Requests appear here once registration is complete.":"Check another status to see more members."}</p></div>}
          {data.members.map(m=><article key={m.id} className="person-row">
            <div><b>{m.email}</b><p>Registered {date(m.created_at)}</p></div>
            <span className={"tag-"+m.status}>{labels[m.status]}</span>
            <div>
              {m.status==="pending"&&<button disabled={disabled} onClick={()=>decide(m,"declined","Decline")} className="btn outline">Decline</button>}
              {m.status==="approved"?<button disabled={disabled} onClick={()=>decide(m,"suspended","Suspend")} className="btn outline">Suspend</button>:
              <button disabled={disabled} className="btn primary" onClick={()=>decide(m,"approved",m.status==="suspended"?"Restore":"Approve")}><Check size={17}/>{m.status==="suspended"?"Restore":"Approve"}</button>}
            </div>
          </article>)}
        </section>
        {data.total>20&&<div className="page-buttons"><button className="text" disabled={!view.page_no||disabled} onClick={()=>setView({...view,page_no:view.page_no-1})}>Previous</button>Page {view.page_no+1} of {Math.ceil(data.total/20)}<button className="text" disabled={disabled||(view.page_no+1)*20>=data.total} onClick={()=>setView({...view,page_no:view.page_no+1})}>Next</button></div>}
        <p className="owner-hint"><ShieldCheck size={17}/>Only the owner can manage access. Wardrobes stay private. Members check decisions in Drape.</p>
        <details className="activity"><summary>Recent changes</summary>
          {data.events.length?data.events.map((e,i)=><p key={i}><b>{e.email||(e.decision in modes?"Registration":"Removed account")}</b> · {{...labels,...modes}[e.decision]} · {date(e.happened_at)}</p>):<p>No access changes yet.</p>}
        </details>
        {action&&<Confirm action={action} cancel={()=>ask(undefined)} save={save}/>}
      </>}
    </main>
  </div>
}
