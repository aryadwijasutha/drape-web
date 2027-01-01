"use client"
import {createContext,useCallback,useContext,useEffect,useId,useLayoutEffect,useMemo,useRef,useState,type ReactNode} from "react"
import {createPortal} from "react-dom"
import {tourPlacement} from "./tour-placement"
import {Check,CircleHelp,X} from "lucide-react"
import {guideFlags,guides,type Guide,type Topic} from "./section-guides"

const memory=new Map<string,string>()
function flags(account:string){
  let storage:Storage|undefined
  try{storage=window.localStorage}catch{/* Browsing with storage blocked. */}
  return guideFlags(account,storage,memory)
}
export function sawOverview(account:string){flags(account).seen("overview")}

type Session={account:string;section?:Topic;choose:(topic?:Topic)=>void}
const SessionContext=createContext<Session|undefined>(undefined)

export function TourScope({account,children}:{account:string;children:ReactNode}){
  const [section,choose]=useState<Topic>()
  const session=useMemo(()=>({account,section,choose}),[account,section])
  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>
}

// Panels such as Try sizes take over the same header button while open.
// The parent screen stays mounted, including all unsaved edits.
export function usePageTour(topic:Topic){
  const choose=useContext(SessionContext)?.choose
  useLayoutEffect(()=>{
    choose?.(topic)
    return ()=>choose?.(undefined)
  },[topic,choose])
}
export function HeaderTour({topic}:{topic:Topic}){
  const session=useContext(SessionContext)
  return <TourButton topic={session?.section??topic}/>
}

type Place="header"|"dialog"|"inline"
export function TourButton({topic,place="header"}:{topic:Topic;place?:Place}){
  const session=useContext(SessionContext)
  if(!session)return null
  return <Walkthrough key={session.account+"."+topic} topic={topic} account={session.account} place={place}/>
}

function Walkthrough({topic,account,place}:{topic:Topic;account:string;place:Place}){
  const guide:Guide=guides[topic]
  const id=useId()
  const button=useRef<HTMLButtonElement>(null)
  const card=useRef<HTMLElement>(null)
  const [parent,show]=useState<HTMLElement>()
  const [step,go]=useState(0)
  const [automatic,enable]=useState(true)
  const manual=useRef(false)
  const [title,detail,selector]=guide.steps[step]
  const last=step===guide.steps.length-1

  const open=useCallback((user:boolean)=>{
    const el=button.current
    if(!el||!el.isConnected)return
    const host=el.closest("dialog")
    const prefs=flags(account)
    if(!user){
      if(!prefs.first(topic)||document.hidden)return
      // Do not consume a first visit behind a welcome, confirmation or
      // deep-linked editor. In a dialog, prefer its own guide over the page.
      if((host?!host.open||host.querySelector("dialog[open]"):document.querySelector("dialog[open]")))return
      if(document.querySelector(".walk-card"))return
    }
    document.dispatchEvent(new Event("drape:open-guide"))
    manual.current=user
    enable(prefs.automatic())
    go(0)
    show(host??document.body)
    prefs.seen(topic)
  },[account,topic])

  useEffect(()=>{
    const el=button.current
    if(!el||!flags(account).first(topic))return
    // Wait for navigation and native dialog focus to settle. Inline tools
    // such as Flat lay should introduce themselves only when visible.
    let timer:number
    let observer:IntersectionObserver|undefined
    function schedule(){
      clearTimeout(timer)
      timer=window.setTimeout(()=>open(false),200)
    }
    if(place==="inline"&&typeof IntersectionObserver!=="undefined"){
      observer=new IntersectionObserver(([entry])=>{
        clearTimeout(timer)
        if(entry?.isIntersecting)schedule()
      })
      observer.observe(el)
    }else schedule()
    document.addEventListener("visibilitychange",schedule)
    return ()=>{
      clearTimeout(timer)
      observer?.disconnect()
      document.removeEventListener("visibilitychange",schedule)
    }
  },[account,topic,place,open])

  const close=useCallback((restore:boolean)=>{
    if(restore)button.current?.focus({preventScroll:true})
    show(undefined)
  },[])

  useLayoutEffect(()=>{
    if(!parent)return
    // A top-layer popover can extend beyond the scrolling editor that
    // owns it. Its DOM stays inside that dialog for keyboard access.
    const panel=card.current
    if(panel?.showPopover&&panel.isConnected)panel.showPopover()
    if(manual.current)panel?.focus({preventScroll:true})
    function outside(e:Event){
      if(e.target instanceof Node&&!card.current?.contains(e.target)&&!button.current?.contains(e.target))close(false)
    }
    function escape(e:KeyboardEvent){
      if(e.key!=="Escape")return
      // Escape dismisses only the guide, never the editor beneath it.
      e.preventDefault();e.stopPropagation()
      close(!!card.current?.contains(document.activeElement))
    }
    const dismiss=()=>close(false)
    document.addEventListener("drape:open-guide",dismiss)
    document.addEventListener("pointerdown",outside,true)
    document.addEventListener("focusin",outside,true)
    document.addEventListener("keydown",escape,true)
    return ()=>{
      if(panel?.hidePopover&&panel.isConnected)panel.hidePopover()
      document.removeEventListener("drape:open-guide",dismiss)
      document.removeEventListener("pointerdown",outside,true)
      document.removeEventListener("focusin",outside,true)
      document.removeEventListener("keydown",escape,true)
    }
  },[parent,close])

  useLayoutEffect(()=>{
    const panel=card.current,trigger=button.current
    if(!parent||!panel||!trigger)return
    panel.scrollTop=0
    let target:HTMLElement|undefined
    let frame=0
    function placeCard(){
      const viewport=window.visualViewport
      const width=Math.min(document.documentElement.clientWidth,viewport?.width??Infinity)
      const mobileNav=width<=690&&parent===document.body?document.querySelector(".member-bar .main-links"):null
      const height=Math.min(document.documentElement.clientHeight,viewport?.height??Infinity)-(mobileNav?.getBoundingClientRect().height??0)
      panel!.style.width=Math.min(370,width-24)+"px"
      panel!.style.maxHeight=Math.max(1,height-24)+"px"
      const next=selector?Array.from(parent!.querySelectorAll<HTMLElement>(selector)).find(node=>{
        const r=node.getBoundingClientRect()
        return r.width>0&&r.height>0&&r.top<height&&r.bottom>0&&r.left<width&&r.right>0
      }):undefined
      if(next!==target){
        target?.removeAttribute("data-tour-focus")
        target=next
        target?.setAttribute("data-tour-focus","")
      }
      const rect=tourPlacement({width,height},{width:panel!.offsetWidth,height:panel!.offsetHeight},
        trigger!.getBoundingClientRect(),target?.getBoundingClientRect())
      panel!.style.left=rect.x+"px"
      panel!.style.top=rect.y+"px"
      panel!.style.maxHeight=rect.height+"px"
    }
    function update(){
      cancelAnimationFrame(frame)
      frame=requestAnimationFrame(placeCard)
    }
    placeCard()
    window.visualViewport?.addEventListener("resize",update)
    window.addEventListener("resize",update)
    window.addEventListener("scroll",update,true)
    return ()=>{
      cancelAnimationFrame(frame)
      window.visualViewport?.removeEventListener("resize",update)
      window.removeEventListener("resize",update)
      window.removeEventListener("scroll",update,true)
      target?.removeAttribute("data-tour-focus")
    }
  },[parent,step,selector])

  const label="Replay "+guide.name+" tutorial"
  return <>
    <button type="button" className={"tour-trigger tour-"+place} ref={button} title={label} aria-label={label}
      aria-expanded={!!parent} aria-controls={parent?id:undefined} onClick={()=>parent?close(true):open(true)}>
      <CircleHelp aria-hidden="true" size={23}/>
    </button>
    {parent&&createPortal(<section popover="manual" className="walk-card" ref={card} tabIndex={-1} id={id} aria-label={guide.name+" tutorial"}>
      <div className="walk-heading">
        <strong>{guide.name}</strong>
        <span>{step+1} of {guide.steps.length}</span>
        <button type="button" aria-label="Close tutorial" onClick={()=>close(true)}><X aria-hidden size={18}/></button>
      </div>
      <div className="walk-progress" aria-hidden="true">{guide.steps.map(([label],i)=><i key={label} data-filled={i<=step}/>)}</div>
      <div aria-live="polite" aria-atomic="true">
        <h3>{title}</h3>
        <p>{detail}</p>
      </div>
      <div className="walk-actions">
        {step===0?<button type="button" onClick={()=>close(true)}>Skip</button>:
          <button type="button" onClick={()=>go(step-1)}>Back</button>}
        <button type="button" className="walk-next" onClick={()=>last?close(true):go(step+1)}>
          {last?<><Check size={16} aria-hidden/>Done</>:"Next"}
        </button>
      </div>
      {step===0&&<label className="walk-preference">
        <input type="checkbox" checked={automatic} onChange={e=>{const on=e.currentTarget.checked;flags(account).enable(on);enable(on)}}/>
        Show tutorials on first visit
      </label>}
    </section>,parent)}
  </>
}
