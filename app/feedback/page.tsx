"use client"
import {useState} from "react"
import {Guide} from "../guide-shell"
export default function Feedback(){
 const [note,edit]=useState("")
 const [result,report]=useState("")
 async function share(){
   try{
     if(navigator.share){await navigator.share({title:"Drape feedback",text:note.trim()});report("Shared.")}
     else{await navigator.clipboard.writeText(note.trim());report("Copied. Paste it into your conversation with the site owner.")}
   }catch(e){report(e instanceof Error&&e.name==="AbortError"?"Sharing cancelled.":"Select and copy your message to share it manually.")}
 }
 return <Guide title="Feedback" intro="Describe what you tried, what happened and which device you used. Please leave out photos, email addresses and login details.">
   <label className="feedback">Your message<textarea maxLength={1200} value={note} onChange={e=>{edit(e.target.value);report("")}} placeholder="I was trying to…"/></label>
   <button className="btn dark" disabled={!note.trim()} onClick={share}>Share or copy feedback</button>
   <p role="status">{result||"Choose the person who invited you when sharing. Drape doesn’t store or automatically send this text."}</p>
 </Guide>
}
