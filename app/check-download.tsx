"use client"
import {useEffect,useRef,useState} from "react"

export function CheckDownload(){
  const input=useRef<HTMLInputElement>(null)
  const task=useRef<AbortController|null>(null)
  const [message,report]=useState(""),[problem,warn]=useState(""),[busy,working]=useState(false)
  useEffect(()=>()=>{task.current?.abort()},[])
  async function inspect(file:File){
    const controller=new AbortController()
    task.current=controller
    report("Checking this copy…");warn("");working(true)
    try{
      const {checkExport}=await import("./check-export")
      const s=await checkExport(file,controller.signal)
      if(!controller.signal.aborted)report("Structure checked. "+s.pieces+" active items · "+s.trash+" in Trash · "+s.looks+" looks · "+s.plans+" calendar entries. "+(s.zip?s.photos+" linked photos checked.":"Data only. No image files included."))
    }catch(e){
      if(!controller.signal.aborted){report("");warn(e instanceof Error?e.message:"Unable to check this copy.")}
    }finally{if(!controller.signal.aborted){task.current=null;working(false)}}
  }
  return <>
    <p>Check an existing download on this device. This checks records and linked photo files. Nothing is uploaded, restored or changed.</p>
    <input ref={input} type="file" hidden accept=".json,.zip" onChange={e=>{
      const file=e.target.files?.[0]
      e.target.value=""
      if(file)void inspect(file)
    }}/>
    <button type="button" className="text" onClick={()=>{
      if(!busy){input.current?.click();return}
      task.current?.abort();task.current=null;working(false);report("Check cancelled.")
    }}>{busy?"Cancel check":"Check a downloaded copy"}</button>
    {message&&<p role="status">{message}</p>}
    {problem&&<p className="error" role="alert">{problem}</p>}
  </>
}
