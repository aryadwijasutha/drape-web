"use client"
import {useState,useEffect} from "react"
import {Bookmark,CalendarDays,Luggage,PersonStanding,RotateCcw,X} from "lucide-react"
import {sampleSet,type Saved,type Section} from "../catalog"
import {type Draft,type CustomLook} from "../closet"
import {type TripSetup} from "../travel"
import {type Removal,describeRemoval} from "../calendar-actions"
import {Brand,Modal,SectionSwitch,Rays} from "../ui"
import {Room,Designs} from "../room"
import {Calendar} from "../calendar"
import {Comparison} from "../stylist"
import {Trip} from "../trip"
import {applyDemo,demoStart,samples,type DemoState} from "./session"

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
  if(!initial)return <main className="shell" role="status">Loading sample wardrobe…</main>
  return <Session signedIn={signedIn} key={revision} initial={initial} reset={()=>{reset(n=>n+1);window.scrollTo(0,0)}}/>
}

function Session({initial,reset,signedIn}:{signedIn:boolean;initial:Initial;reset:()=>void}){
  const [section,choose]=useState<Section>(initial.look.section)
  const [stock,setStock]=useState(()=>({Men:samples("Men",initial.look),Women:samples("Women",initial.look)}))
  const [page,show]=useState<Page>(initial.planner?"planner":"room")
  const [context,setContext]=useState<Plan>({})
  const [cache]=useState<Record<string,TripSetup>>({})
  const [confirm,ask]=useState(false)
  const [compare,display]=useState(false)
  const [last,remember]=useState<Removal[]>()
  const [toast,say]=useState<{text:string}>()
  const [roomKey,reopen]=useState(0)
  const state=stock[section]
  const {data,draft,profile,saved,compared,trips}=state
  const items=sampleSet(section)
  function patch(change:Partial<DemoState>){
    setStock(prev=>({...prev,[section]:{...prev[section],...change}}))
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

  return <div className="demo">
    <header>
      <div className="shell demo-bar">
        <a href={signedIn?"/?preview=demo":"/"} aria-label="Drape home"><Brand/></a>
        <SectionSwitch section={section} change={s=>{choose(s);go(page)}}/>
        <a className="btn dark" href={signedIn?"/wardrobe":"/login"}>{signedIn?"My wardrobe":"Sign in"}</a>
      </div>
      <div className="shell demo-strip">
        <div className="demo-tabs" role="group" aria-label="Demo tools">
          {tabs.map(([key,label,Icon])=><button key={key} aria-pressed={page===key} onClick={()=>{if(page!==key)go(key)}}>
            <Icon size={17}/>{label}{key==="saved"&&saved.length>0?" ("+saved.length+")":""}
          </button>)}
        </div>
        <div className="demo-info"><span>Sample demo <span>· Resets on refresh</span></span>
          <button className="text" onClick={()=>ask(true)}><RotateCcw size={15}/>Reset demo</button>
        </div>
      </div>
    </header>
    <main className={"shell demo-main"+(page==="room"?" room-main":"")} key={section}>
      {page==="room"&&<Room key={roomKey} section={section} items={items} available={items} source={<h2>Sample wardrobe</h2>}
        personal={data} profile={profile} draft={draft} saved={bookmarks} count={saved.length} change={draft=>patch({draft})}
        busy={false} commit={commit} notify={notify} plan={plan} compare={pin} comparison={button}/>}
      {page==="planner"&&<Calendar section={section} items={items} entries={data.calendar} saved={saved} draft={draft}
        start={context.start} initialDay={context.day} trip={context.trip} open={open} busy={false} commit={commit} removed={remember}/>}
      {page==="trip"&&<>
        <div className="heading"><h1>Pack a trip<Rays/></h1></div>
        <Trip section={section} items={items} stock={items} data={data} history={trips} saved={bookmarks} myLooks={[draft,...saved]}
          cache={cache} cacheKey={section} busy={false} notify={notify} commit={commit} open={open} calendar={(day,trip)=>go("planner",{day,trip})}/>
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
      <p className="muted">This clears your sample looks, avatars and plans in both sections. Your personal wardrobe stays untouched.</p>
      <div className="footer"><button className="btn outline" onClick={()=>ask(false)}>Cancel</button>
        <button className="btn primary" onClick={reset}>Reset demo</button></div>
    </div></Modal>}
    {compare&&<Comparison list={compared} section={section} stock={items} profile={profile} open={open} plan={plan}
      close={()=>display(false)} remove={i=>{patch({compared:compared.filter((_,j)=>i!==j)});if(compared.length===1)display(false)}}/>}
    {last&&<div className="removal-feedback" role="region" aria-label="Calendar undo">
      <span role="status">Removed {describeRemoval(last)} from calendar</span>
      <button className="text" onClick={()=>commit({op:"calendarRemove",changes:last,undo:true})}><RotateCcw size={16}/>Undo</button>
      <button className="clear-query" aria-label="Dismiss undo" onClick={()=>remember(undefined)}><X size={17}/></button>
    </div>}
    {toast&&<div className="toast" role="status">{toast.text}</div>}
  </div>
}
