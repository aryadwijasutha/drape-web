"use client"
import {useState} from "react"
import {Bookmark,BookmarkCheck} from "lucide-react"
import {updatesAfter,type Release,type TestRecords} from "./schema"

export type Progress={through:string;account:string;beta?:TestRecords|null}
type Change={id:string;undo?:string;busy?:boolean;error?:string;stale?:boolean}

// Opening a checkpoint never marks it read. The owner decides how far
// they have reviewed, including when following a link to an older record.
export function useReview(entries:Release[],initial?:Progress|null){
  const [through,remember]=useState(initial?.through??"")
  const [change,set]=useState<Change>()
  const pending=through?updatesAfter(entries,through):[]
  async function mark(id:string,next:string,undo=true){
    if(!initial||change?.busy||change?.stale||next===through)return
    set({id,busy:true})
    try{
      const r=await fetch("/api/admin/changelog",{
        method:"POST",cache:"no-store",
        headers:{"content-type":"application/json","x-drape":"changelog","x-drape-account":initial.account},
        body:JSON.stringify({previous:through,through:next})
      })
      if(r.status===409||r.status===401||r.status===403){
        set({id,stale:true,error:"Your account or review progress changed. Reload to see the latest."})
        return
      }
      if(!r.ok||(await r.json()).through!==next)throw Error()
      remember(next)
      set({id,undo:undo?through:undefined})
    }catch{set({id,error:"Couldn’t confirm the change. Try again or reload."})}
  }
  function summary(open:(id:string)=>void,showing:string){
    if(initial===null)return <p className="review-unavailable" role="status">History is available. Review progress couldn’t load. <button onClick={()=>location.reload()}>Reload</button></p>
    if(!initial||!through)return null
    return <div className="review-marker">
      <span role="status"><BookmarkCheck size={18}/>Reviewed through #{through}</span>
      {pending.length&&showing===through?<strong>Showing {pending.length} new</strong>:pending.length?<button type="button" onClick={()=>open(through)}>See {pending.length} new {pending.length===1?"checkpoint":"checkpoints"}</button>:
        <strong>Up to date</strong>}
    </div>
  }
  function control(entry:Release){
    if(!initial)return null
    const here=change?.id===entry.id
    const current=through===entry.id
    const ahead=!through||pending.includes(entry)
    const disabled=change?.busy||change?.stale
    return <>
      {current||ahead?<button type="button" className="review-action" disabled={disabled} onClick={()=>mark(entry.id,current?"":entry.id)}>
        <Bookmark size={16}/>{here&&change?.busy?"Saving…":current?"Clear review marker":"Mark through #"+entry.id+" reviewed"}
      </button>:<span className="review-covered"><BookmarkCheck size={16}/>Reviewed</span>}
      {here&&change?.undo!==undefined&&<div className="review-feedback" role="status">
        <span>{through?"Saved through #"+through:"Review marker cleared"}</span>
        <button type="button" onClick={()=>mark(entry.id,change.undo!,false)}>Undo</button>
      </div>}
      {here&&change?.error&&<p className="review-unavailable" role="alert">{change.error} <button onClick={()=>location.reload()}>Reload</button></p>}
    </>
  }
  return {summary,control}
}
