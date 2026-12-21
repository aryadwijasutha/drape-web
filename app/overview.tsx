"use client"
import {useRef,useState,useMemo} from "react"
import {Insights} from "./insights"
import {type Personal,type Entry,dayKey} from "./personal"
import {Sun,Luggage,SlidersHorizontal,CalendarDays,ShoppingBag,Check, Layers, Palette, Plus, Shirt, X} from "lucide-react"
import {type Piece,type Section,sectionOf,samples,women,palette} from "./catalog"
import {ItemTile,PieceImage,Rays} from "./ui"
import {inventory} from "./inventory"
import {sizeLabel,brandKey} from "./sizing"

type Filter={label:string;match:(p:Piece)=>boolean}
const tints=["#435ce8","#87a3fa","#ec967c","#4f9e90","#9a81d8","#ebba57"]
export function Overview({busy,mark,today,trip,section,pieces,choose,add,data,profile,plan,shop}:{busy:boolean;mark:(e:Entry)=>void;today:()=>void;trip:()=>void;data:Personal;profile:()=>void;plan:()=>void;shop:()=>void;section:Section;pieces:Piece[];choose:(p:Piece)=>void;add:()=>void}){
  const [demo,sample]=useState(false)
  const [both,combine]=useState(false)
  const [filter,select]=useState<Filter>()
  const results=useRef<HTMLElement>(null)
  const scope=both?"Both":section
  const {items,count,ready,paused,categories,shades}=useMemo(()=>inventory(demo?[...samples,...women]:pieces,scope,demo),[demo,pieces,scope])
  const scheduled=data.calendar.filter(e=>e.day===dayKey()&&e.section===section)
  const men=pieces.filter(p=>sectionOf(p)==="Men").length
  const list=filter?items.filter(filter.match):items
  const [more,expand]=useState(false)
  const intro=section==="Men"?[samples[3],samples[4],samples[2],samples[6]]:[women[2],women[3],women[4],women[6]]
  function facets(key:"brand"|"size"){
    const name=key==="brand"?"Brands":"Sizes"
    const normalize=(p:Piece)=>key==="brand"?brandKey(p.brand):sizeLabel(p.size).toLowerCase()
    const tags=new Map<string,{display:string;n:number}>()
    for(const p of items){
      const id=normalize(p)
      if(!id)continue
      const tag=tags.get(id)??{display:key==="brand"?p.brand!:sizeLabel(p.size),n:0}
      tag.n++
      tags.set(id,tag)
    }
    if(!tags.size)return null
    return <div className="overview-facet">
      <h3>{name}</h3>
      <div>{Array.from(tags).sort((a,b)=>b[1].n-a[1].n).map(([value,{display,n}])=>{
        const label=(key==="brand"?"Brand · ":"Size · ")+display
        return <button key={value} aria-pressed={filter?.label===label} onClick={()=>show({label,match:p=>normalize(p)===value})}>{display} <b>{n}</b></button>
      })}</div>
    </div>
  }
  const stops:string[]=[]
  let offset=0
  categories.forEach(({count:n},i)=>{
    if(!n)return
    const end=offset+360*n/count
    stops.push(tints[i]+" "+offset+"deg "+end+"deg")
    offset=end
  })
  function show(next?:Filter){
    select(next);expand(false)
    requestAnimationFrame(()=>results.current?.scrollIntoView({block:"start"}))
  }
  function source(value:boolean){
    sample(value);select(undefined);expand(false)
  }
  return <div className="overview">
    <div className="heading">
      <div><h1>Wardrobe overview<Rays/></h1>
        <p className="sub">You own {pieces.length} {pieces.length===1?"item":"items"}<i/>Men {men}<i/>Women {pieces.length-men}</p>
      </div>
      <div className="segments" role="group" aria-label="Overview collection">
        <button aria-pressed={!demo} onClick={()=>source(false)}>My wardrobe</button>
        <button aria-pressed={demo} onClick={()=>source(true)}>Samples</button>
      </div>
    </div>
    <div className="overview-actions">
      <button className="today-link" onClick={today}><Sun size={17}/>What to wear today</button>
      <button onClick={trip}><Luggage size={17}/>Pack a trip</button>
      <button onClick={profile}><SlidersHorizontal size={17}/>Style profile{data.tastes[section]?.length?<small>{data.tastes[section]?.join(" · ")}</small>:null}</button>
      <button onClick={plan}><CalendarDays size={17}/>Outfit calendar</button>
      <button onClick={shop}><ShoppingBag size={17}/>Shopping assistant</button>
    </div>
    {scheduled.length>0&&<section className="today-plans">
      <div className="section-title"><h2>Today’s outfits <span>{scheduled.length}</span></h2><button className="text" onClick={plan}>View day</button></div>
      {scheduled.slice(0,3).map(e=><div key={e.id} className="today-plan">
        <button className="today-outfit" onClick={plan}>
          <span className="day-thumbs">{e.ids.slice(0,3).map(id=>{
            const p=pieces.find(i=>i.id===id)??samples.find(i=>i.id===id)??women.find(i=>i.id===id)
            return p?<span key={id}><PieceImage p={p}/></span>:null
          })}</span>
          <b>{e.title}</b>
        </button>
        {e.worn?<span className="entry-tag worn-tag">Worn</span>:<button className="text" disabled={busy} onClick={()=>mark(e)}><Check size={16}/>Mark worn</button>}
      </div>)}
      {scheduled.length>3&&<button className="text" onClick={plan}>View all {scheduled.length} outfits</button>}
    </section>}
    <div className="summary-scope">
      <h2>{both?"Both sections":section+"’s wardrobe"}{demo?" · Samples":""}</h2>
      <button className="text" aria-pressed={both} onClick={()=>{combine(!both);select(undefined);expand(false)}}><span>{both&&<Check size={13}/>}</span>Combine sections</button>
    </div>
    <div className="summary-stats">
      <button onClick={()=>show()}><Shirt/><span>{demo?"Sample items":"Owned items"}</span><strong>{count}</strong></button>
      <button onClick={()=>show({label:"Available",match:p=>!p.unavailable})}><Check/><span>Available</span><strong>{ready}</strong></button>
      <button onClick={()=>show({label:"Paused",match:p=>!!p.unavailable})}><Layers/><span>Paused</span><strong>{paused}</strong></button>
      <div><Palette/><span>Colors</span><strong>{shades.length}</strong></div>
    </div>
    <div className={"insights"+(!count?" overview-empty":"")}>
      {!count&&<section className="welcome">
        <div className="welcome-art" aria-hidden="true">{intro.map(p=><PieceImage p={p} key={p.id}/>)}</div>
        <h2>{pieces.length?"Add to your "+section.toLowerCase()+"’s wardrobe":"Start your wardrobe"}</h2>
        <p>Upload a piece to track its size, color and brand. You can also explore a sample wardrobe.</p>
        <div><button className="btn primary" onClick={add}><Plus size={17}/>Add item</button>
        <button className="btn outline" onClick={()=>source(true)}>Explore samples</button></div>
      </section>}
      <section className="breakdown">
        <h2>Categories</h2>
        <div className="break-inner">
          <button onClick={()=>show()} className="count-ring" aria-label="Show all pieces" style={{background:count?"conic-gradient("+stops.join(",")+")":"#eeeef2"}}>
            <span><b>{count}</b>{count===1?"piece":"pieces"}</span>
          </button>
          <div className="cats">{categories.map(({group,count:n,types,first},i)=>
            <button key={group} aria-pressed={filter?.label===group} onClick={()=>show({label:group,match:p=>p.group===group})}>
              <span className="key-color" style={{background:tints[i]}}/>
              <span>{group}</span><small>{types?types+(types===1?" type":" types"):""}</small>
              <span className="overview-pic">{first&&<PieceImage p={first}/>}</span>
              <b>{n}</b>
            </button>
          )}</div>
        </div>
      </section>
      {count>0&&<section className="breakdown">
        <h2>Color palette</h2>
        <div className="shade-list">{shades.map(({color,count:n})=>
          <button key={color} aria-pressed={filter?.label===color} onClick={()=>show({label:color,match:p=>p.color===color})}>
            <span className="shade-swatch" style={{background:palette[color]}}/>{color}
            <span className="shade-track"><span style={{width:100*n/shades[0].count+"%",background:palette[color]}}/></span>
            <b>{n}</b></button>)}</div>
      </section>}
    </div>
    {count>0&&<Insights data={data} items={items} choose={choose}/>}
    {!demo&&items.some(p=>p.brand||p.size)&&<section className="overview-facets">{facets("size")}{facets("brand")}</section>}
    {(count>0||filter)&&<section ref={results} className="inventory-list">
      <div className="section-title"><h2>{filter?.label??"All pieces"}<span>{list.length}</span></h2>
        {filter&&<button className="text" onClick={()=>show()}><X size={16}/>Clear filter</button>}
      </div>
      {list.length?<div className="collection">{list.slice(0,more?list.length:12).map(p=>
        <ItemTile key={p.id} piece={p} click={()=>choose(p)} showSample={demo}/>)}</div>:
        <p className="hint">{filter?"No pieces in this group.":"Your personal collection is empty."}</p>}
      {!more&&list.length>12&&<button className="btn outline" onClick={()=>expand(true)}>Show all {list.length} pieces</button>}
    </section>}
  </div>
}
