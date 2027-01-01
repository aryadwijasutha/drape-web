"use client"
import {useEffect,useState} from "react"
import {PhotoDetails} from "./photo-details"
import {WardrobeDownload} from "./wardrobe-download"
import {SyncDetails} from "./sync-details"
import {BookOpen,Check,CloudCheck,CloudOff,Download,LoaderCircle,LockKeyhole,LogOut,RefreshCw} from "lucide-react"
import {initialsOf,nameFor} from "./preferences"
import {UserRoundPen,House,Clock3, ShieldCheck, ShieldX, KeyRound} from "lucide-react"
import {Brand,Modal} from "./ui"
import type {Cloud,SignedIn} from "./cloud"

type Prompt=Event & {prompt:()=>Promise<{outcome:string}>}
export function useInstall(){
  const [prompt,save]=useState<Prompt>()
  const [installed,done]=useState(false)
  const [help,show]=useState(false)
  useEffect(()=>{
    const media=window.matchMedia("(display-mode: standalone)")
    const standalone=()=>done(media.matches||!!(navigator as Navigator&{standalone?:boolean}).standalone)
    function available(e:Event){e.preventDefault();save(e as Prompt)}
    function installed(){done(true);save(undefined);show(false)}
    standalone()
    window.addEventListener("beforeinstallprompt",available)
    window.addEventListener("appinstalled",installed)
    media.addEventListener?.("change",standalone)
    return ()=>{
      window.removeEventListener("beforeinstallprompt",available)
      window.removeEventListener("appinstalled",installed)
      media.removeEventListener?.("change",standalone)
    }
  },[])
  async function install(){
    if(!prompt){show(!help);return}
    save(undefined)
    try{const choice=await prompt.prompt();if(choice?.outcome==="accepted")done(true)}
    catch{show(true)}
  }
  return {installed,install,help,show,native:!!prompt}
}
export type Install=ReturnType<typeof useInstall>

function Instructions(){
  return <div className="drape-guide">
    <p><strong>iPhone or iPad</strong>Open Drape in Safari. Tap Share, then Add to Home Screen. Turn on Open as Web App if shown, then tap Add.</p>
    <p><strong>Android</strong>Open Drape in Chrome. Tap ⋮ and choose Install and create shortcut or Add to Home screen. Choose Install if available.</p>
    <p>Sign in with the same account on each device. Drape uses an internet connection to load and save your wardrobe.</p>
  </div>
}
const states:Record<string,[string,string]>={
  pending:["Your request is in","Your request is waiting for the Drape owner’s approval. Check your status here or sign in again later."],
  suspended:["Access paused","The Drape owner has paused access to this account. Your wardrobe has not been deleted."],
  declined:["Request declined","The Drape owner didn’t approve your request. If you think this was a mistake, contact the person who shared the link."],
  inactive:["Registration paused","New requests are closed. Sign out and try signing in again when the owner reopens registration."]
}
export function Welcome({cloud}:{cloud:Cloud}){
  const state=states[cloud.signIn]
  const Icon=cloud.signIn==="pending"?Clock3:state?ShieldX:KeyRound
  useEffect(()=>{
    if(cloud.signIn!=="pending")return
    const timer=setInterval(()=>{if(!document.hidden)void cloud.refresh()},45000)
    return ()=>clearInterval(timer)
  },[cloud.signIn,cloud.refresh])
  if(!state&&!cloud.error)return <div className="auth-check" role="status"><Brand/><span><LoaderCircle className="spin" size={18}/>Opening your wardrobe…</span></div>
  return <main className="waiting-page">
    <Brand/><div><Icon size={33}/></div>
    <h1>{state?.[0]||"Couldn’t connect"}</h1>
    {state&&<p>{state[1]}</p>}
    {cloud.error&&<p role="alert">{cloud.error}</p>}
    <button className="btn primary" disabled={cloud.refreshing} onClick={cloud.refresh}><RefreshCw size={18} className={cloud.refreshing?"spin":""}/>Check status</button>
    <button className="text" disabled={cloud.busy} onClick={cloud.signOut}>Sign out</button>
  </main>
}

export function AccountButton({current,cloud,open,show}:{current:SignedIn;cloud:Cloud;open:boolean;show:()=>void}){
  const name=nameFor(current.account,current.wardrobe.settings?.displayName)
  return <button className="account-toggle" aria-label="Settings and account" title={"Settings · "+name} aria-haspopup="dialog" aria-expanded={open} onClick={show}>
    {current.wardrobe.member?.photo?<img src={current.wardrobe.member.photo} alt=""/>:initialsOf(name)}<span className={cloud.error?"has-error":""}/>
  </button>
}
export function AccountDetails({current,cloud,install,guide,dirty}:{current:SignedIn;cloud:Cloud;install:Install;guide:()=>void;dirty:boolean}){
  const {account,checked}=current
  const initials=initialsOf(nameFor(account))
  const active=cloud.busy||cloud.refreshing
  const time=new Date(checked).toLocaleTimeString(undefined,{hour:"2-digit",minute:"2-digit",second:"2-digit"})
  const date=new Date(checked).toDateString()===new Date().toDateString()?"":new Date(checked).toLocaleDateString()+" "
  return <div className="account-panel">
      <div className="account-id"><strong aria-hidden="true">{initials}</strong><div>
        <b>{account.name||"Signed in with email"}</b>
        <span>{account.email}</span>
      </div></div>
      <div className={"account-status"+(cloud.error?" has-error":"")}>
        {active?<LoaderCircle className="spin" size={21}/>:cloud.error?<CloudOff size={21}/>:<CloudCheck size={21}/>}
        <div role="status">
          <b>{cloud.busy?"Saving…":cloud.refreshing?"Refreshing…":cloud.error?"Sync interrupted":"Wardrobe synced"}</b>
          <p>{cloud.error||"Last synced "+date+time}</p>
        </div>
        <button className="text" disabled={active} onClick={cloud.refresh}><RefreshCw size={16}/>Refresh</button>
      </div>
      <p className="account-note">Sign in with this account on another device to see your clothes, saved looks and calendar. Drape checks for updates when you return. Your fitting photo stays in this tab.</p>
      <WardrobeDownload key={account.tag} account={account.tag} disabled={active||dirty}/>
      <PhotoDetails key={account.tag+current.wardrobe.revision} current={current} disabled={active}/>
      <SyncDetails list={cloud.samples} reset={cloud.clearSamples}/>
      <button className="account-action" disabled={dirty||active} onClick={guide}><BookOpen size={19}/>Replay the tutorial</button>
      {!install.installed?<button className="account-action" aria-expanded={install.native?undefined:install.help} onClick={install.install}>
        <Download size={19}/>{install.native?"Install Drape":install.help?"Hide installation steps":"Add to home screen"}
      </button>:<span className="account-action"><Check size={18}/>Drape is installed</span>}
      {install.help&&<Instructions/>}
      <a className="account-action" target="_blank" rel="noopener noreferrer" href="/account"><UserRoundPen size={19}/>Profile photo &amp; security</a>
      {account.admin&&<a className="account-action" target="_blank" rel="noopener noreferrer" href="/admin"><ShieldCheck size={19}/>Admin dashboard</a>}
      <a className="account-action" href="/privacy" target="_blank" rel="noopener noreferrer"><LockKeyhole size={19}/>Privacy &amp; data</a>
      <a className="account-action" href="/help" target="_blank" rel="noopener noreferrer"><BookOpen size={19}/>Help &amp; feedback</a>
      {dirty&&<p className="hint">Save or discard your edits before signing out or replaying the tutorial.</p>}
      <button className="account-action" disabled={cloud.busy||dirty} onClick={cloud.signOut}><LogOut size={19}/>Sign out</button>
    </div>
}
