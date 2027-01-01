"use client"
import {CheckDownload} from "./check-download"
import {useEffect,useRef,useState} from "react"
import {Archive,ChevronDown,Download} from "lucide-react"

export function WardrobeDownload({account,disabled}:{account:string;disabled:boolean}){
  const [photos,include]=useState(false)
  const [status,setStatus]=useState("")
  const [problem,warn]=useState("")
  const [working,wait]=useState(false)
  const task=useRef<AbortController|null>(null)
  useEffect(()=>()=>{task.current?.abort();task.current=null},[account])
  function cancel(){
    task.current?.abort()
    task.current=null;wait(false);setStatus("Download cancelled.")
  }
  async function prepare(){
    if(disabled||task.current)return
    const controller=new AbortController()
    task.current=controller
    wait(true);warn("");setStatus("Preparing a private copy…")
    try{
      const {exportWardrobe}=await import("./wardrobe-export")
      const result=await exportWardrobe(account,photos,controller.signal,text=>{
        if(task.current===controller)setStatus(text)
      })
      if(task.current!==controller)return
      const a=document.createElement("a")
      a.href=URL.createObjectURL(result.blob)
      a.download=result.name
      document.body.appendChild(a)
      try{a.click()}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
      setStatus("Download requested. Look for "+result.name+" in your downloads.")
    }catch(e){
      if(task.current!==controller)return
      setStatus("")
      warn(e instanceof Error&&e.name==="ExportProblem"?e.message:"Couldn’t finish the download. Try again or download data without photos.")
    }finally{
      if(task.current===controller){task.current=null;wait(false)}
    }
  }
  return <details className="sync-info wardrobe-download">
    <summary><Archive size={19}/>Download my wardrobe<ChevronDown size={18}/></summary>
    <p>Download a private copy of your saved items, Trash, profile, measurements, looks, trips and calendar. It includes any face details saved on your avatar. Store the file somewhere private.</p>
    <label><input type="checkbox" checked={photos} disabled={working} onChange={e=>{include(e.target.checked);warn("");setStatus("")}}/> Include garment photos</label>
    <p>{photos?"Get a ZIP with your data and saved front and back images. The browser limit is 200 MB. Keep this panel open while it prepares.":"Get a JSON file with your data and photo references. Garment image files are excluded."} Drape can’t import this file automatically.</p>
    <div>
      <button className="btn outline" type="button" disabled={disabled||working} onClick={()=>void prepare()}><Download size={17}/>{photos?"Download ZIP":"Download JSON"}</button>
      {working&&<button className="text" type="button" onClick={cancel}>Cancel</button>}
    </div>
    <p role="status">{status}</p>
    {problem&&<p className="error" role="alert">{problem}</p>}
    <CheckDownload/>
  </details>
}
