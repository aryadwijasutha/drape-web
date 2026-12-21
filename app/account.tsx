"use client"
import {useEffect,useState} from "react"
import {BookOpen,Check,CloudCheck,CloudOff,Download,LoaderCircle,LockKeyhole,LogOut,RefreshCw} from "lucide-react"
import {initials} from "./member"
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
  pending:["Your request is in","Your email is verified. The Drape owner will review your request. You can close this page and sign in later to check your status."],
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

export function AccountButton({current,cloud,install,guide}:{current:SignedIn;cloud:Cloud;install:Install;guide:()=>void}){
  const [open,setOpen]=useState(false)
  const {account,checked}=current
  const photo=current.wardrobe.member?.photo
  const badge=photo?<img src={photo} alt=""/>:initials(account.name,account.email)
  const active=cloud.busy||cloud.refreshing
  const time=new Date(checked).toLocaleTimeString(undefined,{hour:"2-digit",minute:"2-digit",second:"2-digit"})
  const date=new Date(checked).toDateString()===new Date().toDateString()?"":new Date(checked).toLocaleDateString()+" "
  function close(){setOpen(false);install.show(false)}
  return <>
    <button className="account-toggle" aria-label="Account and sync" aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(true)}>
      {badge}<span className={cloud.error?"has-error":""}/>
    </button>
    {open&&<Modal title="Account and sync" close={close}><div className="inset account-panel">
      <h2>Account and sync</h2>
      <div className="account-id"><strong aria-hidden="true">{badge}</strong><div>
        <b>{account.name||"Signed in with email"}</b>
        <span>{account.email}</span>
      </div></div>
      <a className="account-action account-settings" href="/account"><UserRoundPen size={19}/>Profile &amp; settings</a>
      <div className={"account-status"+(cloud.error?" has-error":"")}>
        {active?<LoaderCircle className="spin" size={21}/>:cloud.error?<CloudOff size={21}/>:<CloudCheck size={21}/>}
        <div role="status">
          <b>{cloud.busy?"Saving…":cloud.refreshing?"Refreshing…":cloud.error?"Sync interrupted":"Wardrobe synced"}</b>
          <p>{cloud.error||"Last synced "+date+time}</p>
        </div>
        <button className="text" disabled={active} onClick={cloud.refresh}><RefreshCw size={16}/>Refresh</button>
      </div>
      <p className="account-note">Sign in with this account on another device to see your clothes, saved looks and calendar. Drape checks for updates when you return. Your fitting photo stays in this tab.</p>
      <a className="account-action" href="/"><House size={19}/>Drape home</a>
      {account.admin&&<a className="account-action" href="/admin"><ShieldCheck size={19}/>Admin</a>}
      <a className="account-action" href="/privacy"><LockKeyhole size={19}/>Privacy and support</a>
      <button className="account-action" onClick={()=>{close();guide()}}><BookOpen size={19}/>Replay the tutorial</button>
      {!install.installed?<button className="account-action" aria-expanded={install.native?undefined:install.help} onClick={install.install}>
        <Download size={19}/>{install.native?"Install Drape":install.help?"Hide installation steps":"Add to home screen"}
      </button>:<span className="account-action"><Check size={18}/>Drape is installed</span>}
      {install.help&&<Instructions/>}
      <button disabled={cloud.busy} className="account-action" onClick={cloud.signOut}><LogOut size={19}/>Sign out</button>
    </div></Modal>}
  </>
}
