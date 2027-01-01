"use client"
import {useEffect,useMemo,useState} from "react"
import {Check,LockKeyhole,X,Ruler,Heart,CalendarDays,Layers,Coins,History} from "lucide-react"
import {type Piece,type Section,palette,type Color} from "./catalog"
import {type Measurements} from "./measure"
import type {UsualSizes} from "./sizing"
import {type Aesthetic,aesthetics,themes,prettyDay,dayKey,confirmedDays,usage,fitReport,rupiah,type Personal} from "./personal"
import {Modal,PieceImage,Collection} from "./ui"
import {outfitScan,versatility} from "./style"

export function StyleEditor({styles,section,save,close,busy}:{styles:Aesthetic[];section:Section;save:(s:Aesthetic[])=>void;close:()=>void;busy:boolean}){
  const [choice,set]=useState(styles)
  return <Modal wide tour="style" close={close} title="Style profile"><div className="inset">
    <h2>Style profile</h2><p className="muted">Pick up to three styles for your {section==="Men"?"male":"female"} avatar. Matches and shopping suggestions will favor these styles.</p>
    <div className="taste-grid">{aesthetics.map(s=>{
      const active=choice.includes(s)
      return <button key={s} disabled={!active&&choice.length>=3} aria-pressed={active} onClick={()=>set(active?choice.filter(x=>x!==s):[...choice,s])}>
        <span className="theme-colors">{themes[s].colors.slice(0,4).map(c=><i key={c} style={{background:palette[c as Color]}}/>)}</span>
        <span><b>{s}</b><small>{themes[s].detail}</small></span>
        {active&&<Check size={19}/>}
      </button>})}</div>
    <div className="footer"><button className="text" onClick={()=>set([])}>Clear styles</button>
      <button disabled={busy} className="btn primary" onClick={()=>save(choice)}>Save profile</button>
    </div>
  </div></Modal>
}
export function LockEditor({items,chosen,change,close}:{items:Piece[];chosen:Piece[];change:(ids:string[])=>void;close:()=>void}){
  const [selected,set]=useState(chosen)
  function toggle(p:Piece){
    if(selected.includes(p)){set(selected.filter(q=>q!==p));return}
    const replaces=(q:Piece)=>p.group===q.group||
      (p.group==="One-pieces"&&["Tops","Bottoms"].includes(q.group))||
      (q.group==="One-pieces"&&["Tops","Bottoms"].includes(p.group))
    set([...selected.filter(q=>!replaces(q)),p])
  }
  return <Modal tour="locks" title="Lock pieces" wide close={close}><div className="inset lock-editor">
    <h2>Lock pieces</h2><p className="muted">Each match will include everything you lock. Choose one piece per category. A one-piece replaces a top and bottom.</p>
    <div className="lock-bar"><div className="chosen-pieces">{selected.map(p=><button key={p.id} aria-label={"Unlock "+p.name} onClick={()=>toggle(p)}><span className="tiny"><PieceImage p={p}/></span>{p.name}<X size={15}/></button>)}</div>
      <button className="text" onClick={()=>set([])}>Clear</button><button className="btn primary" onClick={()=>change(selected.map(p=>p.id))}><LockKeyhole size={16}/>Apply{selected.length?" ("+selected.length+")":""}</button>
    </div>
    <Collection items={items} mini mixed choose={toggle} selected={selected.map(p=>p.id)}/>
  </div></Modal>
}
export function FitNote({p,body,usual,compact=false}:{p:Piece;usual?:UsualSizes;body?:Measurements;compact?:boolean}){
  const report=fitReport(p,body,usual)
  if(!report&&(p.sample&&!p.garment&&!p.brand||["Shoes","Accessories"].includes(p.group)))return null
  if(!report&&compact)return null
  return <div className={"fit-report"+(!report?" incomplete":report.caution?" caution":"")}>
    <strong><Ruler size={17}/>{compact?p.name+" · ":""}{report?.title||"Check your fit"}</strong>
    <p>{report?.detail||"Enter chest, waist or hip measurements in Edit avatar, then add the corresponding garment measurements or a supported brand size."}</p>
    {report&&!compact&&<small>{report.source}</small>}
  </div>
}
export function ItemHistory({p,data}:{p:Piece;data:Personal}){
  const today=dayKey()
  const days=useMemo(()=>confirmedDays(data.calendar,today),[data.calendar,today])
  const info=usage(p,days)
  const dates=Array.from(days.get(p.id)??[]).sort(([a],[b])=>b.localeCompare(a))
  return <>
    <div className="item-wears">
      {p.price!==undefined&&<span>Price <b>{rupiah(p.price)}</b></span>}
      <span>Worn <b>{info.count} {info.count===1?"day":"days"}</b></span>
      {info.last&&<span>Last worn <b>{prettyDay(info.last)}</b></span>}
      <span>Per wear <b>{info.cost===undefined?"—":rupiah(info.cost)}</b></span>
    </div>
    {dates.length>0&&<details className="wear-days">
      <summary>Wear history</summary>
      <p className="hint">Each day counts once, even with multiple outfits.</p>
      <ul>{dates.map(([date,n])=><li key={date}><time dateTime={date}>{prettyDay(date)}</time><span>{n} {n===1?"outfit":"outfits"}</span></li>)}</ul>
    </details>}
  </>
}
export function Pairings({p,items,pair}:{p:Piece;items:Piece[];pair:(q:Piece)=>void}){
  const matches=useMemo(()=>{
    const ids=versatility(items,p.id).get(p.id)
    return items.filter(q=>ids?.has(q.id))
  },[p.id,items])
  if(!matches.length)return null
  return <details className="shop-list pairings">
    <summary>{matches.length} compatible {matches.length===1?"piece":"pieces"}</summary>
    <p className="hint">Select a piece to lock the pair in Mix &amp; Match.</p>
    <div className="chosen-pieces">{matches.map(q=><button key={q.id} onClick={()=>pair(q)} aria-label={"Match with "+q.name}>
      <span className="tiny"><PieceImage p={q}/></span>{q.name}<LockKeyhole size={13}/>
    </button>)}</div>
  </details>
}
const metrics=["Most versatile","Favorites","Most worn","Least worn","Cost per wear"] as const
const icons=[Layers,Heart,CalendarDays,History,Coins]
// Limit uninterrupted work on large wardrobes and stop as soon as the user
// switches tabs or changes collection. No photos are sent off the device.
function useOutfitCounts(items:Piece[],active:boolean){
  const [finished,setFinished]=useState<{items:Piece[];counts:Map<string,number>}>()
  useEffect(()=>{
    if(!active||finished?.items===items)return
    const scan=outfitScan(items)
    let timer:ReturnType<typeof setTimeout>
    function run(){
      const until=performance.now()+6
      do{
        const step=scan.next()
        if(step.done){setFinished({items,counts:step.value.counts});return}
      }while(performance.now()<until)
      timer=setTimeout(run,0)
    }
    timer=setTimeout(run,0)
    return ()=>clearTimeout(timer)
  },[items,active,finished])
  return finished?.items===items?finished.counts:undefined
}
export function Insights({items,choose,data}:{items:Piece[];choose:(p:Piece)=>void;data:Personal}){
  const [tab,select]=useState<typeof metrics[number]>("Most versatile")
  const [more,show]=useState(false)
  const counts=useOutfitCounts(items,tab==="Most versatile")
  const today=dayKey()
  const days=useMemo(()=>confirmedDays(data.calendar,today),[data.calendar,today])
  const rows=items.map(p=>({p,bases:counts?.get(p.id)??0,...usage(p,days)}))
  const fav=rows.filter(r=>data.favorites.includes(r.p.id))
  const active=tab==="Favorites"?fav:tab==="Most worn"?rows.filter(r=>r.count).sort((a,b)=>b.count-a.count):
    tab==="Least worn"?rows.sort((a,b)=>a.count-b.count||(a.last??"").localeCompare(b.last??"")):
    tab==="Cost per wear"?rows.filter(r=>r.cost!==undefined).sort((a,b)=>a.cost!-b.cost!):
    rows.filter(r=>r.bases).sort((a,b)=>b.bases-a.bases)
  const help={
    "Most versatile":"Predicted combinations using available pieces. A top and bottom count once across all occasions and accessories. A one-piece counts once per matching companion.",
    "Most worn":"Days marked worn in Calendar. A piece counts once per day, even across several outfits.",
    "Least worn":"Unworn pieces come first, followed by the fewest days worn and oldest wear dates.",
    "Favorites":"Tap a heart on a piece to keep it here and give it a boost in Mix & Match.",
    "Cost per wear":"Purchase price divided by days worn. Only pieces with a price and at least one confirmed day appear here."
  }
  return <section className="stats-list">
    <div className="section-title"><h2>Wardrobe insights</h2>{active.length>6&&<button className="text" onClick={()=>show(!more)}>{more?"Show less":"View all ("+active.length+")"}</button>}</div>
    <div className="pills">{metrics.map((s,i)=>{
      const Icon=icons[i]
      return <button className="pill" key={s} aria-pressed={s===tab} onClick={()=>{select(s);show(false)}}><Icon size={16}/>{s}{s==="Favorites"?" ("+fav.length+")":""}</button>
    })}</div>
    <p className="hint">{help[tab]}</p>
    {tab==="Most versatile"&&!counts?<p role="status" className="insight-empty">Checking combinations…</p>:active.length?<div className="insight-rows">{active.slice(0,more?undefined:6).map(({p,bases,count,last,cost})=>
      <button key={p.id} onClick={()=>choose(p)}>
        <span className="tiny"><PieceImage p={p}/></span>
        <span><b>{p.name}</b><small>{tab==="Most versatile"?bases+" outfit "+(bases===1?"base":"bases"):tab==="Cost per wear"?rupiah(cost!)+" per wear · "+count+(count===1?" day":" days"):tab==="Favorites"?p.kind+(p.size?" · "+p.size:""):!last?"Never worn":count+(count===1?" day":" days")+" · "+prettyDay(last)}</small></span>
        {data.favorites.includes(p.id)&&<Heart size={16} fill="#e84861" color="#e84861"/>}
      </button>)}</div>:<p className="insight-empty">{tab==="Favorites"?"No favorite pieces yet.":tab==="Most versatile"?"No strong combinations yet. Try a top and bottom or a one-piece with shoes.":tab==="Cost per wear"?"No priced pieces with logged wears yet.":"No outfits marked worn yet."}</p>}
  </section>
}
