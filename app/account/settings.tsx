"use client"
import {useEffect,useRef,useState,type FormEvent} from "react"
import {ArrowLeft,BadgeCheck,Camera,Check,ChevronRight,KeyRound,Laptop,LogOut,ShieldCheck,UserRound} from "lucide-react"
import {Welcome} from "../account"
import {Brand} from "../brand"
import {useCloud,type Cloud,type SignedIn} from "../cloud"
import {emptyMember,initials,type MemberProfile} from "../member"
import {picture} from "./picture"

export function Settings(){
  const cloud=useCloud()
  if(!cloud.session)return <Welcome cloud={cloud}/>
  return <Details key={cloud.session.account.tag} current={cloud.session} cloud={cloud}/>
}

type Props={current:SignedIn;cloud:Cloud}
type Draft={base:MemberProfile;value:MemberProfile}
const same=(a:MemberProfile,b:MemberProfile)=>a.name===b.name&&a.photo===b.photo&&a.section===b.section

function Details({current,cloud}:Props){
  const saved=current.wardrobe.member??emptyMember
  const {account}=current
  const [draft,setDraft]=useState<Draft>()
  const [loading,setLoading]=useState(false)
  const [securityBusy,lock]=useState(false)
  const [notice,notify]=useState("")
  const [error,fail]=useState("")
  const upload=useRef<HTMLInputElement>(null)
  const value=draft?.value??saved
  const dirty=!same(value,saved)
  const conflict=dirty&&draft&&!same(draft.base,saved)
  const busy=cloud.busy||loading||securityBusy
  useEffect(()=>{
    if(!dirty||cloud.busy)return
    const leave=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue=true}
    window.addEventListener("beforeunload",leave)
    return ()=>window.removeEventListener("beforeunload",leave)
  },[dirty,cloud.busy])

  function edit(change:Partial<MemberProfile>){
    notify("");fail("")
    setDraft({base:draft?.base??saved,value:{...value,...change}})
  }
  function discard(){setDraft(undefined);fail("");notify("")}
  async function choose(file?:File){
    if(!file)return
    setLoading(true);notify("");fail("")
    try{edit({photo:await picture(file)})}
    catch(e){fail(e instanceof Error?e.message:"Choose a different photo.")}
    finally{setLoading(false)}
  }
  async function save(event:FormEvent){
    event.preventDefault()
    if(busy||!dirty||conflict)return
    fail("");notify("")
    try{
      const data=await cloud.save({op:"member",member:{...value,name:value.name.trim()}})
      if(data){setDraft(undefined);notify("Profile saved.")}
    }catch(e){fail(e instanceof Error?e.message:"Couldn’t save changes.")}
  }

  return <div className="prefs">
    <header><div className="prefs-wrap prefs-head">
      <a href="/" aria-label="Drape home"><Brand/></a>
      <a className="text" href="/wardrobe"><ArrowLeft size={18}/>Back to wardrobe</a>
    </div></header>
    <main className="prefs-wrap">
      <h1>Profile &amp; settings</h1>
      {cloud.error&&<div className="warning" role="alert">{cloud.error}<button className="text" onClick={cloud.refresh} disabled={busy||cloud.refreshing}>Refresh</button></div>}
      <div className="prefs-grid">
        <form className="prefs-card" onSubmit={save} aria-label="Profile">
          <h2><UserRound/>Your profile</h2>
          <div className="prefs-photo">
            <div aria-hidden="true">{value.photo?<img src={value.photo} alt=""/>:initials(value.name,account.email)}</div>
            <div>
              <input type="file" accept="image/jpeg,image/png,image/webp" hidden ref={upload} aria-label="Profile picture" onChange={e=>{
                void choose(e.currentTarget.files?.[0]);e.currentTarget.value=""
              }}/>
              <button className="text" type="button" disabled={busy} onClick={()=>upload.current?.click()}><Camera size={17}/>{loading?"Preparing…":value.photo?"Change photo":"Add photo"}</button>
              {value.photo&&<button className="text prefs-remove" type="button" disabled={busy} onClick={()=>edit({photo:undefined})}>Remove</button>}
              <p>JPG, PNG or WebP up to 10 MB.</p>
            </div>
          </div>
          <label>Display name
            <input placeholder="Your name" autoComplete="nickname" name="displayName" maxLength={50} disabled={busy} value={value.name} onChange={e=>edit({name:e.target.value})}/>
          </label>
          <fieldset disabled={busy}>
            <legend>Open my wardrobe in</legend>
            <div className="prefs-options">
              {(["Last used","Men","Women"] as const).map(section=><label key={section}>
                <input type="radio" name="section" value={section} checked={value.section===section} onChange={()=>edit({section})}/>
                <span>{section}</span>
              </label>)}
            </div>
          </fieldset>
          <p>“Last used” remembers the section on this device. Choosing Men or Women sets it for all your devices.</p>
          <div className="prefs-buttons">
            <button className="btn primary" type="submit" disabled={!!conflict||busy||!dirty||cloud.refreshing}>{cloud.busy?"Saving…":"Save changes"}</button>
            {dirty&&<button className="text" type="button" disabled={busy} onClick={discard}>{conflict?"Load latest":"Discard"}</button>}
          </div>
          {conflict&&<p role="alert">Your profile changed elsewhere. Load the latest version before editing again.</p>}
          {error&&<p role="alert">{error}</p>}
          {notice&&<p role="status"><Check size={16}/>{notice}</p>}
        </form>
        <Security current={current} cloud={cloud} disabled={busy} lock={lock} dirty={dirty}/>
      </div>
      <a className="text prefs-support" href="/privacy">Privacy and support<ChevronRight size={16}/></a>
    </main>
  </div>
}

function Security({current,cloud,disabled,lock,dirty}:Props&{disabled:boolean;lock:(b:boolean)=>void;dirty:boolean}){
  const {account}=current
  const [step,choose]=useState<"idle"|"send"|"reset"|"devices">("idle")
  const [working,pending]=useState(false)
  const [error,fail]=useState("")
  const [notice,notify]=useState("")
  function show(next:typeof step){
    choose(next);notify("");fail("")
  }
  async function request(mode:"passwordCode"|"passwordUpdate"|"logoutOthers",data?:FormData){
    if(disabled||working)return
    const change=mode==="passwordUpdate"
    fail("");notify("")
    if(change&&data?.get("password")!==data?.get("confirm")){fail("The passwords don’t match.");return}
    pending(true);lock(true)
    try{
      const body=change?{mode,password:data?.get("password"),token:data?.get("token")}:{mode}
      const response=await fetch("/api/auth",{method:"POST",credentials:"same-origin",
        headers:{"Content-Type":"application/json","X-Drape":"auth","X-Drape-Account":account.tag},body:JSON.stringify(body)})
      const result=await response.json()
      if(!response.ok){fail(result.message||"Try again.");return}
      if(mode==="passwordCode"){
        show("reset");notify("Check your email for the recovery code.")
      }else{
        show("idle")
        notify(change?"Your password has been changed.":"Other devices will need to sign in again when their current access expires.")
      }
    }catch{fail("Couldn’t reach Drape. Check your connection and try again.")}
    finally{pending(false);lock(false)}
  }
  return <section className="prefs-card">
    <h2><ShieldCheck/>Sign-in &amp; security</h2>
    <div className="prefs-email">
      <span><BadgeCheck size={17}/>Verified email</span>
      <b>{account.email}</b>
      <p>{account.admin?"Owner":"Member"} account</p>
    </div>
    {step==="idle"?<>
      <button className="prefs-action" disabled={disabled} onClick={()=>show("send")}><KeyRound/>Change password<ChevronRight/></button>
      <button className="prefs-action" disabled={disabled} onClick={()=>show("devices")}><Laptop/>Sign out other devices<ChevronRight/></button>
      <button className="prefs-action" disabled={disabled||dirty} onClick={cloud.signOut}><LogOut/>Sign out here</button>
      {dirty&&<p>Save or discard your profile changes before signing out.</p>}
    </>:<div className="prefs-confirm">
      <h3>{step==="devices"?"Sign out other devices?":"Change password"}</h3>
      {step==="reset"?<form onSubmit={e=>{e.preventDefault();void request("passwordUpdate",new FormData(e.currentTarget))}}>
        <input hidden readOnly autoComplete="username" name="email" value={account.email}/>
        <label>Recovery code<input required name="token" inputMode="numeric" autoComplete="one-time-code" maxLength={10} pattern="[0-9]{6,10}" disabled={disabled}/></label>
        <label>New password<input required name="password" type="password" minLength={10} maxLength={128} placeholder="At least 10 characters" autoComplete="new-password" disabled={disabled}/></label>
        <label>Confirm password<input required name="confirm" type="password" minLength={10} maxLength={128} autoComplete="new-password" disabled={disabled}/></label>
        <div className="prefs-buttons">
          <button className="btn primary" disabled={disabled}>Update password</button>
          <button type="button" className="text" disabled={disabled} onClick={()=>show("idle")}>Cancel</button>
        </div>
        <button type="button" className="text" disabled={disabled} onClick={()=>request("passwordCode")}>Resend code</button>
      </form>:<>
        <p>{step==="devices"?"Stay signed in here. Other devices may remain connected until their current access expires.":"We’ll send a one-time code to your verified email before you set a new password."}</p>
        <div className="prefs-buttons">
          <button className="btn primary" disabled={disabled} onClick={()=>request(step==="devices"?"logoutOthers":"passwordCode")}>{step==="devices"?"Sign out others":"Send code"}</button>
          <button className="text" disabled={disabled} onClick={()=>show("idle")}>Cancel</button>
        </div>
      </>}
    </div>}
    {error&&<p role="alert">{error}</p>}
    {(working||notice)&&<p role="status">{working?"Please wait…":notice}</p>}
  </section>
}
