"use client"
import {Component,createContext,useContext,useEffect,useState,type ReactNode,type RefObject} from "react"
import {CircleAlert,Info,LoaderCircle,X} from "lucide-react"

export type SaveIssue={message:string;owner:HTMLDialogElement|null}
export const SaveContext=createContext<{issue?:SaveIssue;dismiss:()=>void;busy:boolean}>({dismiss:()=>{},busy:false})
export function SaveFeedback({dialog}:{dialog?:RefObject<HTMLDialogElement|null>}){
  const {issue,busy,dismiss}=useContext(SaveContext)
  const [delay,show]=useState(false)
  useEffect(()=>{
    if(!busy){show(false);return}
    const id=setTimeout(()=>show(true),450)
    return ()=>clearTimeout(id)
  },[busy])
  if(issue&&(dialog?issue.owner===dialog.current:!issue.owner?.isConnected))return <div className="save-issue" role="alert">
    <CircleAlert size={20}/><div><strong>Save interrupted</strong><p>{issue.message}</p></div>
    <button type="button" className="icon" aria-label="Dismiss save error" onClick={dismiss}><X size={18}/></button>
  </div>
  return busy&&delay?<div className="save-progress" role="status"><LoaderCircle className="spin" size={16}/>Saving changes…</div>:null
}
export function Notice({text}:{text:string}){
  return <div popover="manual" ref={node=>{if(node?.showPopover&&node.isConnected&&!node.matches(":popover-open"))node.showPopover()}} className="toast" role="status"><Info aria-hidden size={18}/>{text}</div>
}
export class Recovery extends Component<{children:ReactNode},{failed:boolean}>{
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){
    if(!this.state.failed)return this.props.children
    return <main className="shell recovery" role="alert"><CircleAlert size={36}/><h1>We couldn’t display this page.</h1>
      <p>Reload to reopen Drape. Unsaved edits and demo outfits may be lost.</p>
      <button className="btn primary" onClick={()=>location.reload()}>Reload page</button>
      <a href="/help">Help and feedback</a>
    </main>
  }
}
