"use client"
import {fabricNames} from "./cloth-response"
import {RecentlyAdded} from "./added-piece"
import {WhyPass} from "./why-pass"
import {WardrobeTools,type Cleanup} from "./wardrobe-tools"
import {Trash2,FolderCog,ScanLine,Images,Link2,Camera,ScanSearch,Sun,History,ThumbsUp,Star} from "lucide-react"
import {Settings,Laundry} from "./settings"
import {baseSettings,withLaundry,initialSource,sources,type SettingsChange} from "./preferences"
import {saveGraphics,type Mode as Quality} from "./graphics"
import {useRoomExit} from "./leave-room"
import {menuHelp} from "./help/topics"
import {BookOpen} from "lucide-react"
import {findTools,type Shortcut} from "./tool-search"
import {Settings as Gear,WashingMachine,Scissors,Ruler,UserRoundPen,Search} from "lucide-react"
import {availableForMatching} from "./catalog"
import {useEffect,useMemo,useState,useRef} from "react"
import {SaveContext,SaveFeedback,Notice,type SaveIssue} from "./feedback-ui"
import {changeFor,supportsBack,type BackEdit} from "./back-panel"
import {PanelSummary} from "./panel-editor"
import {quickFinish} from "./finish"
import {BulkAdd} from "./bulk"
import {catalogSamples,visibleSamples,matchesCollection} from "./catalog"
import {Tutorial} from "./tutorial"
import {TourScope,HeaderTour,sawOverview} from "./section-tour"
import {destinations,matching} from "./section-guides"
import {useCloud,type Cloud,type SignedIn} from "./cloud"
import {AccountButton,Welcome,useInstall,type Install} from "./account"
import {Calendar} from "./calendar"
import {describeRemoval,type Removal} from "./calendar-actions"
import {Shopping} from "./shopping"
import {Stars,Favorite} from "./favorites"
import {StyleEditor,LockEditor,FitNote,ItemHistory,Pairings} from "./insights"
import {type Climate,prettyDay} from "./personal"
import {type Mode,preferences,neglected} from "./advisor"
import {TasteDeck,Comparison,ClimatePicker} from "./stylist"
import {Trip} from "./trip"
import type {TripSetup} from "./travel"
import {LayoutGrid,ChevronDown,Luggage,House,CalendarDays,ShoppingBag,LockKeyhole,SlidersHorizontal,ChartPie,PersonStanding,ArrowLeftRight, Plus, Shirt, Heart, Sparkles, Shuffle, Pencil, Info, X, ChevronRight, CirclePause, CirclePlay, RotateCcw} from "lucide-react"
import {Brand, Rays, LookCard, Collection, EditItem, Modal, Menu, PieceImage, ItemTile, Flatlay, Match} from "./ui"
import {type Saved, type Piece, type Focus, all, keyOf, occasions, sampleSet, sectionOf, type Section, palette} from "./catalog"
import {rank,restore,type Look} from "./style"

import {Overview} from "./overview"
import {SizeDetails} from "./size-ui"
import {ExportArt} from "./art"
import {Room,Designs} from "./room"
import {defaults,resolve,wear,fresh,cleanStyle,type Draft,type CustomLook} from "./closet"
type Dialog = {kind:"tools";start:"manage"|"review"|"bin"|"examples";testing?:boolean;pieces?:Piece[]}|{kind:"settings"}|{kind:"laundry"}|{kind:"bulk";target:Section;files:File[];worn:boolean}|{kind:"look",look:Look,index:number}|{kind:"pick"}|{kind:"taste"}|{kind:"piece",piece:Piece}|{kind:"edit",piece?:Piece;entry?:"link"|"worn"}|{kind:"method"}|{kind:"compare"}
const pages=["Mix & Match","Wardrobe","Saved","Dressing Room","Overview","Calendar","Shopping"] as const
type Source=typeof sources[number]
type Page=typeof pages[number]
const tabs=[Sparkles,Shirt,Heart,PersonStanding,ChartPie,CalendarDays,ShoppingBag]
const mine=sources[1],demo=sources[0],mix=sources[2]
function countInTrash(n:number){return n+(n===1?" item":" items")+" in Trash"}
function minimal(look:Look):Saved {return {ids:look.ids,occasion:look.occasion,title:look.title}}

const prefKey=(key:string,section:Section)=>key+"."+section
function preferredSource(key:string,section:Section,pieces:Piece[],start=baseSettings.start){
  let last=null
  try{last=localStorage.getItem(prefKey(key,section))}catch{}
  return initialSource(start,last,pieces)
}
function needs(pieces:Piece[]){
  const active=pieces.filter(p=>availableForMatching(p))
  const missing=["Tops","Bottoms"].filter(g=>!active.some(p=>p.group===g))
  if(!missing.length)return ""
  if(active.some(p=>p.group==="One-pieces"))return active.some(p=>["Shoes","Accessories","Layers"].includes(p.group))?"":"shoes, a layer or an accessory"
  return missing.length===2?"a top and a bottom":missing[0]==="Tops"?"a top":"a bottom"
}

type StartTab="Body"|"Hair"|"Measurements"
function Navigation({page,navigate,run,laundry,shelf}:{page:Page;navigate:(p:Page)=>void;run:(name:Shortcut)=>void;laundry:boolean;shelf:"Outfits"|"Favorite clothes"}){
  const [open,toggle]=useState(false)
  const [term,type]=useState("")
  const input=useRef<HTMLInputElement>(null)
  const actions=findTools(term,!!laundry)
  const guides=open&&actions.length<5?menuHelp(term):[]
  const count=actions.length+guides.length
  const icons={
    "Add item":Plus,"Bulk add photos":Images,"Paste image link":Link2,"Worn photo":Camera,"Test photos":ScanSearch,Trash:Trash2,
    "Favorite clothes":Star,Today:Sun,Rediscover:History,"Learn my taste":ThumbsUp,"Style profile":SlidersHorizontal,
    "Type examples":ScanLine,"Manage wardrobe":FolderCog,"Saved looks":Heart,Calendar:CalendarDays,"Pack a trip":Luggage,Shopping:ShoppingBag,Laundry:WashingMachine,
    "Edit avatar":UserRoundPen,"Hair and facial hair":Scissors,Measurements:Ruler,Settings:Gear,"Help & feedback":Info,
    "Drape home":House,Overview:ChartPie,Wardrobe:Shirt,"Mix & Match":Sparkles,"Dressing Room":PersonStanding}
  useEffect(()=>{
    if(!open)type("")
    function keys(e:KeyboardEvent){
      if(!e.defaultPrevented&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"&&!e.altKey&&(open||!document.querySelector("dialog[open]"))){
        if(e.target instanceof HTMLElement&&e.target.closest("textarea,select,input,[contenteditable=true]")!==null&&e.target!==input.current)return
        e.preventDefault()
        if(open){input.current?.focus();input.current?.select()}
        else {toggle(true);requestAnimationFrame(()=>input.current?.focus())}
      }
    }
    document.addEventListener("keydown",keys)
    return ()=>document.removeEventListener("keydown",keys)
  },[open])
  function choose(name:Shortcut){
    toggle(false)
    run(name)
  }
  const menu=useRef<HTMLDivElement>(null)
  function go(p:Page){toggle(false);navigate(p)}
  const extra=page==="Saved"||page==="Shopping"||page==="Calendar"
  return <><nav aria-label="Main" className="main-links">
    {([4,1,0,3] as const).map(i=>{
      const p=pages[i],Icon=tabs[i]
      return <button key={p} aria-label={p} aria-current={p===page?"page":undefined} onClick={()=>go(p)}>
        <Icon size={19}/><span>{p}</span><span className="nav-short">{["Match","Closet","","Try on","Home"][i]}</span>
      </button>
    })}
    <button className="more-link" aria-label="Menu" aria-haspopup="dialog" aria-keyshortcuts="Control+k Meta+k" title="Menu (Ctrl / ⌘ K)" aria-controls={open?"other-links":undefined} aria-expanded={open}
      aria-current={extra?"page":undefined} onClick={()=>toggle(!open)}>
      <LayoutGrid size={20}/><span>Menu</span><span className="nav-short">Menu</span><ChevronDown size={16}/>
    </button>
    </nav>
    {open&&<Modal tour="menu" title="Menu" close={()=>toggle(false)}>
      <div className="app-menu" id="other-links" ref={menu} onKeyDown={e=>{
      const list=Array.from(menu.current?.querySelectorAll<HTMLElement>("input,button,a")??[])
      const index=list.indexOf(document.activeElement as HTMLElement)
      if(e.key==="ArrowDown"||e.key==="ArrowUp"){
        e.preventDefault()
        list[(index+(e.key==="ArrowDown"?1:-1)+list.length)%list.length]?.focus()
      }else if(e.key==="Enter"&&e.target===input.current&&term.trim()&&!e.nativeEvent.isComposing){e.preventDefault();list[1]?.click()}
    }}>
      <h2>Menu</h2>
      <label className="find-tools"><Search/><input ref={input} aria-label="Find a tool" type="search" value={term} onChange={e=>type(e.currentTarget.value)} placeholder="Find tools or help" maxLength={120}/>{!term&&<kbd>Ctrl / ⌘ K</kbd>}</label>
      <div className="menu-destinations" key={term}>
        {!!term.trim()&&count>0&&<span className="menu-count" role="status">{count} {count===1?"result":"results"}</span>}
        {[...new Set(actions.map(a=>a[1]))].map(group=><section key={group} aria-label={group}>
          <h3>{group==="Plan"?"Outfits & plans":group==="Account"?"Account & help":group}</h3>
          <div>{actions.filter(a=>a[1]===group).map(([label])=>{
            const Icon=icons[label],link=label==="Drape home"?"/?home=1":label==="Help & feedback"?"/help":undefined
            const current=label==="Saved looks"?page==="Saved"&&shelf==="Outfits":label==="Favorite clothes"?page==="Saved"&&shelf===label:label===page
            const name=label==="Drape home"?"Start page & demo":label
            return link?<a key={label} href={link} {...(link==="/help"?{target:"_blank",rel:"noopener noreferrer"}:{})}><Icon/>{name}</a>:
              <button key={label} type="button" onClick={()=>choose(label)} aria-current={current?"page":undefined}><Icon/>{label==="Settings"?<span>Settings<small>Avatar &amp; clothes</small></span>:name}</button>
          })}</div>
        </section>)}
        {guides.length>0&&<section className="menu-help" aria-label="Related guides">
          <h3>Help · Opens in a new tab</h3>
          <div>{guides.map(t=><a key={t.slug} href={"/help#"+t.slug} target="_blank" rel="noopener noreferrer"><BookOpen/>{t.title}</a>)}</div>
        </section>}
        {!count&&<><p role="status">No results. Try “photos”, “hair” or “calendar”.</p>
          <a href="/help" target="_blank" rel="noopener noreferrer"><BookOpen/>Browse all help</a></>}
      </div>
    </div></Modal>}</>
}

export default function Home(){
  const cloud=useCloud()
  const install=useInstall()
  if(!cloud.session)return <Welcome cloud={cloud}/>
  return <Wardrobe key={cloud.session.account.tag} current={cloud.session} cloud={cloud} install={install}/>
}

function Wardrobe({current:active,cloud,install}:{current:SignedIn;cloud:Cloud;install:Install}){
  const full=useMemo(()=>({...active.wardrobe,pieces:withLaundry(active.wardrobe.pieces,active.wardrobe)}),[active.wardrobe])
  const settings=full.settings??baseSettings
  const samplesHidden=!!settings.samplesHidden
  const {gate,leave}=useRoomExit()
  const [editAppearance,requestEditor]=useState<StartTab>()
  const [usage]=useState(()=>({sent:"",retry:0}))
  function edited(){
    const day=new Date(Date.now()+7*3600000).toISOString().slice(0,10)
    if(active.account.admin||usage.sent===day||usage.retry>Date.now())return
    usage.retry=Date.now()+60000
    void fetch("/api/activity",{method:"POST",headers:{"X-Drape":"edit","X-Drape-Account":active.account.tag}})
      .then(r=>{if(r.ok)usage.sent=day}).catch(()=>{})
  }
  const key="drape."+active.account.tag
  const {busy}=cloud
  const [guide,showGuide]=useState(!full.guided)
  const [guideError,guideFailed]=useState(false)
  async function finishGuide(action:"add"|"samples"|"close"){
    if(busy)return
    if(!full.guided&&!await write({op:"tutorial"})){
      guideFailed(true)
      if(action!=="close")return
    }
    if(!full.guided)sawOverview(active.account.tag)
    showGuide(false)
    if(action==="add")add()
    if(action==="samples"){changeSource(demo);setFocus(all);setPin("");modeChange("Top picks");navigate("Dressing Room")}
  }
  const initial=full.member?.section
  const collection=full.preference?.filter??(initial==="Men"||initial==="Women"?initial:"Both")
  const [lastAvatar]=useState<Section>(()=>{
    try{
      const last=localStorage.getItem(key+".section")
      if(last==="Men"||last==="Women")return last
    }catch{}
    return full.pieces.length&&full.pieces.every(p=>sectionOf(p)==="Women")?"Women":"Men"
  })
  const section=full.preference?.avatar??(initial==="Men"||initial==="Women"?initial:lastAvatar)
  const data=useMemo(()=>({pieces:full.pieces.filter(p=>matchesCollection(p,collection)),saved:full.saved}),[full,collection])
  const samples=useMemo(()=>samplesHidden?[]:visibleSamples(collection),[samplesHidden,collection])
  const defaultTag=collection==="Both"?section:collection
  const [page,setPage]=useState<Page>("Overview")
  const [overviewVersion,restartOverview]=useState(0)
  const [working,setWorking]=useState<Draft>()
  const [session,setSession]=useState(0)
  const [selectedSource,setSource]=useState<Source>(()=>preferredSource(key,section,full.pieces,settings.start))
  const source=samplesHidden?mine:selectedSource
  const [focus,setFocus]=useState<Focus>(all)
  const [locks,setLocks]=useState<string[]>([])
  const [start,setStart]=useState<Draft>()
  const [shelf,showShelf]=useState<"Outfits"|"Favorite clothes">("Outfits")
  function setPin(id:string){setLocks(id?[id]:[])}
  const [tripCache]=useState<Record<string,TripSetup>>({})
  const [mode,chooseMode]=useState<Mode>("Top picks")
  const [climate,setClimate]=useState<Climate>(settings.weather)
  useEffect(()=>setClimate(settings.weather),[settings.weather])
  const lastStart=useRef(settings.start)
  useEffect(()=>{
    if(lastStart.current!==settings.start){
      lastStart.current=settings.start
      setSource(preferredSource(key,section,full.pieces,settings.start))
      setLocks([]);setRound(0)
    }
  },[settings.start,key,section,full.pieces])
  const [initialDay,setInitialDay]=useState<string>()
  const [tripScope,setTripScope]=useState<{name:string;id:string}>()
  const [history,undoHistory]=useState<Removal[][]>([])
  const lastRemoval=history.at(-1)
  const [keepUndo,holdUndo]=useState(false)
  useEffect(()=>{
    if(!lastRemoval||busy||keepUndo)return
    const timer=setTimeout(()=>undoHistory([]),20000)
    return ()=>clearTimeout(timer)
  },[lastRemoval,busy,keepUndo])
  function rememberRemoval(changes:Removal[]){
    holdUndo(false)
    undoHistory(old=>[...old.slice(-9),changes])
  }
  async function undoRemoval(){
    if(!lastRemoval||busy)return
    if(await write({op:"calendarRemove",changes:lastRemoval,undo:true})){
      holdUndo(false);undoHistory(old=>old.slice(0,-1))
      if(history.length===1)notify("Restored to calendar")
    }
  }
  const [compareList,compare]=useState<Partial<Record<Section,Draft[]>>>({})
  const [round,setRound]=useState(0)
  const [dialog,setDialog]=useState<Dialog>()
  const [addedId,showAdded]=useState("")
  const [matchId,guideMatch]=useState("")
  const savedPiece=data.pieces.find(p=>p.id===addedId)
  const firstResult=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if(!matchId)return
    firstResult.current?.focus({preventScroll:true})
    firstResult.current?.scrollIntoView({block:"start"})
  },[matchId])
  const [toast,setToast]=useState<{text:string}>()
  const [signals,setSignals]=useState<Saved[]>(full.saved)
  useEffect(()=>{if(page!=="Mix & Match")setSignals(full.saved)},[full.saved,page])
  function notify(text:string){setToast({text})}
  useEffect(()=>{
    if(!toast)return
    const timer=setTimeout(()=>setToast(undefined),3200)
    return ()=>clearTimeout(timer)
  },[toast])
  function changeSource(s:Source){
    showAdded("");guideMatch("")
    if(samplesHidden)s=mine
    setSource(s);setPin("");setRound(0);setFocus(all)
    try{localStorage.setItem(prefKey(key,section),s)}catch{}
  }
  const [issue,setIssue]=useState<SaveIssue>()
  async function write(body:object,file?:Blob,back?:Blob){
    setIssue(undefined)
    const owner=Array.from(document.querySelectorAll<HTMLDialogElement>("dialog[open]")).at(-1)??null
    try{return await cloud.save(body,file,back)}
    catch(e){setIssue({owner,message:e instanceof Error&&!(e instanceof TypeError)?e.message:"Couldn’t save. Please try again."})}
  }
  const allPieces=useMemo(()=>[...full.pieces,...catalogSamples],[full.pieces])
  const wasHidden=useRef(samplesHidden)
  const wasBin=useRef(full.trashVersion)
  useEffect(()=>{
    const hide=samplesHidden&&!wasHidden.current
    const binChanged=wasBin.current!==full.trashVersion
    wasHidden.current=samplesHidden;wasBin.current=full.trashVersion
    if(!hide&&!binChanged)return
    const present=new Set(allPieces.filter(p=>!hide||!p.sample).map(p=>p.id))
    function trim(d?:Draft){
      if(!d||d.ids.every(id=>present.has(id)))return d
      const ids=d.ids.filter(id=>present.has(id))
      return {...d,ids,id:undefined,title:undefined,suggested:undefined,styling:cleanStyle(d.styling,resolve(ids,allPieces,d.styling))}
    }
    setWorking(trim);setStart(trim)
    if(binChanged)undoHistory([])
    setRound(0);setSignals(full.saved)
    setSession(n=>n+1)
  },[samplesHidden,full.trashVersion,allPieces,full.saved])
  const visible=useMemo(()=>[...data.pieces,...samples],[data.pieces,samples])
  const items=source===demo?samples:source===mine?data.pieces:visible
  const chosen=resolve(locks,items).filter(availableForMatching)
  useEffect(()=>{
    if(locks.length!==chosen.length)setLocks(chosen.map(p=>p.id))
  },[items,locks,chosen.length])
  const anchor=chosen[0]
  const tastes=full.tastes[section]
  const activeMode=page===pages[0]?mode:"Top picks"
  const weather=activeMode==="Today"?climate:"Mild"
  const prefs=useMemo(()=>preferences(allPieces,full,section,activeMode,weather),[allPieces,full,section,activeMode,weather])
  const needRanking=page==="Mix & Match"&&mode!=="Pack a trip"||!working&&(page==="Calendar"||page==="Dressing Room")
  const {looks,more,options}=useMemo(()=>needRanking?rank(items,focus,locks,signals,round,{...prefs,collect:activeMode==="Learn my taste"}):{looks:[],more:false,options:[]},[needRanking,items,focus,locks,signals,round,prefs,activeMode])
  const compared=(compareList[section]??[]).filter(d=>resolve(d.ids,allPieces).length===d.ids.length)
  function pinLook(d:Draft){
    const key=(x:Draft)=>JSON.stringify([x.ids,x.styling,x.layout,x.view])
    const exists=compared.some(x=>key(x)===key(d))
    if(!exists&&compared.length<4)compare({...compareList,[section]:[...compared,{ids:d.ids,title:d.title,id:d.id,view:d.view,styling:d.styling,layout:d.layout}]})
    if(compared.length||exists)setDialog({kind:"compare"})
    notify(exists?"Already in comparison":compared.length>=4?"Remove a look before adding another":!compared.length?"First look added. Choose another to compare.":"Look added to comparison")
  }
  const compareButton=compared.length?<button className="text compare-open" onClick={()=>setDialog({kind:"compare"})}>Compare ({compared.length})</button>:null
  function modeChange(next:Mode){
    chooseMode(next);setRound(0)
    if(next==="Pack a trip"||mode==="Pack a trip"){setPin("");setFocus(all)}
  }
  function shortcut(next:Mode,sample=false){
    setPin("");setFocus(all);modeChange(next)
    changeSource(!sample&&data.pieces.length?mine:demo)
    navigate("Mix & Match")
  }
  const starred=allPieces.filter(p=>(!samplesHidden||!p.sample)&&full.favorites.includes(p.id))
  async function toggleStar(p:Piece){
    const on=!full.favorites.includes(p.id)
    if(await write({op:"favorite",id:p.id,on})){
      setRound(0);notify(on?"Added to favorite clothes":"Removed from favorite clothes")
    }
  }
  const bookmarks=useMemo(()=>data.saved.map(s=>restore(s,allPieces)).filter((look):look is Look=>!!look),[data.saved,allPieces])
  const designs=full.designs.filter(d=>d.ids.every(id=>allPieces.some(p=>p.id===id)))
  const totalSaved=designs.length+bookmarks.length
  const profile=full.profiles[section]??defaults(section)
  const draft=working??{...fresh(looks[0]?.pieces??items.filter(p=>availableForMatching(p)).slice(0,1)),suggested:!!looks[0]}
  function changeDraft(next:Draft){setWorking(next)}
  function tryChange(next:Draft){if(next.ids.join()!==draft.ids.join())edited();changeDraft(next)}
  function enterRoom(next:Draft){
    changeDraft({...next,photo:draft.photo,photoPos:draft.photoPos,onPhoto:!!draft.photo&&draft.onPhoto})
    const worn=resolve(next.ids,allPieces)
    if(worn.some(p=>!items.includes(p)))changeSource(data.pieces.length?mix:demo)
    setSession(n=>n+1);navigate(pages[3])
  }
  function tryItem(p:Piece){
    const worn=resolve(draft.ids,allPieces,draft.styling)
    const next=worn.some(x=>x.id===p.id)?worn:wear(worn,p)
    enterRoom({...draft,styling:cleanStyle(draft.styling,next),ids:next.map(x=>x.id)})
  }
  async function deleteDesign(d:CustomLook){
    if(await write({op:"discard",id:d.id})){
      if(draft.id===d.id)changeDraft({...draft,id:undefined,title:undefined})
      notify("Look removed")
    }
  }
  function liked(look:Look){return data.saved.some(s=>keyOf(s)===keyOf(look))}
  async function toggle(look:Look){
    const was=liked(look)
    if(await write({op:was?"unsave":"save",look:minimal(look)}))notify(was?"Removed from saved outfits":"Outfit saved")
  }
  function close(){if(!busy)setDialog(undefined)}
  function navigate(to:Page){
    showAdded("");guideMatch("")
    requestEditor(undefined)
    setStart(undefined);setInitialDay(undefined);setTripScope(undefined)
    if(to===pages[0])setSignals(data.saved)
    setPage(to);setDialog(undefined);window.scrollTo({top:0})
  }
  async function availability(pieces:Piece[],paused:boolean){
    const ids=pieces.map(p=>p.id)
    if(!await write({op:"availability",section:"Both",ids,paused}))return false
    if(paused)setLocks(prev=>prev.filter(id=>!ids.includes(id)))
    setRound(0)
    notify((paused?"Paused ":"Resumed ")+ids.length+(ids.length===1?" item":" items")+" for matching")
    return true
  }
  // Reuse the real entry points. Searching and selecting a tool never
  // confirms a destructive action or changes a stored preference.
  function launch(name:Shortcut){
    switch(name){
      case "Favorite clothes":case "Saved looks":
        showShelf(name==="Favorite clothes"?name:"Outfits")
        return navigate("Saved")
      case "Pack a trip":return shortcut(name)
      case "Today":case "Rediscover":case "Learn my taste":
        modeChange(name)
        return navigate("Mix & Match")
      case "Style profile":return setDialog({kind:"taste"})
      case "Trash":case "Type examples":case "Test photos":case "Manage wardrobe":
        navigate("Wardrobe")
        return setDialog({kind:"tools",start:name==="Trash"?"bin":name==="Manage wardrobe"?"manage":"examples",testing:name==="Test photos"})
      case "Add item":return add()
      case "Bulk add photos":return bulk()
      case "Paste image link":case "Worn photo":return setDialog({kind:"edit",entry:name==="Paste image link"?"link":"worn"})
      case "Settings":return showSettings()
      case "Laundry":return settings.laundry?openBasket():showSettings()
      case "Hair and facial hair":return appearance("Hair")
      case "Edit avatar":return appearance("Body")
      case "Measurements":return appearance("Measurements")
      case "Drape home":case "Help & feedback":return // Links are handled by the browser.
      default:return navigate(name)
    }
  }
  function showSettings(){setDialog({kind:"settings"})}
  function openBasket(){setDialog({kind:"laundry"})}
  function appearance(tab:StartTab="Body"){
    changeDraft({...draft,onPhoto:false});navigate("Dressing Room");setSession(s=>s+1);requestEditor(tab)
  }
  async function applySettings(update:SettingsChange|undefined,quality:Quality|undefined,avatar:boolean){
    if(update){
      const saved=await write(update)
      if(!saved){void cloud.refresh();return}
      if(update.collection){
        if(page==="Dressing Room"&&!working)changeDraft(draft)
        showAdded("");guideMatch("");setFocus(all)
      }
      if(update.collection?.avatar&&update.collection.avatar!==section)setSession(s=>s+1)
      setPin("");setRound(0);setSignals(saved.saved);restartOverview(v=>v+1)
    }
    const local=!quality||saveGraphics(quality)
    install.show(false);setDialog(undefined)
    notify(local?(update?"Settings saved":"Graphics updated"):"Graphics changed for this session. Device storage is unavailable.")
    if(avatar)appearance()
  }
  async function wash(pieces:Piece[],inLaundry:boolean){
    const ids=pieces.map(p=>p.id)
    if(!ids.length||!await write({op:"laundry",ids,inLaundry}))return false
    if(inLaundry)setLocks(prev=>prev.filter(id=>!ids.includes(id)))
    setRound(0)
    const n=ids.length+(ids.length===1?" item":" items")
    notify(inLaundry?n+" sent to laundry":n+" marked clean")
    return true
  }
  function plan(d:Draft){navigate("Calendar");setStart(d)}
  function bulk(files:File[]=[],target=defaultTag,worn=false){setDialog({kind:"bulk",files,target,worn})}
  function add(){setDialog({kind:"edit"})}
  function open(p:Piece){setDialog({kind:"piece",piece:p})}
  async function style(p:Piece,which?:Source){
    if(!which&&selected&&selected.pieces.some(i=>i.sample)&&selected.pieces.some(i=>!i.sample))which=mix
    if(!matchesCollection(p,collection)){notify("To match this item, choose Both in Settings → Profile.");showSettings();return}
    if(which)changeSource(which)
    else if(!items.some(x=>x.id===p.id))changeSource(p.sample?demo:mine)
    chooseMode("Top picks");setPin(p.id);setRound(0);setFocus(all);navigate(pages[0])
  }
  function filter(o:Focus){
    setFocus(o);setRound(0);setSignals(data.saved)
  }
  async function storePiece(piece:Piece,file?:Blob,edit?:BackEdit){
    const rear=supportsBack(piece.group)?edit:undefined
    return write({op:"put",piece,reviewedAt:dialog?.kind==="edit"&&dialog.piece?full.revision:undefined,back:changeFor(rear)},file,rear?.file)
  }
  function justAdded(p:Piece){
    setDialog(undefined)
    if(!availableForMatching(p)){notify(p.name+" added to your wardrobe");return}
    setToast(undefined);showAdded(p.id);window.scrollTo({top:0})
  }
  function findFirst(p:Piece,includeSamples:boolean){
    if(includeSamples&&!samples.length)return
    void style(p,includeSamples?mix:mine)
    guideMatch(p.id)
  }
  async function savePiece(p:Piece,file?:Blob,edit?:BackEdit){
    const editing=full.pieces.some(i=>i.id===p.id)
    const next=await storePiece(p,file,edit)
    if(!next)return
    if(editing&&(p.unavailable||full.pieces.find(x=>x.id===p.id)?.group!==p.group))setLocks(prev=>prev.filter(x=>x!==p.id))
    if(!matchesCollection(p,collection)){
      setDialog(undefined);restartOverview(v=>v+1)
      notify("Saved outside your current collection. Choose Both in Settings → Profile to see it.");return
    }
    if(page===pages[4]){
      if(!editing&&source===demo)changeSource(mine)
      if(!editing)restartOverview(v=>v+1)
      if(editing){setDialog(undefined);notify("Item updated")}
      else justAdded(p)
      return
    }
    if(page===pages[3]&&!editing){
      const current=resolve(draft.ids,allPieces,draft.styling)
      changeSource(current.some(i=>i.sample)?mix:mine)
      const nextWorn=wear(current,p);changeDraft({...draft,suggested:undefined,styling:cleanStyle(draft.styling,nextWorn),ids:nextWorn.map(i=>i.id)})
      setSession(n=>n+1);setDialog(undefined);notify(p.name+" added and tried on")
      return
    }
    if(!editing||source===demo)changeSource(mine)
    if(!editing){
      const enough=!needs(next.pieces)
      if(enough&&page===pages[0]){setPin("");setPage(pages[0]);window.scrollTo({top:0})}
      else navigate(pages[1])
    }

    setDialog(undefined);setRound(0)
    if(editing)notify("Item updated")
    else justAdded(p)
  }
  function review(pieces:Piece[]){setDialog({kind:"tools",start:"review",pieces})}
  async function cleanup(request:Cleanup){
    const saved=await write(request)
    if(!saved)return
    setDialog(undefined);restartOverview(n=>n+1)
    if(request.op==="trash"){
      const n=request.ids.length
      notify(n+(n===1?" item":" items")+" moved to Trash. Restore in Wardrobe → Manage.")
    }else if(request.op==="restore"){
      changeSource(mine)
      const n=request.ids.length
      notify("Restored "+n+(n===1?" item":" items")+" to your wardrobe")
    }else if(saved.cleanupPending){
      notify("Photo deletion is incomplete. Open Trash to retry.")
    }else notify(request.op==="retryPhotos"?"Photos deleted":"Trash emptied")
  }
  function remove(p:Piece){
    return cleanup({op:"trash",ids:[p.id],prior:full.trashVersion??null,all:false})
  }
  async function toggleSamples(){
    const value={...settings,samplesHidden:!samplesHidden}
    if(!await write({op:"settings",prior:full.settingsVersion??null,value}))return
    const next=value.samplesHidden?mine:full.pieces.length?mix:demo
    setSource(next);setPin("");setRound(0);setFocus(all)
    try{localStorage.setItem(prefKey(key,section),next)}catch{}
    setDialog(undefined)
    notify(value.samplesHidden?"Samples hidden. Show them again under Manage.":"Sample clothes are visible again")
  }
  const current=dialog?.kind==="piece"?allPieces.find(p=>p.id===dialog.piece.id)??dialog.piece:undefined
  const selected=dialog?.kind==="look"?dialog.look:undefined
  const tip=selected&&quickFinish(selected.pieces,selected.occasion)
  const voteOnLook=selected&&full.votes.find(v=>v.section===section&&[...v.ids].sort().join("~")===[...selected.ids].sort().join("~"))
  const [priorLike,setPriorLike]=useState<string>()
  async function passSelected(look:Look){
    const vote={section,ids:look.ids,like:false}
    const undo=voteOnLook?.like===false
    const restore=undo&&priorLike===keyOf(look)
    if(await write({op:"vote",vote:restore?{...vote,like:true}:vote,undo:undo&&!restore})){
      setPriorLike(!undo&&voteOnLook?.like?keyOf(look):undefined)
      notify(undo?"Pass undone":"Passed. You can undo this in Learn my taste.")
    }
  }
  const missing=needs(items)
  const ready=!missing
  const sourceToggle=samplesHidden?<span className="source">{mine}</span>:<Menu label={source} options={full.pieces.length?sources:sources.slice(0,2)} value={source} onPick={changeSource} className="source"/>
  const needsMore=source===mine&&items.length>0&&!ready
  function showCards(list:Look[],saved=false){
    const single=list.length===1?list[0]:undefined
    function note(l:Look){
      if(saved||mode!=="Rediscover"&&mode!=="Today")return
      const least=neglected(l.pieces,full)[0]
      return least?least.p.name+" · "+(least.last?"Last worn "+prettyDay(least.last):"Never logged"):undefined
    }
    return <div className={"outfits"+(single?" single":"")} key={[page,section,focus,round,...locks,source].join("_")}>{list.map((l,i)=><LookCard plan={()=>plan({...fresh(l.pieces),suggested:true,title:l.title})} tryOn={()=>enterRoom({...fresh(l.pieces),suggested:true})} note={note(l)} compare={()=>pinLook({...fresh(l.pieces),title:l.title})} key={keyOf(l)} look={l} index={i} liked={liked(l)} showOrigin={saved||source===mix} onLike={()=>toggle(l)} open={()=>setDialog({kind:"look",look:l,index:i})}/>)}{single&&<section className="single-description"><h2>Why it works</h2><p className="copy">{single.score>=77?single.why.join(" "):"This outfit no longer meets the match threshold after your edits."}</p><div className="single-items">{single.pieces.map(p=><button key={p.id} onClick={()=>open(p)}><span className="tiny"><PieceImage p={p}/></span>{p.name}{p.sample&&<small>Sample</small>}</button>)}</div></section>}</div>
  }
  function empty(title:string,detail:string,action?:()=>void,label?:string,heart=false){
    return <div className="empty">
      <div className="symbol">{heart?<Heart/>:<Shirt/>}</div><h2>{title}</h2><p>{detail}</p>
      {action?<button className="btn primary" onClick={action}>{label}</button>:<p className="add-hint">Choose <strong>Add item</strong> at the top to upload a photo.</p>}
      {!samplesHidden&&needsMore&&page===pages[0]&&!(matchId&&anchor?.id===matchId&&mode==="Top picks")&&<button className="text" onClick={()=>style(anchor||items.find(x=>availableForMatching(x))!,mix)} disabled={!anchor&&!items.some(x=>availableForMatching(x))}>Try with samples</button>}
    </div>
  }
  return <TourScope account={active.account.tag}><SaveContext.Provider value={{issue,busy,dismiss:()=>setIssue(undefined)}}><Stars.Provider value={{ids:full.favorites,toggle:toggleStar,busy}}>
    <a className="skip-link" href="#content">Skip to content</a>
    <header><div className="shell bar member-bar">
      <div className="identity"><button className="home" onClick={()=>leave(()=>navigate("Overview"))} aria-label="Drape home"><Brand/></button>

      </div>
      <Navigation page={page} shelf={shelf} navigate={p=>leave(()=>navigate(p))} run={name=>leave(()=>launch(name))} laundry={!!settings.laundry}/>
      <div className="user-actions">
        {!guide&&<HeaderTour topic={page==="Mix & Match"?matching[mode]:destinations[page]}/>}
        <button className="btn dark add" aria-label="Add item" title="Add item" onClick={()=>leave(add)}><Plus size={19} strokeWidth={2.1}/><span>Add item</span></button>
        <AccountButton open={dialog?.kind==="settings"} show={()=>leave(showSettings)} current={active} cloud={cloud}/>
      </div>
    </div></header>
    <main id="content" tabIndex={-1} className={"shell"+(page===pages[3]?" room-main":"")}>
      <SaveFeedback/>
      {cloud.error&&!issue&&<div role="alert" className="warning">{cloud.error}<button className="text" disabled={cloud.refreshing||busy} onClick={cloud.refresh}>{cloud.refreshing?"Refreshing…":"Refresh wardrobe"}</button></div>}
      {savedPiece&&<RecentlyAdded piece={savedPiece} owned={data.pieces} samples={samples} busy={busy}
        find={include=>findFirst(savedPiece,include)} dismiss={()=>showAdded("")}/>}
      {page===pages[4]&&<Overview samplesHidden={samplesHidden} startLook={(pieces,name)=>{changeSource(demo);enterRoom({...fresh(pieces),title:name})}} collection={collection} busy={busy} mark={async e=>{if(await write({op:"schedule",entry:{...e,worn:true}}))notify("Wear logged for today")}} today={sample=>shortcut("Today",sample)} trip={sample=>shortcut("Pack a trip",sample)} key={collection+overviewVersion} data={full} profile={()=>setDialog({kind:"taste"})} plan={()=>navigate("Calendar")} shop={()=>navigate("Shopping")} section={section} pieces={full.pieces} choose={p=>{
        open(p)
      }}/>}
      {page==="Calendar"&&<Calendar notify={notify} trip={tripScope} removed={rememberRemoval} initialDay={initialDay} key={section} section={section} items={allPieces} saved={[...designs,...bookmarks.map(b=>({...fresh(b.pieces),title:b.title}))]} draft={draft} entries={full.calendar} start={start} open={enterRoom} busy={busy} commit={async body=>!!await write(body)}/>}
      {page==="Shopping"&&<Shopping commit={async(payload,file)=>!!await write(payload,file)} key={section} section={section} data={full} owned={data.pieces} samples={samples} profiles={full.profiles} saved={data.saved} busy={busy} buy={async(piece,file)=>{
        const updated=await write({op:"put",piece},file)
        if(!updated)return false
        changeSource(mine);navigate("Wardrobe");notify(piece.name+" added to your wardrobe")
        return true
      }}/>}
      {page===pages[3]&&<Room gate={gate} use3D={settings.use3D} idleMotion={settings.idleMotion} openEditor={editAppearance} onEditorOpen={()=>requestEditor(undefined)} saveBack={async(p,edit)=>{
        const result=await write({op:"rear",id:p.id,back:changeFor(edit)},undefined,edit.file)
        if(result)notify("Back saved to "+p.name)
        return !!result
      }} personal={full} saved={data.saved} compare={pinLook} comparison={compareButton} plan={plan} key={section+session} section={section} profile={profile} items={allPieces} available={items} draft={draft} change={tryChange} source={sourceToggle} busy={busy} notify={notify} commit={async body=>{
        const result=await write(body)
        if(!result&&"op" in body&&(body.op==="avatar"||body.op==="saveTrial"))void cloud.refresh()
        return !!result
      }} count={designs.length}/>}
      {page===pages[0]&&<>
        <div className="heading">
          <div><h1>{mode==="Today"?"What to wear today":mode==="Pack a trip"?"Pack a trip":mode==="Rediscover"?"Rediscover":mode==="Learn my taste"?"Your style":"Your top matches"}<Rays/></h1>
            <div className="sub">Styled from {sourceToggle}</div>
          </div>
          <div className="heading-tools">
            <button className="btn outline style-picker" onClick={()=>setDialog({kind:"taste"})} aria-label="Style profile"><SlidersHorizontal size={17}/><span>Style profile</span></button>
            {more&&mode!=="Learn my taste"&&mode!=="Pack a trip"&&<>
            {round>0&&<button className="icon reset" aria-label="Back to top matches" title="Back to top matches" onClick={()=>setRound(0)}><RotateCcw size={19}/></button>}
            <button aria-label="Shuffle looks" className="btn primary shuffle" onClick={()=>setRound(n=>n+1)}><Shuffle size={18} strokeWidth={2.1}/><span>Shuffle looks</span></button>
            </>}
          </div>
        </div>
        <div className="tool-bar"><div className="tool-tabs">{(["Top picks","Today","Rediscover","Learn my taste","Pack a trip"] as const).map(m=><button key={m} aria-pressed={mode===m} onClick={()=>modeChange(m)}>{m}</button>)}</div>{compareButton}</div>
        {mode==="Pack a trip"?<Trip cache={tripCache} cacheKey={section+source+collection} key={section+source+collection} stock={items} section={section} items={allPieces} history={full.trips??[]} data={full} notify={notify}
          myLooks={[...(working?[{...draft,title:"Dressing room"}]:[]),...designs,...bookmarks.map(l=>({...fresh(l.pieces),title:l.title}))]} saved={data.saved} commit={async body=>!!await write(body)} busy={busy} open={enterRoom} calendar={(day,trip)=>{navigate("Calendar");setInitialDay(day);setTripScope(trip);if(!trip)notify("Trip added to your calendar")}}/>:<>
        {mode==="Today"&&<div className="mode-tip"><ClimatePicker value={climate} change={setClimate}/><p className="hint">Choose today’s weather and occasion. {settings.favorFresh?"Items worn in the past week get a lower priority.":"Recent wears have no penalty."}</p></div>}
        {mode==="Rediscover"&&<div className="mode-tip"><p className="hint">Unworn and rarely worn pieces get priority. Lock one below to build a look around it.</p>
          <div className="chosen-pieces">{neglected(items,full).slice(0,5).map(({p,count})=><button key={p.id} aria-pressed={locks.includes(p.id)} onClick={()=>{setPin(locks.includes(p.id)?"":p.id);setRound(0)}}>
            <span className="tiny"><PieceImage p={p}/></span>{p.name} · {count}×</button>)}</div></div>}
        <div className="filters">
          <Menu label={focus} options={[all,...occasions] as Focus[]} value={focus} onPick={filter} className="extra mobile-occasion"/>
          <div className="pills">
            {([all,...occasions.slice(0,5)] as Focus[]).map(o=><button className="pill" aria-pressed={focus===o} key={o} onClick={()=>filter(o)}>{o}</button>)}
            <Menu label={occasions.slice(5).some(o=>o===focus)?focus:"More"} options={occasions.slice(5)} value={focus===all?undefined:focus} onPick={filter} className={"extra"+(occasions.slice(5).some(o=>o===focus)?" chosen":"")}/>
          </div>
          {items.length>0&&<button className={"pin"+(anchor?" pinned":"")} onClick={()=>setDialog({kind:"pick"})}>
            <LockKeyhole size={17}/>{anchor?"Edit locks ("+chosen.length+")":"Lock pieces"}
          </button>}
        </div>
        {(chosen.length>0||!!tastes?.length)&&<div className="match-options">
          <div className="chosen-pieces">{chosen.map(p=><button key={p.id} aria-label={"Unlock "+p.name} onClick={()=>{setLocks(locks.filter(id=>id!==p.id));setRound(0)}}><span className="tiny"><PieceImage p={p}/></span>{p.name}<X size={15}/></button>)}
          {chosen.length>1&&<button onClick={()=>{setPin("");setRound(0)}}>Clear locks</button>}</div>
          {!!tastes?.length&&<button className="text" onClick={()=>setDialog({kind:"taste"})}>{tastes.join(" · ")}</button>}
        </div>}
        {mode==="Top picks"&&matchId&&chosen.length===1&&anchor?.id===matchId&&<div className="first-match" ref={firstResult} tabIndex={-1}>
          {looks.length?<span>{source===mix?"Looks with sample pieces say “Mixed”. ":""}Tap the heart <Heart aria-hidden size={15}/> to save a look. Find it in Saved → Outfits.</span>:
            source===mine&&samples.length?<button type="button" className="text" onClick={()=>findFirst(anchor,true)}>Try with samples</button>:<span>Your piece is locked. Add another item or change the filters.</span>}
          <button type="button" className="icon" aria-label="Dismiss matching tip" onClick={()=>guideMatch("")}><X size={17}/></button>
        </div>}
        {mode==="Learn my taste"?<TasteDeck options={options??[]} stock={allPieces} section={section} accepted={new Set([...full.saved.map(s=>s.ids),...full.designs.filter(d=>d.suggested).map(d=>d.ids)].map(ids=>[...ids].sort().join("~"))).size} data={full} busy={busy} commit={async body=>!!await write(body)}/>:looks.length?showCards(looks):
          ready?empty("No strong matches yet",anchor?"No strong look includes every locked piece. Try unlocking one or choosing a different occasion.":"The available pieces don’t pair well for this setting. Try a different occasion or add another piece.",
            anchor||focus!==all?()=>{filter(all);setPin("")}:undefined,"Reset filters"):
            empty(items.length?"Complete your wardrobe":"Start your wardrobe",section==="Women"&&!items.length?"Add a top and a bottom, or style a dress with shoes, a layer or an accessory.":"Add "+missing+" to get your first matches.")}
        {items.length>0&&<section className="preview">
          <div className="section-title">
            <h2>{source===demo?"Sample wardrobe":source===mix?"Wardrobe mix":"Your wardrobe"}<span>{items.length}</span></h2>
            <button className="text" onClick={()=>navigate(pages[1])}>View all <ChevronRight size={16}/></button>
          </div>
          <div className="strip">{items.slice(0,8).map(p=><ItemTile mini key={p.id} piece={p} click={()=>open(p)}/>)}</div>
        </section>}
        <button className="method" onClick={()=>setDialog({kind:"method"})}><Info size={15}/>How matches are ranked</button>
        </>}
      </>}
      {page===pages[1]&&<>
        <div className="heading"><div><h1>Wardrobe</h1><div className="sub">{sourceToggle}<i/>{items.length} {items.length===1?"item":"items"}</div></div>
          <div className="wardrobe-actions">
          <button className="btn outline" aria-label="Manage wardrobe" onClick={()=>setDialog({kind:"tools",start:"manage"})}><FolderCog size={18}/>Manage{(full.trash?.length||full.cleanupPending)?<span className="manage-count">{full.cleanupPending?"!":full.trash?.length}</span>:null}</button>
          {settings.laundry&&<button className="btn outline laundry-link" onClick={openBasket}><WashingMachine size={18}/>Laundry · {full.laundryIds?.length??0}</button>}
          <button className="btn outline bulk-action" onClick={()=>bulk()}><Images size={17}/>Bulk add photos</button>
          {source===demo?<button className="btn outline" onClick={()=>changeSource(mine)}><ArrowLeftRight size={17}/>My wardrobe</button>:
          items.length>0&&<button className="btn primary" onClick={()=>navigate(pages[0])}><Sparkles size={18}/>See matches</button>}
          </div>
        </div>
        {(!!full.trash?.length||full.cleanupPending)&&<div className="trash-recent"><span>{full.cleanupPending?"Photo deletion needs attention.":countInTrash(full.trash?.length??0)}</span><button className="text" onClick={()=>setDialog({kind:"tools",start:"bin"})}><RotateCcw size={15}/>View Trash</button></div>}
        {needsMore&&<div className="helper"><span>Add {missing} to start matching your own pieces.</span>{!samplesHidden&&items.some(x=>availableForMatching(x))&&<button className="text" onClick={()=>style(items.find(x=>availableForMatching(x))!,mix)}>Try with samples</button>}</div>}
        {items.length>0?<Collection manage={items.some(p=>!p.sample)?{remove:review,save:availability,busy,laundry:settings.laundry?wash:undefined}:undefined} items={items} choose={open} mixed={source===mix} key={section+source+collection+settings.laundry}/>:empty("Your first piece",section==="Women"?"Start with a top and a bottom, or pair a dress with shoes, a layer or an accessory.":"Take a photo of a shirt or a pair of pants to start your wardrobe.")}
      </>}
      {page===pages[2]&&<>
        <div className="heading"><div><h1>Saved outfits</h1><div className="sub">{totalSaved} {totalSaved===1?"look":"looks"} saved</div></div>{compareButton}</div>
        <div className="segments saved-switch">{(["Outfits","Favorite clothes"] as const).map(s=><button key={s} aria-pressed={shelf===s} onClick={()=>showShelf(s)}>{s} · {s==="Outfits"?totalSaved:starred.length}</button>)}</div>
        {shelf==="Favorite clothes"?(starred.length?<Collection items={starred} mixed choose={open}/>:empty("Your favorite pieces","Tap the heart on a wardrobe item to find it here.",()=>navigate("Wardrobe"),"Browse wardrobe",true)):<>
        {designs.length>0&&<Designs plan={plan} compare={pinLook} looks={designs} items={allPieces} profile={profile} open={d=>enterRoom({...d})} remove={deleteDesign}/>}
        {bookmarks.length&&designs.length?<h2 className="saved-heading">Favorite matches</h2>:null}
        {bookmarks.length?showCards(bookmarks,true):designs.length?null:empty("Save your favorites","Tap the heart on a look to keep it here and help personalize future picks.",()=>navigate(pages[0]),"Explore matches",true)}
        </>}
      </>}
    </main>
    {dialog?.kind==="tools"&&<WardrobeTools data={full} busy={busy}
      edit={piece=>setDialog({kind:"edit",piece})} mark={async(p,on)=>!!await write({op:"typeExample",id:p.id,photo:p.photo,kind:p.kind,on})} close={close} start={dialog.start} testing={dialog.testing} selection={dialog.pieces} commit={cleanup} changeSamples={toggleSamples}/>}
    {dialog?.kind==="settings"&&<Settings current={active} cloud={cloud} install={install} choice={{avatar:section,filter:collection}}
      close={()=>{install.show(false);close()}} save={applySettings} appearance={appearance} basket={openBasket}
      guide={()=>{install.show(false);close();guideFailed(false);showGuide(true)}}/>}
    {dialog?.kind==="laundry"&&settings.laundry&&<Laundry pieces={full.pieces.filter(p=>p.inLaundry)} close={close} busy={busy}
      clean={ps=>void wash(ps,false)} browse={()=>{changeSource(mine);navigate("Wardrobe")}}/>}
    {dialog?.kind==="compare"&&<Comparison photo={draft} profile={profile} stock={allPieces} section={section} list={compared} close={close} plan={plan} open={enterRoom} remove={i=>{
      compare({...compareList,[section]:compared.filter((_,j)=>j!==i)})
      if(compared.length<=1)close()
    }}/>}
    {dialog?.kind==="method"&&<Modal title="How matches are ranked" close={close}><div className="inset"><h2>How matches are ranked</h2>
      <p className="copy">The match percentage is a style score. It reflects how well the colors, patterns, fit and dress level work together for the occasion.</p>
      <p className="copy">Drape keeps every locked item, filters out clashes and favors your preferred styles, favorite pieces, swipes, wear ratings and saved looks. It prioritizes variety in the top three. If only one look makes the cut, you’ll see one.</p>
      <p className="copy">Shuffle cycles through other strong combinations. Pick “My wardrobe” to use only your own clothes.</p>
    </div></Modal>}
    {dialog?.kind==="pick"&&<LockEditor close={close} items={items.filter(p=>availableForMatching(p))} chosen={chosen} change={ids=>{setLocks(ids);setRound(0);close()}}/>}
    {dialog?.kind==="taste"&&<StyleEditor section={section} styles={tastes??[]} busy={busy} close={close} save={async styles=>{
      if(await write({op:"taste",section,styles})){setRound(0);setDialog(undefined);notify("Style profile saved")}
    }}/>}
    {dialog?.kind==="bulk"&&<BulkAdd tagging={collection==="Both"} owned={full.pieces} files={dialog.files} section={dialog.target} worn={dialog.worn} close={close}
      save={async(piece,file,edit)=>!!await storePiece(piece,file,edit)}
      finish={(count,target)=>{if(collection!=="Both"&&collection!==target){setDialog(undefined);notify("Items saved. Choose Both in Settings → Profile to see them.");return}changeSource(mine);restartOverview(v=>v+1);navigate("Wardrobe");notify(count+" "+(count===1?"item":"items")+" added")}}/>}
    {dialog?.kind==="edit"&&<Modal wide title={dialog.piece?"Edit item":"Add an item"} close={close}>
      <EditItem key={dialog.piece?JSON.stringify(dialog.piece):"add"} reload={piece=>{setIssue(undefined);setDialog({kind:"edit",piece})}} tagging={collection==="Both"} entry={dialog.entry} avatarSection={section} preview3D={settings.use3D} bulk={dialog.piece?undefined:bulk} pieces={full.pieces} profiles={full.profiles} section={defaultTag} piece={dialog.piece} busy={busy} affected={[...data.saved,...full.designs].some(s=>s.ids.includes(dialog.piece?.id||""))} submit={savePiece} remove={()=>dialog.piece&&remove(dialog.piece)}/>
    </Modal>}
    {current&&<Modal tour="item" title={current.name} close={close}>
      <div className="inset item-info"><div className="item-img"><PieceImage p={current}/><Favorite p={current} full/></div>
        <div className="over">{sectionOf(current)} · {current.sample?"Sample · ":""}{current.group}</div><h2>{current.name}</h2>
        <div className="traits"><span className="color" style={{backgroundColor:palette[current.color]}}/>{current.color}<i/>{current.kind}<i/>{current.pattern}{!["Shoes","Accessories"].includes(current.group)&&<><i/>{current.fit}</>}</div>
        {current.fabricFamily&&<p className="hint">Fabric behavior · {fabricNames[current.fabricFamily]}</p>}
        {supportsBack(current.group)&&<PanelSummary piece={current}/>}
        <ItemHistory p={current} data={full}/>
        {!current.sample&&<div className="fit-memory"><b>How does it fit you?</b>
          <div className="pills">{(["Tight","Just right","Loose"] as const).map(v=><button key={v} disabled={busy} className="pill" aria-pressed={current.fitNote===v} onClick={async()=>{
            const piece={...current,fitNote:current.fitNote===v?undefined:v}
            const result=await write({op:"put",piece})
            if(result)setDialog({kind:"piece",piece:result.pieces.find(p=>p.id===piece.id)??piece})
          }}>{v}</button>)}</div>
          {(!current.brand||!current.size)&&<p className="hint">Add a brand and size in Edit item to use this note in Shopping.</p>}
        </div>}
        {availableForMatching(current)&&<Pairings p={current} items={current.sample?samples:data.pieces} pair={q=>{
          style(current,current.sample?demo:mine)
          setLocks([current.id,q.id])
        }}/>}
        <FitNote p={current} body={profile.measurements} usual={profile}/>
        <SizeDetails piece={current} pieces={full.pieces} body={full.profiles[section]?.measurements}/>
        {!current.sample&&<div className="item-actions">
          <ExportArt p={current}/>
          <button className="text" onClick={()=>setDialog({kind:"edit",piece:current})}><Pencil size={17}/>Edit item</button>
          <button className="text" disabled={busy} onClick={async()=>{if(await availability([current],!current.unavailable))close()}}>{current.unavailable?<><CirclePlay size={17}/>Resume matching</>:<><CirclePause size={17}/>Pause matching</>}</button>
          <button className="text tools-trash" disabled={busy} onClick={()=>review([current])}><Trash2 size={16}/>Delete</button>
        </div>}
        {!current.sample&&settings.laundry&&<button className="btn outline laundry-single" disabled={busy} onClick={async()=>{if(await wash([current],!current.inLaundry))close()}}>
          <WashingMachine size={17}/>{current.inLaundry?"Mark clean":"Send to laundry"}
        </button>}
        {current.inLaundry&&<p className="hint laundry-hint">In laundry. Mark clean before matching{current.unavailable?" and resume matching separately":""}.</p>}
        <button className="text plan-single" onClick={()=>plan({...fresh([current]),title:current.name})}><CalendarDays size={16}/>Plan or log this piece</button>
        <button className="btn dark full try-on" onClick={()=>tryItem(current)}><PersonStanding size={18}/>Try on</button>
        <button className="btn primary full" disabled={!availableForMatching(current)} onClick={()=>style(current)}><Sparkles size={18}/>Style this item</button>
        {!samplesHidden&&!current.sample&&availableForMatching(current)&&source!==mix&&<button className="text more-sample" onClick={()=>style(current,mix)}>Try with samples</button>}
      </div>
    </Modal>}
    {selected&&dialog?.kind==="look"&&<Modal tour="look" title={selected.title} wide close={close}>
      <div className={"detail theme"+dialog.index%3}>
        <div className="board"><Flatlay look={selected}/><Match score={selected.score}/></div>
        <div className="info"><div className="over">{selected.occasion}</div><h2>{selected.title}</h2>
          <h3>Why it works</h3>
          <p className="copy">{selected.score>=77?selected.why.join(" "):"This combination no longer matches the updated item details."}</p>
          <div className="outfit-idea">
            {tip&&<button className="text" onClick={()=>enterRoom({...fresh(selected.pieces),styling:tip.patch,suggested:true})}><Sparkles size={16}/>{tip.action}</button>}
            <button className="text" disabled={busy} onClick={()=>passSelected(selected)}>{voteOnLook?.like===false?"Undo pass":"Pass on this look"}</button>
          </div>
          {voteOnLook&&!voteOnLook.like&&<WhyPass stock={allPieces} key={keyOf(selected)} vote={voteOnLook} busy={busy} commit={async body=>!!await write(body)} label="Why pass?"/>}
          <div className="rows">{selected.pieces.map(p=><button key={p.id} onClick={()=>open(p)}><span className="tiny"><PieceImage p={p}/></span><span>{p.name}</span>{p.sample&&<small>Sample</small>}{p.inLaundry?<small>In laundry</small>:p.unavailable&&<small>Paused</small>}<ChevronRight size={16}/></button>)}</div>
          <button className="text plan-single" onClick={()=>pinLook({...fresh(selected.pieces),title:selected.title})}>+ Compare</button>{"   "}
          <button className="text plan-single" onClick={()=>plan({...fresh(selected.pieces),title:selected.title,suggested:true})}><CalendarDays size={17}/>Plan or log this look</button>
          <button className="btn primary full try-on" onClick={()=>enterRoom({...fresh(selected.pieces),suggested:true})}><PersonStanding size={18}/>Try on & customize</button>
          <button disabled={busy} className="btn dark full" onClick={()=>toggle(selected)}><Heart size={18} fill={liked(selected)?"currentColor":"none"}/>{liked(selected)?"Saved":"Save outfit"}</button>
        </div>
      </div>
    </Modal>}
    {guide&&<Tutorial samplesHidden={samplesHidden} finish={finishGuide} busy={busy} failed={guideError}/>}
    {lastRemoval&&<div className="removal-feedback" role="region" aria-label="Calendar undo"
      onMouseEnter={()=>holdUndo(true)} onMouseLeave={()=>holdUndo(false)}
      onFocus={()=>holdUndo(true)} onBlur={()=>holdUndo(false)}>
      <span role="status">Removed {describeRemoval(lastRemoval)} from calendar</span>
      <button className="text" disabled={busy} onClick={undoRemoval}><RotateCcw size={16}/>Undo</button>
      <button className="clear-query" aria-label="Dismiss undo" onClick={()=>undoHistory([])}><X size={17}/></button>
    </div>}
    {toast&&<Notice text={toast.text}/>}
  </Stars.Provider></SaveContext.Provider></TourScope>
}
