"use client"
import {useMemo,useState,type PointerEvent,useEffect} from "react"
import {X,Heart,Undo2,Sun,CloudRain,CloudSun,Snowflake,Star,CalendarPlus,ChevronDown,Luggage} from "lucide-react"
import {type Piece,type Section,type Focus,type Saved,all,occasions} from "./catalog"
import {type Preferences,type Climate,climates,dayKey,prettyDay,type Entry,type Rating} from "./personal"
import {type ClosetData,learn,signature,pack,tripDate} from "./advisor"
import {type Look} from "./style"
import {resolve,fresh,type Draft,type Profile} from "./closet"
import {Modal,Flatlay,PieceImage} from "./ui"
import {Figure} from "./figure"

type Commit=(payload:object)=>Promise<boolean>
export function RatingEditor({entry,close,busy,commit}:{entry:Entry;close:()=>void;busy:boolean;commit:Commit}){
  const [scores,set]=useState<Partial<Rating>>(entry.rating??{})
  const off=busy||!scores.comfort||!scores.confidence||!scores.appearance
  async function update(rating?:Partial<Rating>){if(await commit({op:"schedule",entry:{...entry,rating}}))close()}
  return <Modal title="Rate outfit" close={close}><div className="inset ratings">
    <h2>Rate outfit</h2><p className="muted">{entry.title} · {prettyDay(entry.day)}</p>
    {(["comfort","confidence","appearance"] as const).map(field=><div className="stars" key={field}>
      <b>{field[0].toUpperCase()+field.slice(1)}</b>
      <div>{[1,2,3,4,5].map(i=><button key={i} aria-label={field+" "+i+" of 5"} aria-pressed={i===scores[field]} onClick={()=>set({...scores,[field]:i})}>
        <Star size={23} fill={(scores[field]??0)>=i?"#f2ab35":"none"} color={(scores[field]??0)>=i?"#d98916":"#a3a5b1"}/></button>)}</div>
    </div>)}
    <p className="hint">1 is poor and 5 is excellent. Your ratings shape future outfit suggestions.</p>
    <div className="footer">{entry.rating&&<button className="text delete" disabled={busy} onClick={()=>update()}>Remove rating</button>}
    <button className="btn primary" disabled={off} onClick={()=>update(scores)}>Save rating</button></div>
  </div></Modal>
}
export function ClimatePicker({value,change}:{value:Climate;change:(v:Climate)=>void}){
  return <div className="climate"><b>Weather</b><div className="pills">{climates.map((v,i)=>{
    const Icon=[CloudSun,Sun,CloudRain,Snowflake][i]
    return <button className="pill" key={v} aria-pressed={value===v} onClick={()=>change(v)}><Icon size={16}/>{v}</button>
  })}</div></div>
}
export function TasteDeck({options,stock,data,section,busy,commit}:{options:Look[];stock:Piece[];data:ClosetData;section:Section;busy:boolean;commit:Commit}){
  const votes=data.votes.filter(v=>v.section===section)
  const previous=new Set(votes.map(v=>signature(v.ids)))
  const candidates=options.filter(o=>!previous.has(signature(o.ids)))
  const current=candidates[0],last=votes[0]
  const [dx,move]=useState(0),[start,begin]=useState<number>()
  const [review,setReview]=useState(false)
  const {points}=learn(stock,data,section)
  const top=[...points].filter(([k,v])=>v>0&&/^(color|cut):/.test(k)).sort((a,b)=>b[1]-a[1]).slice(0,5)
  async function send(like:boolean){
    if(!current||busy)return
    await commit({op:"vote",vote:{section,ids:current.ids,like}})
  }
  function end(e:PointerEvent){
    if(start===undefined)return
    const delta=e.clientX-start
    begin(undefined);move(0)
    if(Math.abs(delta)>65)void send(delta>0)
  }
  return <section className="taste-deck">
    <div className="deck-main">
      {current?<><div className="deck-stage theme1">
        <div className="board" role="img" aria-label={current.pieces.map(p=>p.name).join(", ")}
          style={{transform:"translateX("+dx+"px) rotate("+dx/19+"deg)",transition:start===undefined?"transform .22s":"none"}}
          onPointerDown={e=>{if(!busy){e.currentTarget.setPointerCapture(e.pointerId);begin(e.clientX)}}}
          onPointerMove={e=>{if(start!==undefined)move(Math.min(155,Math.max(-155,e.clientX-start)))}}
          onPointerCancel={()=>{begin(undefined);move(0)}} onPointerUp={end}>
          <Flatlay look={current}/>{Math.abs(dx)>42&&<strong>{dx>0?"My style":"Pass"}</strong>}
        </div></div>
        <h3>{current.title} · {current.occasion}</h3>
        <div className="deck-buttons"><button className="btn outline" disabled={busy} onClick={()=>send(false)}><X size={19}/>Pass</button><button className="btn primary" disabled={busy} onClick={()=>send(true)}><Heart size={18}/>My style</button></div></>:
        <div className="insight-empty">{options.length?"All caught up. Change the occasion, unlock pieces or add more clothes to see different outfits.":"No strong looks with these filters. Choose more clothes or try samples."}</div>}
    </div>
    <div className="deck-side"><h2>Learn my taste</h2>
    <p>Swipe right for looks you like and left to pass. Your choices and wear ratings influence colors, combinations, cuts and silhouettes in future suggestions.</p>
    <div className="taste-stats"><b>{votes.filter(v=>v.like).length} liked</b><b>{votes.filter(v=>!v.like).length} passed</b></div>
    {top.length>0&&<><h3>Your style so far</h3><div className="taste-stats">{top.map(([k])=><span key={k}>{k.split(":")[1]}</span>)}</div></>}
    {last&&<div className="day-actions"><button className="text" disabled={busy} onClick={()=>commit({op:"vote",vote:last,undo:true})}><Undo2 size={16}/>Undo last swipe</button>
      <button className="text" onClick={()=>setReview(!review)}>{review?"Hide choices":"See choices"}</button></div>}
    {review&&<div className="vote-list">{votes.map(v=><div key={signature(v.ids)}>
      <span><b>{v.like?"Liked":"Passed"}</b> · {resolve(v.ids,stock).map(p=>p.name).join(", ")||"Unavailable look"}</span>
      <button className="text" disabled={busy} onClick={()=>commit({op:"vote",vote:v,undo:true})}>Undo</button>
    </div>)}</div>}
    </div>
  </section>
}
export type TripSetup={goals:Focus[];packed:string[];day:string;name:string}
export function Trip({stock,section,prefs,saved,commit,busy,open,calendar,climate,setClimate,cache,cacheKey}:{cache:Record<string,TripSetup>;cacheKey:string;stock:Piece[];section:Section;prefs:Preferences;saved:Saved[];commit:Commit;busy:boolean;open:(d:Draft)=>void;calendar:(date:string)=>void;climate:Climate;setClimate:(v:Climate)=>void}){
  const [goals,change]=useState<Focus[]>(()=>cache[cacheKey]?.goals??Array(7).fill(all))
  const [day,setDay]=useState(()=>cache[cacheKey]?.day??dayKey())
  const [packed,tick]=useState<string[]>(()=>cache[cacheKey]?.packed??[])
  const [name,title]=useState(()=>cache[cacheKey]?.name??"")
  useEffect(()=>{cache[cacheKey]={name,day,packed,goals}},[cache,cacheKey,goals,packed,day,name])
  const trip=useMemo(()=>pack(stock,goals,prefs,saved),[stock,goals,prefs,saved])
  const count=trip.pieces.filter(p=>packed.includes(p.id)).length
  async function submit(){
    if(!day||!trip.days.length)return
    const entries=trip.days.map((look,i)=>({...fresh(look.pieces),section,day:tripDate(day,i),id:crypto.randomUUID(),worn:false,title:((name.trim()||"Trip")+" · Day "+(i+1)+" · "+look.title).slice(0,60)}))
    if(await commit({op:"trip",entries}))calendar(day)
  }
  function select(value:Focus|"Mixed",update:(goal:Focus)=>void,label:string){
    return <span className="select"><select aria-label={label} value={value} onChange={e=>update(e.target.value as Focus)}>{value==="Mixed"&&<option disabled>Mixed</option>}{[all,...occasions].map(g=><option key={g}>{g}</option>)}</select><ChevronDown size={16}/></span>
  }
  return <div className="trip">
    <div className="trip-setup">
      <label className="field">Trip name<input maxLength={30} placeholder="Weekend away" value={name} onChange={e=>title(e.target.value)}/></label>
      <label className="field">Departure<input type="date" min="1900-01-01" max="9999-12-17" value={day} onChange={e=>setDay(e.target.value)}/></label>
      <label className="field">Duration<span className="select"><select value={goals.length} onChange={e=>change(Array.from({length:Number(e.target.value)},(_,i)=>goals[i]??goals[0]))}>{Array.from({length:14},(_,i)=><option key={i} value={i+1}>{i+1} {i?"days":"day"}</option>)}</select><ChevronDown size={16}/></span></label>
      <label className="field">Set all days{select(goals.every(g=>g===goals[0])?goals[0]:"Mixed",g=>change(goals.map(()=>g)),"Trip occasion")}</label>
    </div>
    <ClimatePicker value={climate} change={setClimate}/>
    <details className="shop-list"><summary>Change the occasion by day</summary>
      <div className="trip-goals">{goals.map((g,i)=><label key={i} className="field">Day {i+1}{select(g,v=>change(goals.map((a,j)=>i===j?v:a)),"Day "+(i+1)+" occasion")}</label>)}</div>
    </details>
    {!trip.days.length?<p className="insight-empty">No suitable outfits for {trip.missing.join(", ")}. Adjust the occasions or wardrobe above.</p>:<>
      <div className="trip-head"><div><h2>{goals.length} {goals.length===1?"day":"days"} · {trip.pieces.length} pieces</h2>
        <p className="hint">Optimized for variety with a small bag. {trip.repeats?trip.repeats+" repeat looks. ":""}Plan to rewear or wash reused pieces. Checklist stays in this tab.{trip.pieces.some(p=>p.sample)?" Includes samples.":""}</p></div>
        <button disabled={busy||!day||day<"1900-01-01"||day>"9999-12-17"} className="btn primary" onClick={submit}><CalendarPlus size={18}/>Plan in calendar</button></div>
      <div className="trip-grid">
        <div>{trip.days.map((look,i)=><button className="trip-day" key={i} onClick={()=>open({...fresh(look.pieces),title:look.title})}>
          <span><b>Day {i+1}</b><small>{day&&prettyDay(tripDate(day,i))}</small></span>
          <div className="day-thumbs">{look.pieces.map(p=><span key={p.id}><PieceImage p={p}/></span>)}</div>
          <span><b>{look.title}</b><small>{look.occasion} · {look.score}%</small></span>
        </button>)}</div>
        <aside><h3><Luggage size={20}/>Packing list · {count}/{trip.pieces.length}</h3>
          {trip.pieces.map(p=><label key={p.id} className="check"><input type="checkbox" checked={packed.includes(p.id)} onChange={e=>tick(e.target.checked?[...packed,p.id]:packed.filter(id=>id!==p.id))}/>
            <span className="tiny"><PieceImage p={p}/></span>{p.name}<small>{trip.days.filter(l=>l.ids.includes(p.id)).length}×</small></label>)}
        </aside>
      </div>
    </>}
  </div>
}
export function Comparison({list,close,remove,profile,stock,section,open,plan,photo}:{list:Draft[];close:()=>void;remove:(i:number)=>void;profile:Profile;stock:Piece[];section:Section;open:(d:Draft)=>void;plan:(d:Draft)=>void;photo?:Draft}){
  const [onPhoto,show]=useState(false)
  return <Modal wide title="Compare outfits" close={close}><div className="inset comparison">
    <h2>Compare outfits · {list.length}/4</h2>
    <p className="muted">Add looks from Mix &amp; Match, Saved or the dressing room. These previews stay in this tab.</p>
    {photo?.photo&&<div className="segments">{["Avatar","My photo"].map((v,i)=><button key={i} aria-pressed={onPhoto===!!i} onClick={()=>show(!!i)}>{v}</button>)}</div>}
    <div className="comparison-grid" style={{gridTemplateColumns:"repeat("+Math.max(2,list.length)+",minmax(0,1fr))"}}>{list.map((d,i)=>{
      const pieces=resolve(d.ids,stock)
      return <div key={i}><div className="compare-figure"><Figure profile={profile} section={section} items={pieces} mode={d.view} layout={d.layout} styling={d.styling} photo={onPhoto?photo?.photo:undefined} photoPos={photo?.photoPos}/>
        <button className="icon" aria-label={"Remove look "+(i+1)} onClick={()=>remove(i)}><X size={16}/></button></div>
        <h3>{d.title||"Look "+(i+1)}</h3><p className="hint">{pieces.map(p=>p.name).join(" · ")}</p>
        <div className="day-actions"><button className="text" onClick={()=>open(d)}>Try on</button><button className="text" onClick={()=>plan(d)}>Plan</button></div>
      </div>
    })}</div>
    <div className="footer"><button className="btn primary" onClick={close}>Back to outfits</button></div>
  </div></Modal>
}
