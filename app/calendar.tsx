"use client"
import {RatingEditor} from "./stylist"
import {useState,useRef} from "react"
import {CalendarDays,CalendarPlus,Check,ChevronLeft,ChevronRight,Copy,List,CheckSquare,Plus,Pencil,Trash2,Shirt,X,Luggage,PersonStanding} from "lucide-react"
import {type Piece,type Section} from "./catalog"
import {type Draft,type CustomLook,resolve,wear,validSelection,cleanStyle} from "./closet"
import {type Entry,dayKey,prettyDay,validDay} from "./personal"
import {Modal,PieceImage,Collection,Rays,SearchBox} from "./ui"
import {type Removal,countRemoved,describeRemoval,itemTitle,togglePieces} from "./calendar-actions"

type Props={notify:(message:string)=>void;initialDay?:string;trip?:{id:string;name:string};section:Section;items:Piece[];saved:Draft[];draft:Draft;start?:Draft;entries:Entry[];busy:boolean;commit:(body:object)=>Promise<boolean>;open:(d:Draft)=>void;removed:(changes:Removal[])=>void}
function makeEntry(day:string,section:Section,d?:Draft):Entry{
  return {day,section,suggested:d?.suggested,worn:false,id:"",title:d?.title?.slice(0,60)||"",ids:d?.ids??[],layout:d?.layout??{},styling:d?.styling,view:d?.view??"Illustrated"}
}
function snapshot(e:CustomLook):Draft{
  return {suggested:e.suggested,ids:e.ids,title:e.title,view:e.view,layout:e.layout,styling:e.styling}
}
function Thumbs({items}:{items:Piece[]}){
  return <div className="day-thumbs">{items.slice(0,5).map(p=><span key={p.id}><PieceImage p={p}/></span>)}{items.length>5&&<small>+{items.length-5}</small>}</div>
}
export function Calendar({notify,initialDay,trip,section,items,entries,saved,draft,start,commit,busy,open,removed}:Props){
  const today=dayKey()
  const detail=useRef<HTMLElement>(null)
  const [day,setDay]=useState(initialDay||today)
  const [rating,rate]=useState<Entry>()
  const [editing,edit]=useState<Entry|undefined>(()=>start?makeEntry(today,section,start):undefined)
  const [confirm,ask]=useState(false)
  const [copying,copy]=useState(false)
  const [agenda,showList]=useState(!!trip)
  const [scoped,scope]=useState(!!trip)
  const [filter,filterBy]=useState<"All"|"Planned"|"Worn">("All")
  const [term,search]=useState("")
  const [selecting,selectMode]=useState(false)
  const [selection,select]=useState<Removal[]>([])
  const [review,reviewChanges]=useState(false)
  const [failed,fail]=useState(false)
  const date=new Date(day+"T12:00:00"),y=date.getFullYear(),m=date.getMonth()
  const offset=(new Date(y,m,1).getDay()+6)%7
  const days=new Date(y,m+1,0).getDate()
  const month=entries.filter(e=>e.day.slice(0,7)===day.slice(0,7))
  const daily=month.filter(e=>e.day===day).sort((a,b)=>a.tripId&&a.tripId===b.tripId?a.title.localeCompare(b.title):0)
  const list=scoped&&trip?entries.filter(e=>e.tripId===trip.id):month
  const words=term.toLowerCase().trim().split(/\s+/)
  const visible=list.filter(e=>{
    if(filter!=="All"&&e.worn!==(filter==="Worn"))return false
    if(!term.trim())return true
    const label=[e.title,...resolve(e.ids,items).map(p=>[p.name,p.color,p.kind,p.brand].join(" "))].join(" ").toLowerCase()
    return words.every(word=>label.includes(word))
  })
    .sort((a,b)=>a.day.localeCompare(b.day)||(a.tripId&&a.tripId===b.tripId?a.title.localeCompare(b.title):0))
  const dates=[...new Set(visible.map(e=>e.day))]
  const selected=resolve(editing?.ids??[],items,editing?.styling)
  const [source,setSource]=useState<"Pieces"|"Saved looks"|"Dressing room">("Pieces")
  const [include,setInclude]=useState(!items.some(p=>!p.sample))
  const original=useRef(JSON.stringify(editing))
  function begin(e:Entry,duplicate=false){original.current=JSON.stringify(e);edit(e);copy(duplicate);ask(false);setSource("Pieces")}
  function useLook(d:Draft){if(editing)edit({...editing,...snapshot({...makeEntry(editing.day,section,d),title:d.title?.slice(0,60)||editing.title})})}
  function revealDay(next:string){
    setDay(next)
    if(window.matchMedia("(max-width:860px)").matches){
      requestAnimationFrame(()=>detail.current?.scrollIntoView({block:"start",behavior:window.matchMedia("(prefers-reduced-motion:reduce)").matches?"instant":"smooth"}))
    }
  }
  function changeDay(next:string){
    if(!validDay(next)||next<"1900-01-01")return
    setDay(next);scope(false);select([])
  }
  function resetFilters(){search("");filterBy("All");select([])}
  function changeView(next:boolean){
    showList(next);selectMode(false);resetFilters()
    if(!next)scope(false)
  }
  function picking(next:boolean){
    selectMode(next);select([]);if(next)showList(true)
  }
  async function save(e:Entry,fromForm=false){
    if(!validDay(e.day)||e.day<"1900-01-01"||e.worn&&e.day>today)return
    const title=e.title.trim()||itemTitle(e.ids,items)
    const wearing=resolve(e.ids,items,e.styling)
    if(await commit({op:"schedule",entry:{...e,styling:cleanStyle(e.styling,wearing),id:e.id||crypto.randomUUID(),title}})){
      notify((e.worn?"Wear logged for ":!fromForm?"Wear undone for ":"Outfit planned for ")+prettyDay(e.day))
      if(fromForm){edit(undefined);changeView(false);revealDay(e.day)}
    }
  }
  async function remove(changes:Removal[]){
    if(!changes.length||busy)return
    fail(false)
    if(await commit({op:"calendarRemove",changes,undo:false})){
      removed(changes);reviewChanges(false);picking(false);edit(undefined);ask(false)
    }else fail(true)
  }
  const dateOK=!!editing&&validDay(editing.day)&&editing.day>="1900-01-01"
  const picked=validSelection(selected,section)&&editing&&selected.length===editing.ids.length
  const complete=(set:Entry[])=>set.length>0&&set.every(e=>selection.some(c=>c.entry.id===e.id&&c.remove.length===e.ids.length))
  const {worn}=countRemoved(selection)
  const oneId=selection.length===1&&selection[0].remove.length===1?selection[0].remove[0]:undefined
  const repeated=oneId?visible.filter(e=>e.ids.includes(oneId)):[]
  const repeatedPiece=items.find(p=>p.id===oneId)
  const monthLabel=date.toLocaleDateString("en-GB",{month:"long",year:"numeric"})
  const monthNav=<div className="month-nav">
    <h2>{monthLabel}</h2>
    <button className="text" onClick={()=>{changeDay(today);changeView(false)}}>Today</button>
    {[-1,1].map(d=><button className="icon outline" key={d} disabled={d<0&&y===1900&&m===0||d>0&&y===9999&&m===11} aria-label={d===1?"Next month":"Previous month"} onClick={()=>changeDay(dayKey(new Date(y,m+d,1)))}>{d===1?<ChevronRight size={18}/>:<ChevronLeft size={18}/>}</button>)}
  </div>
  function entryCard(e:Entry){
    const record=selection.find(c=>c.entry.id===e.id)
    const full=record?.remove.length===e.ids.length
    const whole={entry:e,remove:e.ids}
    const label=e.title+" on "+prettyDay(e.day)
    return <article className={"plan-entry"+(record?" is-picked":"")} key={e.id}>
      <div className="entry-head">
        <span className={"entry-tag"+(e.worn?" worn-tag":"")}>{e.worn?"Worn":"Planned"}</span>
        {e.tripId&&<span className="trip-badge"><Luggage size={14}/>Trip</span>}
        <div className="entry-buttons">
          {selecting?<button className="text select-entry" aria-pressed={full} aria-label={"Select outfit "+label} onClick={()=>select(togglePieces(selection,[e]))}>
            <span className="pick-box">{full?<Check size={14}/>:record?"−":null}</span>Whole outfit</button>:<>
          <button className="text" aria-label={"Edit "+label} onClick={()=>begin(e)}><Pencil size={15}/>Edit</button>
          <button className="icon quick-delete" aria-label={"Remove outfit "+label+" from calendar"} title="Remove outfit from calendar" disabled={busy} onClick={()=>remove([whole])}><Trash2 size={18}/></button></>}
        </div>
      </div>
      <h3>{e.title}</h3>
      <div className="calendar-pieces">
        {resolve(e.ids,items).map(p=>{
          const active=!!record?.remove.includes(p.id)
          const action=selecting?(active?"Deselect ":"Select "):e.ids.length===1?"Remove only piece and outfit from calendar · ":"Remove from this outfit · "
          return <button key={p.id} className="calendar-piece" title={action+p.name} aria-label={action+p.name+" · "+label}
            aria-pressed={selecting?active:undefined} disabled={busy}
            onClick={()=>selecting?select(togglePieces(selection,[e],p.id)):remove([{entry:e,remove:[p.id]}])}>
            <PieceImage p={p}/><span>{selecting?(active?<Check size={14} strokeWidth={3}/>:null):<X size={14}/>}</span>
          </button>
        })}
      </div>
      {selecting&&record&&repeatedPiece&&repeated.length>1&&<button className="text same-piece" onClick={()=>select(togglePieces(selection,repeated,repeatedPiece.id))}>Select {repeatedPiece.name} in all {repeated.length} shown outfits</button>}
      {!selecting&&<div className="day-actions">
        {e.day<=today&&<button className="text" disabled={busy} onClick={()=>save({...e,worn:!e.worn})}><Check size={16}/>{e.worn?"Undo wear":"Mark worn"}</button>}
        {e.worn&&<button className="text" onClick={()=>rate(e)}>{e.rating?"★ "+((e.rating.appearance+e.rating.confidence+e.rating.comfort)/3).toFixed(1)+" · Edit rating":"Rate outfit"}</button>}
        <button className="text" onClick={()=>open(snapshot(e))}><PersonStanding size={16}/>Try on</button>
        <button className="text" title="Copy to another date" aria-label={"Copy "+label+" to another date"} onClick={()=>begin(makeEntry(e.day,section,snapshot(e)),true)}><Copy size={15}/>Copy</button>
      </div>}
    </article>
  }
  return <div className="planner">
    <div className="heading">
      <div><h1>Outfit calendar<Rays/></h1><p className="sub">{list.filter(e=>e.worn).length} worn · {list.filter(e=>!e.worn).length} planned {scoped?"on this trip":"this month"}</p></div>
      {!selecting&&<button className="btn primary" onClick={()=>begin(makeEntry(day,section))}><CalendarPlus size={18}/>Add outfit</button>}
    </div>
    <div className="planner-tools">
      <div className="segments" role="group" aria-label="Calendar view">
        <button aria-pressed={!agenda} onClick={()=>changeView(false)}><CalendarDays size={17}/>Month</button>
        <button aria-pressed={agenda} onClick={()=>changeView(true)}><List size={18}/>List</button>
      </div>
      {(list.length>0||selecting)&&<button className="btn outline select-plans" onClick={()=>picking(!selecting)}>{selecting?<><X size={17}/>Cancel</>:<><CheckSquare size={17}/>Select</>}</button>}
    </div>
    {!agenda?<div className="calendar-grid">
      <section className="month">
        {monthNav}
        <div className="month-days">
          {["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d=><b key={d}>{d}</b>)}
          {Array.from({length:offset},(_,i)=><span key={i}/>)}
          {Array.from({length:days},(_,i)=>{
            const key=dayKey(new Date(y,m,i+1)),list=month.filter(e=>e.day===key)
            const first=items.find(p=>p.id===list[0]?.ids[0])
            return <button key={key} className={key===today?"today":""} aria-pressed={key===day} aria-label={prettyDay(key)+", "+list.length+" outfits"} onClick={()=>revealDay(key)}>
              {i+1}{list.length>1&&<span className="day-count">{list.length}</span>}{first&&<span className="day-photo"><PieceImage p={first}/></span>}
              <span className="day-dots">{list.some(e=>e.worn)&&<i/>}{list.some(e=>!e.worn)&&<i className="planned"/>}</span>
            </button>
          })}
        </div>
        <div className="planner-key"><i/>Worn<i className="planned"/>Planned</div>
      </section>
      <section className="day-summary" ref={detail}>
        <div className="section-title"><h2>{prettyDay(day)}</h2><button className="icon outline" aria-label="Add outfit to selected day" onClick={()=>begin(makeEntry(day,section))}><Plus size={18}/></button></div>
        {!daily.length&&<div className="day-empty"><Shirt size={36}/><h3>No outfits yet</h3><p>Choose a saved look or build one from your wardrobe.</p>
          <button className="btn outline" onClick={()=>begin(makeEntry(day,section))}>Plan a look</button>
          {day<=today&&<button className="text" onClick={()=>begin({...makeEntry(day,section),worn:true})}>Log what I wore</button>}</div>}
        {daily.map(entryCard)}
        <p className="hint">{daily.length?"Removing pieces here keeps them in your wardrobe.":"Mark outfits worn to update wear history. Each piece counts once per day."}</p>
      </section>
    </div>:<section className="plan-list">
      {scoped&&trip?<div className="scoped-trip"><h2><Luggage size={20}/>{trip.name}</h2><button className="text" onClick={()=>{scope(false);resetFilters()}}>Show full month</button></div>:monthNav}
      <div className="agenda-filters">
        <div className="pills">{(["All","Planned","Worn"] as const).map(f=><button className="pill" key={f} aria-pressed={filter===f} onClick={()=>{filterBy(f);select([])}}>{f}</button>)}</div>
        <SearchBox term={term} change={t=>{search(t);select([])}} label="Search outfits or clothes"/>
      </div>
      {selecting&&<div className="batch-guidance"><span>Pick pieces or whole outfits to remove. Changing filters clears your selection.</span>
        {!!visible.length&&<button className="text" onClick={()=>select(togglePieces(selection,visible))}>{complete(visible)?"Clear all":"Select all outfits ("+visible.length+")"}</button>}
      </div>}
      {dates.map(key=>{
        const set=visible.filter(e=>e.day===key)
        return <div className="agenda-day" key={key}>
          <div className="agenda-date"><h3>{new Date(key+"T12:00:00").toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short",year:scoped?"numeric":undefined})}</h3>
            {selecting?<button className="text" onClick={()=>select(togglePieces(selection,set))}>{complete(set)?"Clear day":"Select day"}</button>:<button className="text" onClick={()=>begin(makeEntry(key,section))}><Plus size={15}/>Add outfit</button>}
          </div>
          <div className="agenda-entries">{set.map(entryCard)}</div>
        </div>
      })}
      {!dates.length&&<div className="day-empty"><Shirt size={34}/><h3>{list.length?"No matching outfits":"No outfits scheduled"}</h3>
        {list.length?<button className="text" onClick={resetFilters}>Clear filters</button>:<button className="text" onClick={()=>changeView(false)}>Back to month</button>}</div>}
      {selecting&&<div className="selection-dock">
        <b role="status">{selection.length?describeRemoval(selection):"Nothing selected"}</b>
        <button className="text" onClick={()=>picking(false)}>Cancel</button>
        <button className="btn danger" disabled={!selection.length||busy||selection.length>124} onClick={()=>{fail(false);reviewChanges(true)}}><Trash2 size={16}/>Remove</button>
        {selection.length>124&&<small>Select up to 124 outfits at once.</small>}
      </div>}
    </section>}
    {review&&<Modal title="Review removal" close={()=>!busy&&reviewChanges(false)}>
      <div className="inset"><h2>Remove {describeRemoval(selection)}?</h2>
        <p className="muted">Only the selected calendar entries will change. Your wardrobe, saved looks and trip plans will stay intact.</p>
        {worn>0&&<p className="worn-warning">{worn} worn {worn===1?"outfit is":"outfits are"} included. Wear counts and cost per wear will update.</p>}
        {failed&&<p role="alert">Couldn’t remove this selection. Close this window and check your calendar.</p>}
        <div className="footer"><button className="btn outline" disabled={busy} onClick={()=>reviewChanges(false)}>Cancel</button><button className="btn danger" disabled={busy} onClick={()=>remove(selection)}>Remove from calendar</button></div>
      </div>
    </Modal>}
    {rating&&<RatingEditor entry={rating} commit={commit} busy={busy} close={()=>{if(!busy)rate(undefined)}}/>}
    {editing&&<Modal wide tour="plan" title="Outfit details" close={()=>{if(!busy)edit(undefined)}}>
      <div className="inset planner-form" data-unsaved={JSON.stringify(editing)!==original.current}><h2>{editing.id?"Edit outfit":copying?"Copy outfit":"Add outfit"}</h2>{copying&&<p className="hint">Choose a date for the new copy. The original will stay on your calendar.</p>}
        <div className="split">
          <label className="field">Date<input type="date" aria-invalid={!dateOK} value={editing.day} min="1900-01-01" max="9999-12-31" onChange={e=>edit({...editing,day:e.target.value,worn:editing.worn&&e.target.value<=today})}/></label>
          <label className="field">Outfit name<input value={editing.title} placeholder="Optional" maxLength={60} onChange={e=>edit({...editing,title:e.target.value})}/></label>
        </div>
        {!dateOK?<p className="error" role="alert">Choose a valid date from 1900 onward.</p>:editing.day>today?<p role="status" className="plan-note">Future outfits are planned. You can mark this worn on {prettyDay(editing.day)}.</p>:null}
        {selected.length>0&&!picked&&<p className="error" role="alert">This combination can’t be saved. Remove conflicting pieces or choose a different outfit.</p>}
        <div className="section-title form-keep">
          <div className="segments">{["Planned","Worn"].map((label,i)=><button key={label} disabled={!!i&&editing.day>today} aria-pressed={!!i===editing.worn} onClick={()=>edit({...editing,worn:!!i})}>{label}</button>)}</div>
          <button disabled={!picked||busy||!dateOK} className="btn primary" onClick={()=>save(editing,true)}><Check size={17}/>{busy?"Saving…":"Save outfit"}</button>
        </div>
        <div className="chosen-pieces">
          {selected.length?selected.map(p=><button key={p.id} aria-label={"Remove "+p.name} onClick={()=>edit({...editing,suggested:undefined,ids:editing.ids.filter(id=>id!==p.id),title:editing.title===itemTitle(editing.ids,items)?"":editing.title})}>
            <span className="tiny"><PieceImage p={p}/></span>{p.name}{p.sample?" · Sample":""}<X size={14}/></button>):<p className="hint">Choose at least one piece to continue.</p>}
        </div>
        <div className="pills">{(["Pieces","Saved looks","Dressing room"] as const).map(s=><button key={s} className="pill" aria-pressed={s===source} onClick={()=>setSource(s)}>{s}</button>)}</div>
        {source==="Pieces"?<>
          {items.some(p=>!p.sample)&&<label className="check"><input type="checkbox" checked={include} onChange={e=>setInclude(e.target.checked)}/>Include samples</label>}
          <Collection mini mixed selected={editing.ids} items={items.filter(p=>!p.sample||include)} choose={p=>edit({...editing,suggested:undefined,ids:wear(selected,p).map(v=>v.id),title:editing.title===itemTitle(editing.ids,items)?"":editing.title})}/>
        </>:<div className="planner-looks">
          {(source==="Saved looks"?saved:[draft]).filter(d=>resolve(d.ids,items).length).map((d,i)=><button className="outline" key={i} onClick={()=>useLook({...d,ids:resolve(d.ids,items).map(p=>p.id)})}>
            <Thumbs items={resolve(d.ids,items)}/><b>{d.title||"Current outfit"}</b>
          </button>)}
          {source==="Saved looks"&&!saved.length&&<p className="hint">Save a match or a dressing room look to use it here.</p>}
          {source==="Dressing room"&&!resolve(draft.ids,items).length&&<p className="hint">Pick a piece in the dressing room first.</p>}
        </div>}
        {editing.id&&<div className="day-actions">
          <button className="text delete" disabled={busy} onClick={async()=>{
            if(!confirm){ask(true);return}
            const original=entries.find(x=>x.id===editing.id)
            if(original)await remove([{entry:original,remove:original.ids}])
          }}><Trash2 size={16}/>{confirm?"Confirm removal":"Remove from calendar"}</button>
          {confirm&&<button className="text" onClick={()=>ask(false)}>Keep outfit</button>}
        </div>}
      </div>
    </Modal>}
  </div>
}
