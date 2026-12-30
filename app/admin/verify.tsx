"use client"
import {useState} from "react"
import {ShieldCheck} from "lucide-react"

export type Factor={id:string;name:string}
type Setup={id:string;secret:string;qr:string}
export function OwnerCheck({factors,send,ready}:{factors:Factor[];send:(body:object)=>Promise<Response>;ready:()=>void}){
  const [selected,select]=useState(factors[0]?.id)
  const [setup,setSetup]=useState<Setup>()
  const [busy,setBusy]=useState(false)
  const [error,fail]=useState("")
  const [code,enter]=useState("")
  async function submit(enroll:boolean){
    if(busy)return
    fail("");setBusy(true)
    try{
      const result=await send(enroll?{op:"enroll"}:{op:"verify",factorId:setup?.id||selected,code})
      const data=await result.json()
      if(data.ok){ready();return}
      if(!result.ok){fail(data.message||"Reload this page and sign in as the owner.");return}
      if(enroll&&data.secret)setSetup(data)
    }catch{fail("Connection interrupted. Reload to check your session.")}
    finally{enter("");setBusy(false)}
  }
  return <section className="verify-owner">
    <span><ShieldCheck size={26}/></span>
    <h1>{factors.length?"Verify your sign-in":"Protect your admin page"}</h1>
    {factors.length?<p>Enter the six-digit code from your authenticator app to view members and usage.</p>:
      !setup?<><p>Set up a second step for owner access. You’ll need an authenticator app that generates six-digit codes. Keep a secure backup before you continue.</p>
      <button className="btn primary" disabled={busy} onClick={()=>submit(true)}>{busy?"Preparing…":"Set up authenticator"}</button></>:
      <><p>Scan this code in your authenticator app, then enter the code it generates. Keep the setup key private.</p>
      <img src={setup.qr} alt="Scan to set up the Drape owner authenticator"/>
      <details><summary>Enter a setup key instead</summary><code>{setup.secret}</code></details></>}
    {(!!factors.length||setup)&&<form onSubmit={e=>{e.preventDefault();void submit(false)}}>
      {factors.length>1&&<label>Authenticator<select onChange={e=>select(e.target.value)} value={selected}>{factors.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select></label>}
      <label>Authenticator code<input inputMode="numeric" autoComplete="one-time-code" required maxLength={6} pattern="[0-9]{6}" value={code} placeholder="000000" onChange={e=>enter(e.target.value.replace(/[^0-9]/g,""))}/></label>
      <button className="btn primary" disabled={busy||code.length!==6}>{busy?"Checking…":"Verify and continue"}</button>
    </form>}
    {error&&<p role="alert" className="panel-error">{error}</p>}
    <a className="text" href="/wardrobe">Back to wardrobe</a>
  </section>
}
