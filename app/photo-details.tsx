"use client"
import {useEffect,useRef,useState} from "react"
import {HardDrive,ChevronDown} from "lucide-react"
import {byteSize} from "./sync-metrics"
import {transferTotals,type PhotoTotals} from "./photo-space"
import type {SignedIn} from "./cloud"

export function PhotoDetails({current,disabled}:{current:SignedIn;disabled:boolean}){
  const [totals,report]=useState<PhotoTotals&{tab:ReturnType<typeof transferTotals>}>()
  const [error,warn]=useState("")
  const [busy,working]=useState(false)
  const task=useRef<AbortController|null>(null)
  useEffect(()=>()=>{task.current?.abort()},[])
  async function check(){
    if(disabled||task.current)return
    const controller=new AbortController()
    task.current=controller
    working(true);warn("");report(undefined)
    try{
      const response=await fetch("/api/wardrobe?space=1",{cache:"no-store",credentials:"same-origin",signal:controller.signal,
        headers:{"X-Drape":"space","X-Drape-Account":current.account.tag,"X-Drape-Revision":String(current.wardrobe.revision)}})
      if(controller.signal.aborted)return
      if(response.status===409){warn("Your wardrobe changed. Refresh before checking again.");return}
      if(!response.ok)throw Error()
      const data=await response.json() as PhotoTotals
      if(![data.files,data.bytes,data.linked,data.missing,data.other].every(n=>Number.isSafeInteger(n)&&n>=0))throw Error()
      const tab=transferTotals(current.wardrobe,location.origin,(performance.getEntriesByType?.("resource")??[]) as PerformanceResourceTiming[])
      if(!controller.signal.aborted)report({...data,tab})
    }catch{if(!controller.signal.aborted)warn("Couldn’t check storage. Refresh your account and try again.")}
    finally{if(!controller.signal.aborted){task.current=null;working(false)}}
  }
  return <details className="sync-info">
    <summary><HardDrive size={19}/>Photo storage<ChevronDown size={18}/></summary>
    <p>Check saved garment photos, including back views, shopping items and Trash. This reads file sizes without downloading your photos.</p>
    <button className="text" type="button" disabled={disabled||busy} onClick={check}>{busy?"Checking…":totals?"Check again":"Check photo storage"}</button>
    {error&&<p className="error" role="alert">{error}</p>}
    {totals&&<div role="status">
      <dl>
        <div><dt>Stored photos</dt><dd>{totals.files} · {byteSize(totals.bytes)}</dd></div>
        <div><dt>Linked photos found</dt><dd>{totals.linked}</dd></div>
        <div><dt>Missing photos</dt><dd>{totals.missing}</dd></div>
        <div><dt>Other stored files</dt><dd>{totals.other}</dd></div>
        <div><dt>Recent image requests</dt><dd>{totals.tab.reads} · {totals.tab.distinct} distinct</dd></div>
        <div><dt>Transfer recorded</dt><dd>{byteSize(totals.tab.bytes)}</dd></div>
      </dl>
      {!!totals.missing&&<p>Some saved images are missing. Keep any older backup and contact the site owner before replacing it.</p>}
      {!!totals.other&&<p>Other files may include pending uploads or cleanup. Checking storage leaves them in place.</p>}
      <p>Transfers cover recent image requests in this tab. Browser timing history can be incomplete. {totals.tab.unknown?totals.tab.unknown+" cached or unreported.":""}</p>
    </div>}
  </details>
}
