"use client"
import {availableForMatching} from "./catalog"
import {useRef,useState,useMemo} from "react"
import {Insights} from "./insights"
import {type Personal,type Entry,dayKey} from "./personal"
import {WashingMachine,ArrowUpRight,Sparkles,Sun,Luggage,SlidersHorizontal,CalendarDays,ShoppingBag,Check, Layers, Palette, Shirt, X} from "lucide-react"
import {type Piece,type Section,sectionOf,samples,women,palette} from "./catalog"
import {ItemTile,PieceImage,Rays} from "./ui"
import {type CollectionFilter,visibleSamples,filterTitle} from "./catalog"
import {looks} from "./sample-looks"
import {inventory} from "./inventory"
import {sizeLabel,brandKey} from "./sizing"

type Filter={label:string;match:(p:Piece)=>boolean}
const tints=["#435ce8","#87a3fa","#ec967c","#4f9e90","#9a81d8","#ebba57"]
export function Overview({samplesHidden,startLook,collection,busy,mark,today,trip,section,pieces,choose,data,profile,plan,shop}:{samplesHidden?:boolean;startLook:(pieces:Piece[],name:string)=>void;collection:CollectionFilter;busy:boolean;mark:(e:Entry)=>void;today:(demo:boolean)=>void;trip:(demo:boolean)=>void;data:Personal;profile:()=>void;plan:()=>void;shop:()=>void;section:Section;pieces:Piece[];choose:(p:Piece)=>void}){
  const [sampleView,sample]=useState(false)
  const demo=!samplesHidden&&sampleView
  const [filter,select]=useState<Filter>()
  const results=useRef<HTMLElement>(null)
  const scope=collection
  const {items,count,ready,paused,categories,shades}=useMemo(()=>inventory(demo?visibleSamples(scope):pieces,scope,demo),[demo,pieces,scope])
  const laundry=items.filter(p=>p.inLaundry).length
  const scheduled=data.calendar.filter(e=>e.day===dayKey())
  const men=pieces.filter(p=>sectionOf(p)==="Men").length
  const list=filter?items.filter(filter.match):items
  const [more,expand]=useState(false)
  const intro=(collection==="Both"?section:collection)==="Men"?[samples[3],samples[4],samples[2],samples[6]]:[women[2],women[3],women[4],women[6]]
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
  const starterSection=collection==="Both"?section:collection
  const examples=["Tops","Bottoms","Shoes","One-pieces","Layers","Accessories"].flatMap(group=>{
    const p=items.find(item=>item.group===group&&availableForMatching(item))
    return p?[p]:[]
  }).filter((p,_,array)=>p.group!=="One-pieces"||!array.some(v=>v.group==="Tops"||v.group==="Bottoms")).slice(0,3)
  const starters=starterSection==="Men"?looks.filter(l=>l.section==="Men"):[
    {name:"City stroll",pieces:["rib","wide","flats","purse"]},looks[1],{name:"Sunny afternoon",pieces:["sage","sandals","purse"]}
  ]
  const date=new Date().toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long"})
  return <div className="overview">
    <div className="heading">
      <div><h1>Wardrobe overview<Rays/></h1>
        <p className="sub">{demo?"Exploring sample pieces":pieces.length?<>{pieces.length} {pieces.length===1?"item":"items"} owned{collection==="Both"&&<><i/>Men {men}<i/>Women {pieces.length-men}</>}</>:samplesHidden?"Add your first piece to start your wardrobe.":"Add your first piece or try the samples."}</p>
      </div>
      {!samplesHidden&&<div className="segments" role="group" aria-label="Overview collection">
        <button aria-pressed={!demo} onClick={()=>source(false)}>My wardrobe</button>
        <button aria-pressed={demo} onClick={()=>source(true)}>Samples</button>
      </div>}
    </div>
    <div className="daily-layout">
      <section key={demo?"samples":"own"} className="daily-start">
        <div>
          <div className="date-line"><Sun size={17}/>{date}</div>
          <h2>{!count?pieces.length?"Start this collection":"Start your wardrobe":demo?"Try a sample outfit":"What to wear today"}</h2>
          {!count?<div className="daily-buttons">
            <p className="hint">Choose <strong>Add item</strong> at the top to upload a photo.</p>
            {!samplesHidden&&<button className="text" onClick={()=>source(true)}>Explore samples</button>}
          </div>:<div className="daily-buttons">
            <button className="btn primary" onClick={()=>today(demo)}><Sparkles size={17}/>Find a look</button>
            <button className="text" onClick={plan}>{scheduled.length?"View today’s plan":"Plan an outfit"}</button>
          </div>}
        </div>
        <div className="daily-pieces" aria-hidden="true">
          {samplesHidden&&!count?<div className="no-sample-art"><Shirt size={41}/></div>:(count?(examples.length?examples:items.slice(0,3)):intro.slice(0,3)).map(p=><span key={p.id}><PieceImage p={p}/></span>)}
        </div>
      </section>
      <div className="daily-links">
        <button onClick={plan}><CalendarDays/>Calendar</button>
        <button onClick={()=>trip(demo)}><Luggage/>Pack a trip</button>
        <button onClick={profile}><SlidersHorizontal/>Style profile</button>
        <button onClick={shop}><ShoppingBag/>Shopping</button>
      </div>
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
    {!count&&!samplesHidden&&<section className="start-looks">
      <h2>Try a sample look</h2>
      <p>Open an outfit in the dressing room and swap the pieces you like.</p>
      <div>{starters.map(l=>{
        const outfit=l.pieces.map(id=>[...samples,...women].find(p=>p.id===id)).filter((p):p is Piece=>!!p)
        return <button key={l.name} onClick={()=>startLook(outfit,l.name)} aria-label={"Try on "+l.name}>
          <span className="starter-art">{outfit.map(p=><PieceImage key={p.id} p={p}/>)}</span>
          <b>{l.name}<ArrowUpRight size={18}/></b>
        </button>
      })}</div>
    </section>}
    {count>0&&<>
    <div className="summary-scope">
      <h2>{filterTitle[scope]}{demo?" · Samples":""}</h2>

    </div>
    <div className="summary-stats">
      <button onClick={()=>show()}><Shirt/><span>{demo?"Sample items":"Owned items"}</span><strong>{count}</strong></button>
      <button onClick={()=>show({label:"Available",match:p=>availableForMatching(p)})}><Check/><span>Available</span><strong>{ready}</strong></button>
      <button onClick={()=>show({label:"Paused",match:p=>!!p.unavailable&&!p.inLaundry})}><Layers/><span>Paused</span><strong>{paused}</strong></button>
      <div><Palette/><span>Colors</span><strong>{shades.length}</strong></div>
      {laundry>0&&<button className="laundry-stat" onClick={()=>show({label:"In laundry",match:p=>!!p.inLaundry})}><WashingMachine/><span>In laundry</span><strong>{laundry}</strong></button>}
    </div>
    <div className="insights">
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
    </>}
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
