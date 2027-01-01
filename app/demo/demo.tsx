"use client"
import {TourScope,HeaderTour} from "../section-tour"
import {demoPages} from "../section-guides"
import {useRoomExit} from "../leave-room"
import {Notice} from "../feedback-ui"
import {useState,useEffect} from "react"
import {LoaderCircle,Bookmark,CalendarDays,Luggage,PersonStanding,RotateCcw,X} from "lucide-react"
import {catalogSamples,visibleSamples,type CollectionFilter,type Saved,type Section} from "../catalog"
import {type Draft,type CustomLook} from "../closet"
import {type TripSetup} from "../travel"
import {type Removal,describeRemoval} from "../calendar-actions"
import {Brand,Modal,Rays} from "../ui"
import {DemoSettings} from "./demo-settings"
import {Room,Designs} from "../room"
import {Calendar} from "../calendar"
import {Comparison} from "../stylist"
import {Trip} from "../trip"
import {applyDemo,demoStart,initialDemo,samples,type DemoState} from "./session"

const tabs=[
  ["room","Dressing room",PersonStanding],
  ["planner","Planner",CalendarDays],
  ["trip","Pack a trip",Luggage],
  ["saved","Saved",Bookmark]
] as const
type Page=typeof tabs[number][0]
type Plan={start?:Draft;day?:string;trip?:{id:string;name:string}}
type Initial=ReturnType<typeof demoStart>
const bookmarks:Saved[]=[]

export function Demo({signedIn}:{signedIn:boolean}){
  const [initial,init]=useState<Initial>()
  const [revision,reset]=useState(0)
  useEffect(()=>{
    init(demoStart(window.location.search))
    // A back/forward cache restore should also start a clean demo.
    function restore(event:PageTransitionEvent){if(event.persisted)reset(n=>n+1)}
    window.addEventListener("pageshow",restore)
    return ()=>window.removeEventListener("pageshow",restore)
  },[])
  if(!initial)return <main className="auth-check" role="status"><Brand/><span><LoaderCircle className="spin" size={18}/>Loading sample wardrobe…</span></main>
  return <Session signedIn={signedIn} key={revision} initial={initial} reset={()=>{reset(n=>n+1);window.scrollTo(0,0)}}/>
}

function Session({initial,reset,signedIn}:{signedIn:boolean;initial:Initial;reset:()=>void}){
  const {gate,leave}=useRoomExit()
  const [section,choose]=useState<Section>(initial.look.section)
  const [collection,filter]=useState<CollectionFilter>(initial.swap?initial.look.section:"Both")
  const [state,setState]=useState(()=>initialDemo(initial))
  const [profiles]=useState(()=>({Men:samples("Men",initial.look).profile,Women:samples("Women",initial.look).profile}))
  const [page,show]=useState<Page>(initial.planner?"planner":"room")
  const [context,setContext]=useState<Plan>({})
  const [cache]=useState<Record<string,TripSetup>>({})
  const [confirm,ask]=useState(false)
  const [compare,display]=useState(!!initial.compare)
  const [last,remember]=useState<Removal[]>()
  const [toast,say]=useState<{text:string}>()
  const [roomKey,reopen]=useState(0)
  const [entryEditor,openEditor]=useState(initial.editor)
  const [entrySizes,openSizes]=useState(initial.sizes)
  const [entryRotation,openRotation]=useState(initial.rotation)
  const [entrySwap,openSwap]=useState(!!initial.swap)
  const {data,draft,profile,saved,compared,trips}=state
  const items=catalogSamples
  function patch(change:Partial<DemoState>){
    setState(prev=>({...prev,...change}))
  }
  function notify(text:string){say({text})}
  useEffect(()=>{
    if(!toast)return
    const timer=setTimeout(()=>say(undefined),3200)
    return ()=>clearTimeout(timer)
  },[toast])
  function go(next:Page,plan:Plan={}){
    display(false);remember(undefined);say(undefined);show(next);setContext(plan)
    window.scrollTo(0,0)
  }
  function open(d:Draft){
    patch({draft:d});reopen(k=>k+1);go("room")
  }
  function plan(d:Draft){go("planner",{start:d})}
  async function commit(body:object){
    const next=applyDemo(state,body)
    if(!next){notify("Choose pieces from this sample wardrobe.");return false}
    remember(undefined)
    patch(next)
    return true
  }
  function remove(d:CustomLook){
    patch({saved:saved.filter(s=>s.id!==d.id),draft:d.id===draft.id?{...draft,id:undefined}:draft})
    notify("Look removed from this demo")
  }
  function pin(d:Draft){
    const key=(x:Draft)=>JSON.stringify([x.ids,x.styling,x.layout,x.view])
    if(compared.length>=4)notify("Remove a look before adding another")
    else if(compared.some(x=>key(x)===key(d)))notify("Already in comparison")
    else patch({compared:[...compared,d]})
    if(compared.length)display(true)
    else notify("First look added. Pick another to compare.")
  }
  const button=compared.length?<button className="text compare-open" onClick={()=>display(true)}>Compare ({compared.length})</button>:null

  return <TourScope account="demo"><div className="demo">
    <a href="#content" className="skip-link">Skip to content</a>
    <header><div className="shell demo-nav">
      <div className="demo-bar">
        <a href="/" aria-label="Drape home"><Brand/></a>
        <DemoSettings collection={collection} section={section} choose={(c,s)=>leave(()=>{
          filter(c)
          if(s!==section){profiles[section]=profile;choose(s);patch({section:s,profile:profiles[s]});go(page)}
        })}/>
        <a className="btn dark" href={signedIn?"/wardrobe":"/login"}>{signedIn?"My wardrobe":"Sign in"}</a>
      </div>
      <div className="demo-strip">
        <div className="demo-tabs" role="group" aria-label="Demo tools">
          {tabs.map(([key,label,Icon])=><button key={key} aria-pressed={page===key} onClick={()=>{if(page!==key)leave(()=>go(key))}}>
            <Icon size={17}/>{label}{key==="saved"&&saved.length>0?" ("+saved.length+")":""}
          </button>)}
        </div>
        <div className="demo-info"><HeaderTour topic={demoPages[page]}/><span title="Demo changes reset on refresh">Demo <span>· Resets on refresh</span></span>
          <button className="text" aria-label="Reset demo" title="Reset demo" onClick={()=>ask(true)}><RotateCcw size={16}/></button>
        </div>
      </div>
    </div></header>
    <main id="content" tabIndex={-1} className={"shell demo-main"+(page==="room"?" room-main":"")} key={section}>
      {page==="room"&&<Room demo gate={gate} openEditor={entryEditor} openSizes={entrySizes} openRotation={entryRotation} openSwap={entrySwap} onEditorOpen={()=>{openEditor(undefined);openSizes(undefined);openRotation(false);openSwap(false)}} key={roomKey} section={section} items={items} available={visibleSamples(collection)} source={<h2>Sample wardrobe</h2>}
        personal={data} profile={profile} draft={draft} saved={bookmarks} count={saved.length} change={draft=>patch({draft})}
        busy={false} commit={commit} notify={notify} plan={plan} compare={pin} comparison={button}/>}
      {page==="planner"&&<Calendar notify={notify} section={section} items={items} entries={data.calendar} saved={saved} draft={draft}
        start={context.start} initialDay={context.day} trip={context.trip} open={open} busy={false} commit={commit} removed={remember}/>}
      {page==="trip"&&<>
        <div className="heading"><h1>Pack a trip<Rays/></h1></div>
        <Trip section={section} items={items} stock={visibleSamples(collection)} data={data} history={trips} saved={bookmarks} myLooks={[draft,...saved]}
          cache={cache} cacheKey={section+collection} busy={false} notify={notify} commit={commit} open={open} calendar={(day,trip)=>go("planner",{day,trip})}/>
      </>}
      {page==="saved"&&<>
        <div className="heading"><h1>Saved looks<Rays/></h1>{button}</div>
        {saved.length?<Designs looks={saved} items={items} profile={profile} plan={plan} compare={pin} open={open} remove={remove}/>:
          <div className="demo-empty"><Bookmark size={34}/><h2>Save your first look</h2>
            <p>Choose “Save look” in the dressing room to use an outfit again in this demo.</p>
            <button className="btn primary" onClick={()=>go("room")}>Open dressing room</button>
          </div>}
      </>}
    </main>
    {confirm&&<Modal title="Reset demo" close={()=>ask(false)}><div className="inset">
      <h2>Reset the demo?</h2>
      <p className="muted">This clears your sample looks, avatars and plans. Your personal wardrobe stays untouched.</p>
      <div className="footer"><button className="btn outline" onClick={()=>ask(false)}>Cancel</button>
        <button className="btn primary" onClick={reset}>Reset demo</button></div>
    </div></Modal>}
    {compare&&<Comparison startRotating={!!initial.compare} list={compared} section={section} stock={items} profile={profile} open={open} plan={plan}
      close={()=>display(false)} remove={i=>{patch({compared:compared.filter((_,j)=>i!==j)});if(compared.length===1)display(false)}}/>}
    {last&&<div className="removal-feedback" role="region" aria-label="Calendar undo">
      <span role="status">Removed {describeRemoval(last)} from calendar</span>
      <button className="text" onClick={()=>commit({op:"calendarRemove",changes:last,undo:true})}><RotateCcw size={16}/>Undo</button>
      <button className="clear-query" aria-label="Dismiss undo" onClick={()=>remember(undefined)}><X size={17}/></button>
    </div>}
    {toast&&<Notice text={toast.text}/>}
  </div></TourScope>
}
