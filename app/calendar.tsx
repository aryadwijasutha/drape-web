"use client"
import {RatingEditor} from "./stylist"
import {useState} from "react"
import {CalendarPlus,Check,ChevronLeft,ChevronRight,Plus,Pencil,Trash2,Shirt,X} from "lucide-react"
import {type Piece,type Section} from "./catalog"
import {type Draft,type CustomLook,resolve,wear,validSelection} from "./closet"
import {type Entry,dayKey,prettyDay} from "./personal"
import {Modal,PieceImage,Collection,Rays} from "./ui"

type Props={initialDay?:string;section:Section;items:Piece[];saved:Draft[];draft:Draft;start?:Draft;entries:Entry[];busy:boolean;commit:(body:object)=>Promise<boolean>;open:(d:Draft)=>void}
function makeEntry(day:string,section:Section,d?:Draft):Entry{
  return {day,section,worn:false,id:"",title:d?.title?.slice(0,60)||"",ids:d?.ids??[],layout:d?.layout??{},styling:d?.styling,view:d?.view??"Illustrated"}
}
function snapshot(e:CustomLook):Draft{
  return {ids:e.ids,title:e.title,view:e.view,layout:e.layout,styling:e.styling}
}
function Thumbs({items}:{items:Piece[]}){
  return <div className="day-thumbs">{items.slice(0,5).map(p=><span key={p.id}><PieceImage p={p}/></span>)}{items.length>5&&<small>+{items.length-5}</small>}</div>
}
export function Calendar({initialDay,section,items,entries,saved,draft,start,commit,busy,open}:Props){
  const today=dayKey()
  const [day,setDay]=useState(initialDay||today)
  const [rating,rate]=useState<Entry>()
  const [editing,edit]=useState<Entry|undefined>(()=>start?makeEntry(today,section,start):undefined)
  const [confirm,ask]=useState(false)
  const date=new Date(day+"T12:00:00"),y=date.getFullYear(),m=date.getMonth()
  const offset=(new Date(y,m,1).getDay()+6)%7
  const days=new Date(y,m+1,0).getDate()
  const month=entries.filter(e=>e.day.slice(0,7)===day.slice(0,7))
  const daily=month.filter(e=>e.day===day)
  const selected=resolve(editing?.ids??[],items)
  const [source,setSource]=useState<"Pieces"|"Saved looks"|"Dressing room">("Pieces")
  const [include,setInclude]=useState(!items.some(p=>!p.sample))
  function begin(e:Entry){edit(e);ask(false);setSource("Pieces")}
  function useLook(d:Draft){if(editing)edit({...editing,...snapshot({...makeEntry(editing.day,section,d),title:d.title?.slice(0,60)||editing.title})})}
  async function save(e:Entry){
    if(e.worn&&e.day>today)return
    const title=e.title.trim()||resolve(e.ids,items).map(p=>p.name).join(" + ").slice(0,60)
    if(await commit({op:"schedule",entry:{...e,id:e.id||crypto.randomUUID(),title}})){setDay(e.day);edit(undefined)}
  }
  const picked=validSelection(selected,section)&&editing&&selected.length===editing.ids.length
  return <div className="planner">
    <div className="heading">
      <div><h1>Outfit calendar<Rays/></h1><p className="sub">{section} · {month.filter(e=>e.worn).length} worn · {month.filter(e=>!e.worn).length} planned this month</p></div>
      <button className="btn primary" onClick={()=>begin(makeEntry(day,section))}><CalendarPlus size={18}/>Add outfit</button>
    </div>
    <div className="calendar-grid">
      <section className="month">
        <div className="month-nav">
          <h2>{date.toLocaleDateString("en-GB",{month:"long",year:"numeric"})}</h2>
          <button className="text" onClick={()=>setDay(today)}>Today</button>
          {[-1,1].map(d=><button className="icon outline" key={d} aria-label={d===1?"Next month":"Previous month"} onClick={()=>setDay(dayKey(new Date(y,m+d,1)))}>{d===1?<ChevronRight size={18}/>:<ChevronLeft size={18}/>}</button>)}
        </div>
        <div className="month-days">
          {["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d=><b key={d}>{d}</b>)}
          {Array.from({length:offset},(_,i)=><span key={i}/>)}
          {Array.from({length:days},(_,i)=>{
            const key=dayKey(new Date(y,m,i+1)),list=month.filter(e=>e.day===key)
            const first=items.find(p=>p.id===list[0]?.ids[0])
            return <button key={key} className={key===today?"today":""} aria-pressed={key===day} aria-label={prettyDay(key)+", "+list.length+" outfits"} onClick={()=>setDay(key)}>
              {i+1}{first&&<span className="day-photo"><PieceImage p={first}/></span>}
              <span className="day-dots">{list.some(e=>e.worn)&&<i/>}{list.some(e=>!e.worn)&&<i className="planned"/>}</span>
            </button>
          })}
        </div>
        <div className="planner-key"><i/>Worn<i className="planned"/>Planned</div>
      </section>
      <section className="day-summary">
        <div className="section-title"><h2>{prettyDay(day)}</h2><button className="icon outline" aria-label="Add outfit to selected day" onClick={()=>begin(makeEntry(day,section))}><Plus size={18}/></button></div>
        {!daily.length&&<div className="day-empty"><Shirt size={36}/><h3>No outfits yet</h3><p>Choose a saved look or build one from your wardrobe.</p>
          <button className="btn outline" onClick={()=>begin(makeEntry(day,section))}>Plan a look</button>
          {day<=today&&<button className="text" onClick={()=>begin({...makeEntry(day,section),worn:true})}>Log what I wore</button>}</div>}
        {daily.map(e=><article key={e.id}>
          <div className="section-title"><span className={"entry-tag"+(e.worn?" worn-tag":"")}>{e.worn?"Worn":"Planned"}</span>
            <button className="text" onClick={()=>begin(e)}><Pencil size={15}/>Edit</button></div>
          <h3>{e.title}</h3><Thumbs items={resolve(e.ids,items)}/>
          <div className="day-actions">{e.day<=today&&<button className="text" disabled={busy} onClick={()=>save({...e,worn:!e.worn})}><Check size={16}/>{e.worn?"Undo wear":"Mark worn"}</button>}
          {e.worn&&<button className="text" onClick={()=>rate(e)}>{e.rating?"★ "+((e.rating.appearance+e.rating.confidence+e.rating.comfort)/3).toFixed(1)+" · Edit rating":"Rate outfit"}</button>}
          <button className="text" onClick={()=>open(snapshot(e))}>Try on</button></div>
        </article>)}
        <p className="hint">Only worn outfits count toward wear history and cost per wear.</p>
      </section>
    </div>
    {rating&&<RatingEditor entry={rating} commit={commit} busy={busy} close={()=>{if(!busy)rate(undefined)}}/>}
    {editing&&<Modal wide title="Outfit details" close={()=>{if(!busy)edit(undefined)}}>
      <div className="inset planner-form"><h2>{editing.id?"Edit outfit":"Add outfit"}</h2>
        <div className="split">
          <label className="field">Date<input type="date" value={editing.day} min="1900-01-01" max="9999-12-31" onChange={e=>edit({...editing,day:e.target.value,worn:editing.worn&&e.target.value<=today})}/></label>
          <label className="field">Outfit name<input value={editing.title} placeholder="Optional" maxLength={60} onChange={e=>edit({...editing,title:e.target.value})}/></label>
        </div>
        <div className="section-title">
          <div className="segments">{["Planned","Worn"].map((label,i)=><button key={label} disabled={!!i&&editing.day>today} aria-pressed={!!i===editing.worn} onClick={()=>edit({...editing,worn:!!i})}>{label}</button>)}</div>
          <button disabled={!picked||busy||!editing.day} className="btn primary" onClick={()=>save(editing)}><Check size={17}/>Save outfit</button>
        </div>
        <div className="chosen-pieces">
          {selected.length?selected.map(p=><button key={p.id} aria-label={"Remove "+p.name} onClick={()=>edit({...editing,ids:editing.ids.filter(id=>id!==p.id)})}>
            <span className="tiny"><PieceImage p={p}/></span>{p.name}{p.sample?" · Sample":""}<X size={14}/></button>):<p className="hint">Choose at least one piece to continue.</p>}
        </div>
        <div className="pills">{(["Pieces","Saved looks","Dressing room"] as const).map(s=><button key={s} className="pill" aria-pressed={s===source} onClick={()=>setSource(s)}>{s}</button>)}</div>
        {source==="Pieces"?<>
          {items.some(p=>!p.sample)&&<label className="check"><input type="checkbox" checked={include} onChange={e=>setInclude(e.target.checked)}/>Include samples</label>}
          <Collection mini mixed selected={editing.ids} items={items.filter(p=>!p.sample||include)} choose={p=>edit({...editing,ids:wear(selected,p).map(v=>v.id)})}/>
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
            if(await commit({op:"cancel",id:editing.id}))edit(undefined)
          }}><Trash2 size={16}/>{confirm?"Confirm removal":"Remove from calendar"}</button>
          {confirm&&<button className="text" onClick={()=>ask(false)}>Keep outfit</button>}
        </div>}
      </div>
    </Modal>}
  </div>
}
