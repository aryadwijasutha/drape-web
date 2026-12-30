"use client"
import {availableForMatching} from "./catalog"
import {useState,useEffect,useMemo} from "react"
import {Archive,CalendarPlus,Check,ChevronDown,Copy,Luggage,Plus,Shuffle,Trash2,X} from "lucide-react"
import {all,occasions,type Focus,type Piece,type Saved,type Section} from "./catalog"
import type {Draft} from "./closet"
import {resolve} from "./closet"
import {preferences,tripDate,type ClosetData} from "./advisor"
import {validDay,prettyDay} from "./personal"
import {ClimatePicker} from "./stylist"
import {PieceImage} from "./ui"
import {arrange,fromCalendar,snapshot,slot,validLook,luggage,startTrip,copyTrip,buildOptions,type HistoryTrip,type Slot,type TripSetup} from "./travel"
type Props={
  section:Section;stock:Piece[];items:Piece[];history:HistoryTrip[];saved:Saved[];myLooks:Draft[];data:ClosetData
  busy:boolean;commit:(payload:object)=>Promise<boolean>;open:(d:Draft)=>void;calendar:(date:string,trip?:{name:string;id:string})=>void
  cache:Record<string,TripSetup>;cacheKey:string;notify:(s:string)=>void
}
export function Trip({section,stock,items,history,saved,myLooks,data,busy,commit,open,calendar,cache,cacheKey,notify}:Props){
  const [form,set]=useState(()=>cache[cacheKey]??startTrip(section,"Mild"))
  const [show,expand]=useState(false)
  const [deleting,confirm]=useState("")
  const {name,day,climate,packed,extras,freshTops}=form
  const options=useMemo(()=>buildOptions(stock,preferences(items,data,section,"Pack a trip",climate),saved),[stock,items,data,section,climate,saved])
  const days=useMemo(()=>arrange(form.days,options,freshTops),[form.days,options,freshTops])
  const looks=myLooks.map(snapshot).filter(l=>validLook(l,items,section))
  const {pieces,missing,repeated,counts}=luggage(days,extras,items,section)
  const count=pieces.filter(p=>packed.includes(p.id)).length
  const invalid=days.flat().filter(c=>!validLook(c.look,items,section)).length
  const duration=days.length,total=days.flat().length
  const dates=validDay(day)&&day>="1900-01-01"&&day<="9999-12-17"
  const previous=useMemo(()=>fromCalendar(data.calendar,section),[data.calendar,section])
  const old=history.find(t=>t.id===form.id)
  const booked=data.calendar.some(e=>e.tripId&&e.tripId===form.id)
  const blocked=busy||invalid>0||missing.length>0||!dates
  useEffect(()=>{cache[cacheKey]={...form,days}},[form,cache,cacheKey,days])
  function change(patch:Partial<TripSetup>){set({...form,days,...patch})}
  function revise(i:number,row:Slot[]){change({days:days.map((r,k)=>k===i?row:r)})}
  function edit(i:number,j:number,cell:Slot){revise(i,days[i].map((s,k)=>k===j?cell:s))}
  function swap(i:number,j:number){
    const current=days[i][j]
    const next=arrange(days.map((row,d)=>d===i?row.map((s,k)=>k===j?{...s,look:undefined}:s):row),options,freshTops,{day:i,pos:j,ids:current.look?.ids??[]})
    if(!next[i][j].look){notify("No other match for this slot. Try a different occasion.");return}
    change({days:next})
  }
  function rebuild(patch:Partial<TripSetup>,goal?:Focus){
    change({...patch,days:days.map(row=>row.map(s=>({when:s.when,goal:goal??s.goal})))})
  }
  async function save(schedule=false){
    if(blocked)return
    const plan={...form,day,id:form.id||crypto.randomUUID(),name:name.trim()||"Trip · "+prettyDay(day),days:days.map(row=>row.map((s,j)=>({...s,when:s.when.trim()||"Outfit "+(j+1)}))),packed:pieces.filter(p=>packed.includes(p.id)).map(p=>p.id)}
    if(await commit({op:"saveTrip",plan,schedule})){
      set(plan);cache[cacheKey]=plan
      if(schedule)calendar(day)
      else notify(old?"Trip and checklist updated":"Trip saved to history")
    }
  }
  function load(plan:TripSetup){
    set(plan);confirm("");expand(false)
    notify(plan.id?"Opened saved trip":"New trip ready")
  }
  const goals=days.flat().map(s=>s.goal)
  function choose(value:Focus|"Mixed",label:string,onChange:(v:Focus)=>void){
    return <span className="select"><select aria-label={label} value={value} onChange={e=>onChange(e.target.value as Focus)}>{value==="Mixed"&&<option disabled>Mixed</option>}{[all,...occasions].map(v=><option key={v}>{v}</option>)}</select><ChevronDown size={15}/></span>
  }
  return <div className="trip">
    <div className="history-bar">
      <button className="text" aria-expanded={show} onClick={()=>expand(!show)}><Archive size={17}/>Trip history ({history.length+previous.length})<ChevronDown size={16}/></button>
      <button className="text" onClick={()=>load(startTrip(section,climate))}><Plus size={16}/>New trip</button>
    </div>
    {show&&<div className="itinerary-history">
      {!history.length&&!previous.length&&<p className="hint">Save a trip or plan it in your calendar to reuse the lineup here.</p>}
      {history.map(t=><div className="past-trip" key={t.id}>
        <div><b>{t.name}</b><p className="hint">{prettyDay(t.day)} · {t.days.length} days · {t.days.flat().length} outfits</p></div>
        <button className="text" onClick={()=>load(t)}>Open</button>
        {data.calendar.some(e=>e.tripId===t.id)&&<button className="text" onClick={()=>calendar(t.day,{id:t.id,name:t.name})}>View calendar</button>}
        <button className="text" onClick={()=>load(copyTrip(t))}><Copy size={15}/>Reuse</button>
        {deleting===t.id?<><button className="text" onClick={()=>confirm("")}>Cancel</button><button className="text delete" disabled={busy} onClick={async()=>{
          if(await commit({op:"forgetTrip",id:t.id})){
            if(form.id===t.id)change({id:""})
            confirm("");notify("Removed from history. Calendar entries are unchanged.")
          }
        }}>Delete from history</button><span className="hint">Calendar entries will stay. Use View calendar to remove them separately.</span></>:<button className="icon" aria-label={"Delete trip "+t.name} onClick={()=>confirm(t.id)}><Trash2 size={16}/></button>}
      </div>)}
      {previous.map(t=><div className="past-trip" key={t.day+"-"+t.name}>
        <div><b>{t.name}</b><p className="hint">{prettyDay(t.day)} · {t.days.length} days · From your calendar</p></div>
        <button className="text" onClick={()=>load(copyTrip(t))}><Copy size={15}/>Reuse</button>
      </div>)}
    </div>}
    <div className="trip-setup">
      <label className="field">Trip name<input maxLength={30} placeholder="Weekend away" value={name} onChange={e=>change({name:e.target.value})}/></label>
      <label className="field">Departure<input type="date" aria-invalid={!dates} min="1900-01-01" max="9999-12-17" value={day} onChange={e=>change({day:e.target.value})}/></label>
      <label className="field">Duration<span className="select"><select aria-label="Duration" value={duration} onChange={e=>change({days:Array.from({length:Number(e.target.value)},(_,i)=>days[i]??[slot(0,goals[0])])})}>{Array.from({length:14},(_,i)=><option key={i} value={i+1}>{i+1} {i?"days":"day"}</option>)}</select><ChevronDown size={16}/></span></label>
      <label className="field">Set all outfits{choose(goals.every(g=>g===goals[0])?goals[0]:"Mixed","Trip occasion",goal=>rebuild({},goal))}</label>
    </div>
    <div className="bag-settings">
      <ClimatePicker value={climate} change={value=>rebuild({climate:value})}/>
      <div className="segments" role="group" aria-label="Packing preference">
        <button aria-pressed={!freshTops} onClick={()=>freshTops&&rebuild({freshTops:false})}>Pack light</button>
        <button aria-pressed={freshTops} onClick={()=>!freshTops&&rebuild({freshTops:true})}>Prefer fresh tops</button>
      </div>
    </div>
    <p className="hint">Changing weather, packing preference or all occasions rebuilds the lineup. Edit a single slot below to keep the other outfits.</p>
    <div className="trip-head"><div><h2>{duration} {duration===1?"day":"days"} · {total} {total===1?"outfit":"outfits"} · {pieces.length} {pieces.length===1?"piece":"pieces"}</h2>
      <p className="hint">{pieces.some(p=>p.sample)?"Includes sample pieces. ":""}Save to keep the lineup and checklist across devices.</p></div>
      <div className="travel-buttons"><button className="btn outline" disabled={blocked} onClick={()=>save()}><Check size={16}/>{old?"Update trip":"Save trip"}</button>
      {booked?<button className="btn primary" onClick={()=>load(copyTrip({...form,days}))}>Reuse on new dates</button>:<button className="btn primary" disabled={blocked} onClick={()=>save(true)}><CalendarPlus size={17}/>Plan in calendar</button>}</div>
    </div>
    {booked&&<p className="travel-warning">Updating this packing list leaves scheduled outfits unchanged. <button className="text" onClick={()=>calendar(day,{id:form.id!,name:old?.name||name})}>Manage scheduled outfits</button></p>}
    {!dates&&<p className="travel-warning" role="alert">Choose a valid departure date before saving your trip.</p>}
    {missing.some(id=>extras.includes(id))&&<p className="travel-warning" role="alert">Remove unavailable spares from the packing list to save this trip.</p>}
    {invalid>0&&<p className="travel-warning" role="status">Check {invalid} {invalid===1?"outfit":"outfits"} below. A piece may be missing or unavailable for packing. Swap the look or change its occasion.</p>}
    <div className="trip-grid"><div>
      {days.map((row,i)=><section className="day-plan" key={i}>
        <div className="plan-line"><h3>Day {i+1} <span>{dates&&prettyDay(tripDate(day,i))}</span></h3>
          {row.length<4&&<button className="text" aria-label={"Add outfit to day "+(i+1)} onClick={()=>{
            const next=slot(row.length)
            next.when=["Morning","Afternoon","Evening","Night"].find(t=>!row.some(s=>s.when===t))??next.when
            revise(i,[...row,next])
          }}><Plus size={16}/>Add outfit</button>}
        </div>
        {row.map((s,j)=>{
          const key="Day "+(i+1)+" outfit "+(j+1)
          const ready=validLook(s.look,items,section)
          return <div key={j} className="travel-slot">
            <div className="time-controls">
              <input aria-label={key+" activity"} maxLength={24} value={s.when} placeholder={"Outfit "+(j+1)} onChange={e=>edit(i,j,{...s,when:e.target.value})}/>
              {choose(s.goal,key+" occasion",goal=>edit(i,j,{when:s.when,goal}))}
              {row.length>1&&<button className="icon" aria-label={"Remove "+key} onClick={()=>revise(i,row.filter((_,k)=>k!==j))}><X size={16}/></button>}
            </div>
            <div className="look-slot">
              {ready&&s.look?<button className="preview-slot" onClick={()=>open(s.look!)}>
                <div className="day-thumbs">{resolve(s.look.ids,items).map(p=><span key={p.id} title={p.name}><PieceImage p={p}/></span>)}</div>
                <b>{s.look.title}</b>
              </button>:<p className="hint">{s.look?"This look needs a replacement.":"No strong match. Try another occasion."}</p>}
              <div className="swap">
                <button className="text" aria-label={"Swap "+key} onClick={()=>swap(i,j)}><Shuffle size={15}/>Swap</button>
                {looks.length>0&&<span className="select"><select aria-label={"Choose saved look for "+key} value="" onChange={e=>edit(i,j,{...s,look:looks[+e.target.value]})}>
                  <option value="" disabled>Choose look</option>{looks.map((l,k)=><option key={k} value={k}>{l.title}</option>)}
                </select><ChevronDown size={14}/></span>}
              </div>
            </div>
          </div>
        })}
      </section>)}
    </div><aside>
      <h3><Luggage size={19}/>Packing list · {count}/{pieces.length}</h3>
      <progress value={count} max={Math.max(1,pieces.length)}/>
      <p className="hint">Pack each piece once. The number shows how often you’ll wear it.</p>
      {pieces.map(p=><div className="pack-row" key={p.id}>
        <label className="check"><input type="checkbox" checked={packed.includes(p.id)} onChange={e=>change({packed:e.target.checked?[...packed,p.id]:packed.filter(id=>id!==p.id)})}/>
        <span className="tiny"><PieceImage p={p}/></span><span>{p.name}{p.sample&&<small className="sample-label">Sample</small>}</span><small>{counts.has(p.id)?counts.get(p.id)+"×":"Spare"}</small></label>
        {extras.includes(p.id)&&<button className="icon" aria-label={"Remove spare "+p.name} onClick={()=>change({extras:extras.filter(id=>id!==p.id)})}><X size={14}/></button>}
      </div>)}
      {missing.filter(id=>extras.includes(id)).map(id=><button className="text delete" key={id} onClick={()=>change({extras:extras.filter(x=>x!==id)})}>Remove unavailable spare</button>)}
      {extras.length<30&&<span className="select spare-select"><select aria-label="Add spare piece" value="" onChange={e=>change({extras:[...extras,e.target.value]})}>
        <option value="" disabled>Add a spare piece</option>{stock.filter(p=>availableForMatching(p)&&!pieces.some(q=>q.id===p.id)).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
      </select><ChevronDown size={16}/></span>}
      {repeated.length>0&&<p className="travel-warning">Plan a wash or rewear for {repeated.map(p=>p.name).join(", ")}. Add a spare or choose another outfit if needed.</p>}
      {blocked&&!busy&&<p className="travel-warning" role="status">{!dates?"Check the departure date.":invalid?"Replace incomplete outfits above to save the list.":"Remove unavailable spares to save the list."}</p>}
      <button className="text save-list" disabled={blocked} onClick={()=>save()}><Check size={16}/>Save packing list</button>
    </aside></div>
  </div>
}
