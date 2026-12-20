"use client"
import {useEffect,useState} from "react"
import {BookOpen,Check,CloudCheck,CloudOff,Download,LoaderCircle,LockKeyhole,LogOut,RefreshCw,Shuffle,Smartphone} from "lucide-react"
import {Login} from "./login"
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
function InstallDialog({install}:{install:Install}){
  return <Modal title="Add Drape to your phone" close={()=>install.show(false)}><div className="inset account-panel">
    <h2>Add Drape to your phone</h2><Instructions/>
  </div></Modal>
}

const looks=[
  {name:"Weekend staples",pieces:["olive","khaki","white","shades"],colors:["#596143","#d7c5a9","#f7f7f7","#503931"]},
  {name:"An evening out",pieces:["rose","satin","heel","purse"],colors:["#e6c3c4","#252629","#cba083","#782639"]},
  {name:"Off duty",pieces:["knit","denim","runner","cap"],colors:["#f5e6c9","#557493","#b2b3b0","#242d47"]},
]
export function Welcome({cloud,install}:{cloud:Cloud;install:Install}){
  const [index,select]=useState(0)
  const look=looks[index]
  const pending=!cloud.signIn&&(!cloud.error||cloud.refreshing)
  if(pending)return <div className="auth-check" role="status"><Brand/><span><LoaderCircle className="spin" size={18}/>Opening your wardrobe…</span></div>
  return <div className="signin">
    <div className="signin-head"><Brand/>
      {!install.installed&&<button className="text" onClick={install.install}><Smartphone size={18}/>{install.native?"Install Drape":"Add to phone"}</button>}
    </div>
    <main className="signin-main">
      <div className="signin-copy">
        <h1>Your wardrobe,<br/><em>anywhere.</em></h1>
        <p>Find new outfits in the clothes you own. Save your looks and plan what to wear on any device.</p>
        {cloud.signIn?<Login access={cloud.signIn}/>:
          <><p role="alert">{cloud.error}</p><button className="btn primary" onClick={()=>window.location.reload()}>Reopen Drape</button></>}
        <span><LockKeyhole size={16}/>Your wardrobe is private to your account.</span>
      </div>
      <section aria-label="Sample outfits" className={"signin-look look-"+index}>
        <div className="signin-outfit" key={index} aria-hidden="true">
          {look.pieces.map(piece=><img key={piece} src={"/pieces/"+piece+".webp"} alt=""/>)}
        </div>
        <div className="signin-legend">
          <div aria-live="polite"><strong>{look.name}</strong><div className="dots">{look.colors.map(color=><span key={color} style={{background:color}}/>)}</div></div>
          <button className="btn" onClick={()=>select((index+1)%looks.length)}><Shuffle size={17}/>Next look</button>
        </div>
      </section>
    </main>
    {install.help&&<InstallDialog install={install}/>}
  </div>
}

export function AccountButton({current,cloud,install,guide}:{current:SignedIn;cloud:Cloud;install:Install;guide:()=>void}){
  const [open,setOpen]=useState(false)
  const {account,checked}=current
  const initials=(account.name?.trim().split(/\s+/).slice(0,2).map(n=>Array.from(n)[0]).join("")||Array.from(account.email)[0]||"D").toUpperCase()
  const active=cloud.busy||cloud.refreshing
  const time=new Date(checked).toLocaleTimeString(undefined,{hour:"2-digit",minute:"2-digit",second:"2-digit"})
  const date=new Date(checked).toDateString()===new Date().toDateString()?"":new Date(checked).toLocaleDateString()+" "
  function close(){setOpen(false);install.show(false)}
  return <>
    <button className="account-toggle" aria-label="Account and sync" aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(true)}>
      {initials}<span className={cloud.error?"has-error":""}/>
    </button>
    {open&&<Modal title="Account and sync" close={close}><div className="inset account-panel">
      <h2>Account and sync</h2>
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
      <button className="account-action" onClick={()=>{close();guide()}}><BookOpen size={19}/>Replay the tutorial</button>
      {!install.installed?<button className="account-action" aria-expanded={install.native?undefined:install.help} onClick={install.install}>
        <Download size={19}/>{install.native?"Install Drape":install.help?"Hide installation steps":"Add to home screen"}
      </button>:<span className="account-action"><Check size={18}/>Drape is installed</span>}
      {install.help&&<Instructions/>}
      <button disabled={cloud.busy} className="account-action" onClick={cloud.signOut}><LogOut size={19}/>Sign out</button>
    </div></Modal>}
  </>
}
