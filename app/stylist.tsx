"use client"
import {LookFitting} from "./look-fitting"
import {Rotate3d} from "lucide-react"
import {WhyPass} from "./why-pass"
import {useMemo,useState,type PointerEvent,useEffect} from "react"
import {X,Heart,Undo2,Sun,CloudRain,CloudSun,Snowflake,Star} from "lucide-react"
import {type Piece,type Section,type Focus,type Saved,all,occasions} from "./catalog"
import {type Preferences,type Climate,climates,dayKey,prettyDay,type Entry,type Rating} from "./personal"
import {type ClosetData,learn,signature} from "./advisor"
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
export function TasteDeck({options,stock,data,section,busy,commit,accepted=0}:{accepted?:number;options:Look[];stock:Piece[];data:ClosetData;section:Section;busy:boolean;commit:Commit}){
  const votes=data.votes.filter(v=>v.section===section)
  const previous=new Set(votes.map(v=>signature(v.ids)))
  const candidates=options.filter(o=>!previous.has(signature(o.ids)))
  const current=candidates[0],last=votes[0]
  const [dx,move]=useState(0),[start,begin]=useState<number>()
  const [review,setReview]=useState(false)
  const [reset,confirmReset]=useState(false)
  const [resetDone,cleared]=useState(false)
  const planned=new Set(data.calendar.filter(e=>e.suggested&&e.section===section).map(e=>signature(e.ids))).size
  const {points}=learn(stock,data,section)
  const top=[...points].filter(([k,v])=>v>0&&/^(color|cut):/.test(k)).sort((a,b)=>b[1]-a[1]).slice(0,5)
  async function send(like:boolean){
    if(!current||busy)return
    cleared(false);await commit({op:"vote",vote:{section,ids:current.ids,like}})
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
    <p>{accepted} distinct suggested outfits saved across your wardrobe · {planned} on this avatar’s calendar.</p>
    {(!!votes.length||!!data.tastes[section]?.length)&&(!reset?<button className="text reset-choice" disabled={busy} onClick={()=>confirmReset(true)}>Clear preferences</button>:
      <div className="reset-choice">
        <p>Clear likes, passes and selected styles for this avatar? Your clothes, favorites, saved looks, wear ratings and calendar will stay.</p>
        <button className="btn outline" disabled={busy} onClick={()=>confirmReset(false)}>Cancel</button>
        <button className="btn danger" disabled={busy} onClick={async()=>{if(await commit({op:"resetTaste",section})){setReview(false);confirmReset(false);cleared(true)}}}>Clear choices</button>
      </div>)}
    {resetDone&&!votes.length&&<p role="status">Choices cleared. Wear ratings still inform suggestions.</p>}
    {top.length>0&&<><h3>Your style so far</h3><div className="taste-stats">{top.map(([k])=><span key={k}>{k.split(":")[1]}</span>)}</div></>}
    {last&&<div className="day-actions"><button className="text" disabled={busy} onClick={()=>commit({op:"vote",vote:last,undo:true})}><Undo2 size={16}/>Undo last choice</button>
      <button className="text" onClick={()=>setReview(!review)}>{review?"Hide choices":"See choices"}</button></div>}
    {last&&!last.like&&!review&&<WhyPass stock={stock} key={signature(last.ids)} vote={last} busy={busy} commit={commit} label="Why the last pass?"/>}
    {review&&<div className="vote-list">{votes.map(v=><div key={signature(v.ids)}>
      <span><b>{v.like?"Liked":"Passed"}</b> · {resolve(v.ids,stock).map(p=>p.name).join(", ")||"Unavailable look"}</span>
      {!v.like&&<WhyPass stock={stock} vote={v} busy={busy} commit={commit} label="Reason"/>}
      <button className="text" disabled={busy} onClick={()=>commit({op:"vote",vote:v,undo:true})}>Undo</button>
    </div>)}</div>}
    </div>
  </section>
}
export function Comparison({startRotating=false,list,close,remove,profile,stock,section,open,plan,photo}:{startRotating?:boolean;list:Draft[];close:()=>void;remove:(i:number)=>void;profile:Profile;stock:Piece[];section:Section;open:(d:Draft)=>void;plan:(d:Draft)=>void;photo?:Draft}){
  const [onPhoto,show]=useState(false)
  const [rotating,rotate]=useState(startRotating)
  if(rotating)return <Modal wide tour="compare" title="Compare outfits" close={close}>
    <LookFitting list={list} stock={stock} profile={profile} section={section} grid={()=>rotate(false)} open={open} plan={plan}/>
  </Modal>
  return <Modal wide tour="compare" title="Compare outfits" close={close}><div className="inset comparison">
    <h2>Compare outfits · {list.length}/4</h2>
    <p className="muted">Choose up to four looks to compare. These previews stay in this tab.</p>
    <button type="button" className="compare-rotate" onClick={()=>rotate(true)}><Rotate3d size={18}/>Compare on a rotating avatar</button>
    {photo?.photo&&<div className="segments">{["Avatar","My photo"].map((v,i)=><button key={i} aria-pressed={onPhoto===!!i} onClick={()=>show(!!i)}>{v}</button>)}</div>}
    <div className="comparison-grid" style={{gridTemplateColumns:"repeat("+Math.max(2,list.length)+",minmax(0,1fr))"}}>{list.map((d,i)=>{
      const pieces=resolve(d.ids,stock,d.styling)
      return <div key={i}><div className="compare-figure"><Figure profile={profile} section={section} items={pieces} mode={d.view} layout={d.layout} styling={d.styling} photo={onPhoto?photo?.photo:undefined} photoPos={photo?.photoPos}/>
        <button className="icon" aria-label={"Remove look "+(i+1)} onClick={()=>remove(i)}><X size={16}/></button></div>
        <h3>{d.title||"Look "+(i+1)}</h3><p className="hint">{pieces.map(p=>p.name).join(" · ")}</p>
        <div className="day-actions"><button className="text" onClick={()=>open(d)}>Try on</button><button className="text" onClick={()=>plan(d)}>Plan</button></div>
      </div>
    })}</div>
    <div className="footer"><button className="btn primary" onClick={close}>Back to outfits</button></div>
  </div></Modal>
}
