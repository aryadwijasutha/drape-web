"use client"
import {useEffect,useMemo,useState,useRef} from "react"
import {BulkAdd} from "./bulk"
import {Tutorial} from "./tutorial"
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
import {Ellipsis,ChevronDown,Luggage,ShieldCheck,CalendarDays,ShoppingBag,LockKeyhole,SlidersHorizontal,ChartPie,PersonStanding,ArrowLeftRight, Plus, Shirt, Heart, Sparkles, Shuffle, Pencil, Info, X, ChevronRight, CirclePause, CirclePlay, RotateCcw} from "lucide-react"
import {Brand, Rays, LookCard, Collection, EditItem, SectionSwitch, Modal, Menu, PieceImage, ItemTile, Flatlay, Match} from "./ui"
import {type Saved, type Piece, type Focus, all, keyOf, occasions, sampleSet, sectionOf, type Section, palette} from "./catalog"
import {rank,restore,type Look} from "./style"

import {Overview} from "./overview"
import {SizeDetails} from "./size-ui"
import {ExportArt} from "./art"
import {Room,Designs} from "./room"
import {defaults,resolve,wear,fresh,cleanStyle,type Draft,type CustomLook} from "./closet"
type Dialog = {kind:"bulk";target:Section;files:File[];worn:boolean}|{kind:"look",look:Look,index:number}|{kind:"pick"}|{kind:"taste"}|{kind:"piece",piece:Piece}|{kind:"edit",piece?:Piece}|{kind:"method"}|{kind:"compare"}
const pages=["Mix & Match","Wardrobe","Saved","Dressing Room","Overview","Calendar","Shopping"] as const
const sources=["Sample wardrobe","My wardrobe","Mine + samples"] as const
type Source=typeof sources[number]
type Page=typeof pages[number]
const tabs=[Sparkles,Shirt,Heart,PersonStanding,ChartPie,CalendarDays,ShoppingBag]
const mine=sources[1],demo=sources[0],mix=sources[2]
function minimal(look:Look):Saved {return {ids:look.ids,occasion:look.occasion,title:look.title}}

const prefKey=(key:string,section:Section)=>key+"."+section
function preferredSource(key:string,section:Section, pieces:Piece[]){
  const hasItems=pieces.some(p=>sectionOf(p)===section)
  try{
    const mode=localStorage.getItem(prefKey(key,section))
    if(!hasItems)return demo
    if(sources.some(x=>x===mode))return mode as Source
  }catch{}
  return hasItems?mine:demo
}
function needs(pieces:Piece[]){
  const active=pieces.filter(p=>!p.unavailable)
  const missing=["Tops","Bottoms"].filter(g=>!active.some(p=>p.group===g))
  if(!missing.length)return ""
  if(active.some(p=>p.group==="One-pieces"))return active.some(p=>["Shoes","Accessories","Layers"].includes(p.group))?"":"shoes, a layer or an accessory"
  return missing.length===2?"a top and a bottom":missing[0]==="Tops"?"a top":"a bottom"
}

function Navigation({page,navigate,trip,admin}:{page:Page;navigate:(p:Page)=>void;trip:()=>void;admin:boolean}){
  const [open,toggle]=useState(false)
  const anchor=useRef<HTMLButtonElement>(null)
  const menu=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if(!open)return
    function outside(e:Event){
      if(!menu.current?.contains(e.target as Node)&&!anchor.current?.contains(e.target as Node))toggle(false)
    }
    function escape(e:KeyboardEvent){if(e.key==="Escape"){toggle(false);anchor.current?.focus()}}
    document.addEventListener("pointerdown",outside)
    document.addEventListener("focusin",outside)
    document.addEventListener("keydown",escape)
    return ()=>{
      document.removeEventListener("pointerdown",outside)
      document.removeEventListener("focusin",outside)
      document.removeEventListener("keydown",escape)
    }
  },[open])
  function go(p:Page){toggle(false);navigate(p)}
  const extra=page==="Saved"||page==="Shopping"||page==="Calendar"
  return <nav aria-label="Main" className="main-links">
    {([4,1,0,3] as const).map(i=>{
      const p=pages[i],Icon=tabs[i]
      return <button key={p} aria-label={p} aria-current={p===page?"page":undefined} onClick={()=>go(p)}>
        <Icon size={19}/><span>{p}</span><span className="nav-short">{["Match","Closet","","Room","Home"][i]}</span>
      </button>
    })}
    <button className="more-link" ref={anchor} aria-controls={open?"other-links":undefined} aria-expanded={open}
      aria-current={extra?"page":undefined} onClick={()=>toggle(!open)}>
      <Ellipsis size={20}/><span>More</span><span className="nav-short">More</span><ChevronDown size={16}/>
    </button>
    {open&&<div className="other-links" id="other-links" ref={menu}>
      <button onClick={()=>go("Saved")} aria-current={page==="Saved"?"page":undefined}><Heart/>Saved looks</button>
      <button onClick={()=>go("Calendar")} aria-current={page==="Calendar"?"page":undefined}><CalendarDays/>Calendar</button>
      <button onClick={()=>{toggle(false);trip()}}><Luggage/>Pack a trip</button>
      <button onClick={()=>go("Shopping")} aria-current={page==="Shopping"?"page":undefined}><ShoppingBag/>Shopping</button>
      {admin&&<a href="/admin"><ShieldCheck/>Admin</a>}
    </div>}
  </nav>
}

export default function Home(){
  const cloud=useCloud()
  const install=useInstall()
  if(!cloud.session)return <Welcome cloud={cloud}/>
  return <Wardrobe key={cloud.session.account.tag} current={cloud.session} cloud={cloud} install={install}/>
}

function Wardrobe({current:active,cloud,install}:{current:SignedIn;cloud:Cloud;install:Install}){
  const full=active.wardrobe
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
    showGuide(false)
    if(action==="add")add()
    if(action==="samples"){changeSource(demo);setFocus(all);setPin("");modeChange("Top picks");navigate("Mix & Match")}
  }
  const [section,setSection]=useState<Section>(()=>{
    const preferred=full.member?.section
    if(preferred==="Men"||preferred==="Women")return preferred
    try{
      const last=localStorage.getItem(key+".section")
      if(last==="Men"||last==="Women")return last
    }catch{}
    return full.pieces.length&&full.pieces.every(p=>sectionOf(p)==="Women")?"Women":"Men"
  })
  const data=useMemo(()=>({pieces:full.pieces.filter(p=>sectionOf(p)===section),saved:full.saved}),[full,section])
  const samples=sampleSet(section)
  const [page,setPage]=useState<Page>("Overview")
  const [overviewVersion,restartOverview]=useState(0)
  const [drafts,setDrafts]=useState<Partial<Record<Section,Draft>>>({})
  const [session,setSession]=useState(0)
  const [source,setSource]=useState<Source>(()=>preferredSource(key,section,full.pieces))
  const [focus,setFocus]=useState<Focus>(all)
  const [locks,setLocks]=useState<string[]>([])
  const [start,setStart]=useState<Draft>()
  const [shelf,showShelf]=useState<"Outfits"|"Favorite clothes">("Outfits")
  function setPin(id:string){setLocks(id?[id]:[])}
  const [tripCache]=useState<Record<string,TripSetup>>({})
  const [mode,chooseMode]=useState<Mode>("Top picks")
  const [climate,setClimate]=useState<Climate>("Mild")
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
    setSource(s);setPin("");setRound(0);setFocus(all)
    try{localStorage.setItem(prefKey(key,section),s)}catch{}
  }
  function switchSection(target:Section,mode?:Source,scroll=true){
    setSection(target);setStart(undefined);setTripScope(undefined);undoHistory([])
    setSource(mode??preferredSource(key,target,full.pieces))
    setPin("");setRound(0);setFocus(all);setSignals(full.saved)
    setDialog(undefined)
    try{
      localStorage.setItem(key+".section",target)
      if(mode)localStorage.setItem(prefKey(key,target),mode)
    }catch{}
    if(scroll)window.scrollTo({top:0})
  }
  async function write(body:object,file?:Blob){
    try{return await cloud.save(body,file)}
    catch(e){notify(e instanceof Error&&!(e instanceof TypeError)?e.message:"Couldn’t save. Please try again.")}
  }
  const allPieces=useMemo(()=>[...data.pieces,...samples],[data.pieces,samples])
  const items=source===demo?samples:source===mine?data.pieces:allPieces
  const chosen=resolve(locks,items)
  const anchor=chosen[0]
  const tastes=full.tastes[section]
  const activeMode=page===pages[0]?mode:"Top picks"
  const weather=activeMode==="Today"?climate:"Mild"
  const prefs=useMemo(()=>preferences(allPieces,full,section,activeMode,weather),[allPieces,full,section,activeMode,weather])
  const needRanking=page==="Mix & Match"&&mode!=="Pack a trip"||!drafts[section]&&(page==="Calendar"||page==="Dressing Room")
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
  function shortcut(next:Mode){
    setPin("");setFocus(all);modeChange(next)
    changeSource(data.pieces.length?mine:demo)
    navigate("Mix & Match")
  }
  const starred=allPieces.filter(p=>full.favorites.includes(p.id))
  async function toggleStar(p:Piece){
    const on=!full.favorites.includes(p.id)
    if(await write({op:"favorite",id:p.id,on})){
      setRound(0);notify(on?"Added to favorite clothes":"Removed from favorite clothes")
    }
  }
  const bookmarks=useMemo(()=>data.saved.map(s=>restore(s,allPieces)).filter((look):look is Look=>!!look),[data.saved,allPieces])
  const designs=full.designs.filter(d=>d.section===section&&d.ids.every(id=>allPieces.some(p=>p.id===id)))
  const totalSaved=designs.length+bookmarks.length
  const profile=full.profiles[section]??defaults(section)
  const draft=drafts[section]??fresh(looks[0]?.pieces??items.filter(p=>!p.unavailable).slice(0,1))
  function changeDraft(next:Draft){setDrafts(prev=>({...prev,[section]:next}))}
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
    setStart(undefined);setInitialDay(undefined);setTripScope(undefined)
    if(to===pages[0])setSignals(data.saved)
    setPage(to);setDialog(undefined);window.scrollTo({top:0})
  }
  async function availability(pieces:Piece[],paused:boolean){
    const ids=pieces.map(p=>p.id)
    if(!await write({op:"availability",section,ids,paused}))return false
    if(paused)setLocks(prev=>prev.filter(id=>!ids.includes(id)))
    setRound(0)
    notify((paused?"Paused ":"Resumed ")+ids.length+(ids.length===1?" item":" items")+" for matching")
    return true
  }
  function plan(d:Draft){navigate("Calendar");setStart(d)}
  function bulk(files:File[]=[],target=section,worn=false){setDialog({kind:"bulk",files,target,worn})}
  function add(){setDialog({kind:"edit"})}
  function open(p:Piece){setDialog({kind:"piece",piece:p})}
  function style(p:Piece,which?:Source){
    if(!which&&selected&&selected.pieces.some(i=>i.sample)&&selected.pieces.some(i=>!i.sample))which=mix
    if(which)changeSource(which)
    else if(!items.some(x=>x.id===p.id))changeSource(p.sample?demo:mine)
    chooseMode("Top picks");setPin(p.id);setRound(0);setFocus(all);navigate(pages[0])
  }
  function filter(o:Focus){
    setFocus(o);setRound(0);setSignals(data.saved)
  }
  async function savePiece(p:Piece,file?:Blob){
    const editing=data.pieces.some(i=>i.id===p.id)
    const next=await write({op:"put",piece:p},file)
    if(!next)return
    if(editing&&(p.unavailable||sectionOf(p)!==section||data.pieces.find(x=>x.id===p.id)?.group!==p.group))setLocks(prev=>prev.filter(x=>x!==p.id))
    if(page===pages[4]){
      if(sectionOf(p)!==section)switchSection(sectionOf(p),mine)
      else if(!editing&&source===demo)changeSource(mine)
      if(!editing)restartOverview(v=>v+1)
      setDialog(undefined);notify(editing?"Item updated":p.name+" added to your wardrobe")
      return
    }
    if(sectionOf(p)!==section){
      switchSection(sectionOf(p),mine);setPage(pages[1])
      notify((editing?"Item moved to ":"Item added to ")+sectionOf(p))
      return
    }
    if(page===pages[3]&&!editing){
      const current=resolve(draft.ids,allPieces,draft.styling)
      changeSource(current.some(i=>i.sample)?mix:mine)
      const nextWorn=wear(current,p);changeDraft({...draft,styling:cleanStyle(draft.styling,nextWorn),ids:nextWorn.map(i=>i.id)})
      setSession(n=>n+1);setDialog(undefined);notify(p.name+" added and tried on")
      return
    }
    if(!editing||source===demo)changeSource(mine)
    if(!editing){
      const enough=!needs(next.pieces.filter(item=>sectionOf(item)===section))
      if(enough&&page===pages[0]){setPin("");setPage(pages[0]);window.scrollTo({top:0})}
      else navigate(pages[1])
    }

    setDialog(undefined);setRound(0)
    notify(editing?"Item updated":p.name+" added to your wardrobe")
  }
  async function remove(p:Piece){
    if(await write({op:"delete",id:p.id})){
      setLocks(prev=>prev.filter(x=>x!==p.id))
      setDialog(undefined);setRound(0);notify("Item removed")
    }
  }
  const current=dialog?.kind==="piece"?dialog.piece:undefined
  const selected=dialog?.kind==="look"?dialog.look:undefined
  const missing=needs(items)
  const ready=!missing
  const sourceToggle=<Menu label={source} options={data.pieces.length?sources:sources.slice(0,2)} value={source} onPick={changeSource} className="source"/>
  const needsMore=source===mine&&items.length>0&&!ready
  function showCards(list:Look[],saved=false){
    const single=list.length===1?list[0]:undefined
    function note(l:Look){
      if(saved||mode!=="Rediscover"&&mode!=="Today")return
      const least=neglected(l.pieces,full)[0]
      return least?least.p.name+" · "+(least.last?"Last worn "+prettyDay(least.last):"Never logged"):undefined
    }
    return <div className={"outfits"+(single?" single":"")} key={[page,section,focus,round,...locks,source].join("_")}>{list.map((l,i)=><LookCard plan={()=>plan({...fresh(l.pieces),title:l.title})} tryOn={()=>enterRoom(fresh(l.pieces))} note={note(l)} compare={()=>pinLook({...fresh(l.pieces),title:l.title})} key={keyOf(l)} look={l} index={i} liked={liked(l)} showOrigin={saved||source===mix} onLike={()=>toggle(l)} open={()=>setDialog({kind:"look",look:l,index:i})}/>)}{single&&<section className="single-description"><h2>Why it works</h2><p className="copy">{single.score>=77?single.why.join(" "):"This outfit no longer meets the match threshold after your edits."}</p><div className="single-items">{single.pieces.map(p=><button key={p.id} onClick={()=>open(p)}><span className="tiny"><PieceImage p={p}/></span>{p.name}{p.sample&&<small>Sample</small>}</button>)}</div></section>}</div>
  }
  function empty(title:string,detail:string,action:()=>void,label:string,heart=false){
    return <div className="empty">
      <div className="symbol">{heart?<Heart/>:<Shirt/>}</div><h2>{title}</h2><p>{detail}</p>
      <button className="btn primary" onClick={action}>{label}</button>
      {needsMore&&page===pages[0]&&<button className="text" onClick={()=>style(anchor||items.find(x=>!x.unavailable)!,mix)} disabled={!anchor&&!items.some(x=>!x.unavailable)}>Try with samples</button>}
    </div>
  }
  return <Stars.Provider value={{ids:full.favorites,toggle:toggleStar,busy}}>
    <header><div className="shell bar">
      <div className="identity"><button className="home" onClick={()=>navigate("Overview")} aria-label="Drape home"><Brand/></button>
        <SectionSwitch section={section} change={switchSection} disabled={busy}/>
      </div>
      <Navigation page={page} navigate={navigate} trip={()=>shortcut("Pack a trip")} admin={active.account.admin}/>
      <div className="user-actions">
        <button className="btn dark add" aria-label="Add item" onClick={add}><Plus size={19} strokeWidth={2.1}/><span>Add item</span></button>
        <AccountButton guide={()=>{guideFailed(false);showGuide(true)}} current={active} cloud={cloud} install={install}/>
      </div>
    </div></header>
    <main className={"shell"+(page===pages[3]?" room-main":"")}>
      {cloud.error&&<div role="alert" className="warning">{cloud.error}<button className="text" disabled={cloud.refreshing||busy} onClick={cloud.refresh}>Try again</button></div>}
      {page===pages[4]&&<Overview busy={busy} mark={async e=>{if(await write({op:"schedule",entry:{...e,worn:true}}))notify("Wear logged for today")}} today={()=>shortcut("Today")} trip={()=>shortcut("Pack a trip")} key={overviewVersion} data={full} profile={()=>setDialog({kind:"taste"})} plan={()=>navigate("Calendar")} shop={()=>navigate("Shopping")} section={section} pieces={full.pieces} choose={p=>{
        if(sectionOf(p)!==section)switchSection(sectionOf(p),undefined,false)
        open(p)
      }} add={add}/>}
      {page==="Calendar"&&<Calendar trip={tripScope} removed={rememberRemoval} initialDay={initialDay} key={section} section={section} items={allPieces} saved={[...designs,...bookmarks.map(b=>({...fresh(b.pieces),title:b.title}))]} draft={draft} entries={full.calendar.filter(e=>e.section===section)} start={start} open={enterRoom} busy={busy} commit={async body=>!!await write(body)}/>}
      {page==="Shopping"&&<Shopping commit={async(payload,file)=>!!await write(payload,file)} key={section} section={section} data={full} owned={data.pieces} samples={samples} profiles={full.profiles} saved={data.saved} busy={busy} buy={async(piece,file)=>{
        const updated=await write({op:"put",piece},file)
        if(!updated)return false
        changeSource(mine);navigate("Wardrobe");notify(piece.name+" added to your wardrobe")
        return true
      }}/>}
      {page===pages[3]&&<Room personal={full} saved={data.saved} compare={pinLook} comparison={compareButton} plan={plan} key={section+session} section={section} profile={profile} items={allPieces} available={items} draft={draft} change={changeDraft} source={sourceToggle} busy={busy} add={add} notify={notify} commit={async body=>!!(await write(body))} count={designs.length}/>}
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
        {mode==="Pack a trip"?<Trip cache={tripCache} cacheKey={section+source} key={section+source} stock={items} section={section} items={allPieces} history={(full.trips??[]).filter(t=>t.section===section)} data={full} notify={notify}
          myLooks={[...(drafts[section]?[{...draft,title:"Dressing room"}]:[]),...designs,...bookmarks.map(l=>({...fresh(l.pieces),title:l.title}))]} saved={data.saved} commit={async body=>!!await write(body)} busy={busy} open={enterRoom} calendar={(day,trip)=>{navigate("Calendar");setInitialDay(day);setTripScope(trip);if(!trip)notify("Trip added to your calendar")}}/>:<>
        {mode==="Today"&&<div className="mode-tip"><ClimatePicker value={climate} change={setClimate}/><p className="hint">Choose today’s weather and occasion. Items worn in the past week get a lower priority.</p></div>}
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
        {mode==="Learn my taste"?<TasteDeck options={options??[]} stock={allPieces} section={section} data={full} busy={busy} commit={async body=>!!await write(body)}/>:looks.length?showCards(looks):
          ready?empty("No strong matches yet",anchor?"No strong look includes every locked piece. Try unlocking one or choosing a different occasion.":"The available pieces don’t pair well for this setting. Try a different occasion or add another piece.",
            anchor||focus!==all?()=>{filter(all);setPin("")}:add,anchor||focus!==all?"Reset filters":"Add item"):
            empty(items.length?"Complete your wardrobe":"Start your wardrobe",section==="Women"&&!items.length?"Add a top and a bottom, or style a dress with shoes, a layer or an accessory.":"Add "+missing+" to get your first matches.",add,"Add item")}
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
          {source===demo?<button className="btn outline" onClick={()=>changeSource(mine)}><ArrowLeftRight size={17}/>My wardrobe</button>:
          items.length>0&&<button className="btn primary" onClick={()=>navigate(pages[0])}><Sparkles size={18}/>See matches</button>}
        </div>
        <button className="btn outline bulk-action" onClick={()=>bulk()}><Plus size={17}/>Bulk add photos</button>
        {needsMore&&<div className="helper"><span>Add {missing} to start matching your own pieces.</span>{items.some(x=>!x.unavailable)&&<button className="text" onClick={()=>style(items.find(x=>!x.unavailable)!,mix)}>Try with samples</button>}</div>}
        {items.length>0?<Collection manage={items.some(p=>!p.sample)?{save:availability,busy}:undefined} items={items} choose={open} mixed={source===mix} add={source===demo?undefined:add} key={section+source}/>:empty("Your first piece",section==="Women"?"Start with a top and a bottom, or pair a dress with shoes, a layer or an accessory.":"Take a photo of a shirt or a pair of pants to start your wardrobe.",add,"Add item")}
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
    {dialog?.kind==="compare"&&<Comparison photo={draft} profile={profile} stock={allPieces} section={section} list={compared} close={close} plan={plan} open={enterRoom} remove={i=>{
      compare({...compareList,[section]:compared.filter((_,j)=>j!==i)})
      if(compared.length<=1)close()
    }}/>}
    {dialog?.kind==="method"&&<Modal title="How matches are ranked" close={close}><div className="inset"><h2>How matches are ranked</h2>
      <p className="copy">The match percentage is a style score. It reflects how well the colors, patterns, fit and dress level work together for the occasion.</p>
      <p className="copy">Drape keeps every locked item, filters out clashes and favors your preferred styles, favorite pieces, swipes, wear ratings and saved looks. It prioritizes variety in the top three. If only one look makes the cut, you’ll see one.</p>
      <p className="copy">Shuffle cycles through other strong combinations. Pick “My wardrobe” to use only your own clothes.</p>
    </div></Modal>}
    {dialog?.kind==="pick"&&<LockEditor close={close} items={items.filter(p=>!p.unavailable)} chosen={chosen} change={ids=>{setLocks(ids);setRound(0);close()}}/>}
    {dialog?.kind==="taste"&&<StyleEditor section={section} styles={tastes??[]} busy={busy} close={close} save={async styles=>{
      if(await write({op:"taste",section,styles})){setRound(0);setDialog(undefined);notify("Style profile saved")}
    }}/>}
    {dialog?.kind==="bulk"&&<BulkAdd files={dialog.files} section={dialog.target} worn={dialog.worn} close={close}
      save={async(piece,file)=>!!await write({op:"put",piece},file)}
      finish={(count,target)=>{switchSection(target,mine);restartOverview(v=>v+1);navigate("Wardrobe");notify(count+" "+(count===1?"item":"items")+" added")}}/>}
    {dialog?.kind==="edit"&&<Modal wide title={dialog.piece?"Edit item":"Add an item"} close={close}>
      <EditItem bulk={dialog.piece?undefined:bulk} pieces={full.pieces} profiles={full.profiles} section={section} piece={dialog.piece} busy={busy} affected={[...data.saved,...full.designs].some(s=>s.ids.includes(dialog.piece?.id||""))} submit={savePiece} remove={()=>dialog.piece&&remove(dialog.piece)}/>
    </Modal>}
    {current&&<Modal title={current.name} close={close}>
      <div className="inset item-info"><div className="item-img"><PieceImage p={current}/><Favorite p={current} full/></div>
        <div className="over">{sectionOf(current)} · {current.sample?"Sample · ":""}{current.group}</div><h2>{current.name}</h2>
        <div className="traits"><span className="color" style={{backgroundColor:palette[current.color]}}/>{current.color}<i/>{current.kind}<i/>{current.pattern}{!["Shoes","Accessories"].includes(current.group)&&<><i/>{current.fit}</>}</div>
        <ItemHistory p={current} data={full}/>
        {!current.sample&&<div className="fit-memory"><b>How does it fit you?</b>
          <div className="pills">{(["Tight","Just right","Loose"] as const).map(v=><button key={v} disabled={busy} className="pill" aria-pressed={current.fitNote===v} onClick={async()=>{
            const piece={...current,fitNote:current.fitNote===v?undefined:v}
            const result=await write({op:"put",piece})
            if(result)setDialog({kind:"piece",piece:result.pieces.find(p=>p.id===piece.id)??piece})
          }}>{v}</button>)}</div>
          {(!current.brand||!current.size)&&<p className="hint">Add a brand and size in Edit item to use this note in Shopping.</p>}
        </div>}
        {!current.unavailable&&<Pairings p={current} items={current.sample?samples:data.pieces} pair={q=>{
          style(current,current.sample?demo:mine)
          setLocks([current.id,q.id])
        }}/>}
        <FitNote p={current} body={profile.measurements}/>
        <SizeDetails piece={current} pieces={full.pieces} body={full.profiles[sectionOf(current)]?.measurements}/>
        {!current.sample&&<div className="item-actions">
          <ExportArt p={current}/>
          <button className="text" onClick={()=>setDialog({kind:"edit",piece:current})}><Pencil size={17}/>Edit item</button>
          <button className="text" disabled={busy} onClick={()=>savePiece({...current,unavailable:!current.unavailable})}>{current.unavailable?<><CirclePlay size={17}/>Resume matching</>:<><CirclePause size={17}/>Pause matching</>}</button>
        </div>}
        <button className="text plan-single" onClick={()=>plan({...fresh([current]),title:current.name})}><CalendarDays size={16}/>Plan or log this piece</button>
        <button className="btn dark full try-on" onClick={()=>tryItem(current)}><PersonStanding size={18}/>Try on</button>
        <button className="btn primary full" disabled={current.unavailable} onClick={()=>style(current)}><Sparkles size={18}/>Style this item</button>
        {!current.sample&&!current.unavailable&&source!==mix&&<button className="text more-sample" onClick={()=>style(current,mix)}>Try with samples</button>}
      </div>
    </Modal>}
    {selected&&dialog?.kind==="look"&&<Modal title={selected.title} wide close={close}>
      <div className={"detail theme"+dialog.index%3}>
        <div className="board"><Flatlay look={selected}/><Match score={selected.score}/></div>
        <div className="info"><div className="over">{selected.occasion}</div><h2>{selected.title}</h2>
          <h3>Why it works</h3>
          <p className="copy">{selected.score>=77?selected.why.join(" "):"This combination no longer matches the updated item details."}</p>
          <div className="rows">{selected.pieces.map(p=><button key={p.id} onClick={()=>open(p)}><span className="tiny"><PieceImage p={p}/></span><span>{p.name}</span>{p.sample&&<small>Sample</small>}{p.unavailable&&<small>Paused</small>}<ChevronRight size={16}/></button>)}</div>
          <button className="text plan-single" onClick={()=>pinLook({...fresh(selected.pieces),title:selected.title})}>+ Compare</button>{"   "}
          <button className="text plan-single" onClick={()=>plan({...fresh(selected.pieces),title:selected.title})}><CalendarDays size={17}/>Plan or log this look</button>
          <button className="btn primary full try-on" onClick={()=>enterRoom(fresh(selected.pieces))}><PersonStanding size={18}/>Try on & customize</button>
          <button disabled={busy} className="btn dark full" onClick={()=>toggle(selected)}><Heart size={18} fill={liked(selected)?"currentColor":"none"}/>{liked(selected)?"Saved":"Save outfit"}</button>
        </div>
      </div>
    </Modal>}
    {guide&&<Tutorial finish={finishGuide} busy={busy} failed={guideError}/>}
    {lastRemoval&&<div className="removal-feedback" role="region" aria-label="Calendar undo"
      onMouseEnter={()=>holdUndo(true)} onMouseLeave={()=>holdUndo(false)}
      onFocus={()=>holdUndo(true)} onBlur={()=>holdUndo(false)}>
      <span role="status">Removed {describeRemoval(lastRemoval)} from calendar</span>
      <button className="text" disabled={busy} onClick={undoRemoval}><RotateCcw size={16}/>Undo</button>
      <button className="clear-query" aria-label="Dismiss undo" onClick={()=>undoHistory([])}><X size={17}/></button>
    </div>}
    {toast&&<div popover="manual" ref={node=>{if(node&&!node.matches(":popover-open"))node.showPopover()}} className="toast" role="status">{toast.text}</div>}
  </Stars.Provider>
}
