"use client"
import {lazy,Suspense,useState} from "react"
import {Box,Shirt,Shuffle,Sparkles,CalendarDays,PersonStanding} from "lucide-react"
import {looks} from "./sample-looks"

const Mini=lazy(()=>import("./mini-studio"))
export function DemoHero(){
  const [model,toggle]=useState(false)
  const [i,set]=useState(0)
  const look=looks[i]
  const url=i?"/demo?look="+i:"/demo"
  return (
      <section className="hero front-width">
        <div className="pitch">
          <h1>New outfits.<br/><em>Same clothes.<svg viewBox="0 0 265 17" fill="none" aria-hidden><path d="M4 13Q112 -2 259 8Q174 6 123 14" stroke="currentColor" strokeLinecap="round" strokeWidth="5"/></svg></em></h1>
          <p>Pick one piece you love. Find up to three ways to wear it, try them on in 3D and plan your week.</p>
          <div className="join-row">
            <a href={url} className="btn primary"><PersonStanding size={20}/>Try dressing room</a>
            <a href={url+(i?"&":"?")+"view=planner"} className="btn outline"><CalendarDays size={18}/>Try planner</a>
          </div>
          <small>Try these sample outfits. Your demo resets on refresh.</small>
        </div>
      <section className={"showcase stage-"+i} aria-label="Outfit preview">
        <div className="show-badge"><Sparkles size={17}/> Sample look {i+1} of {looks.length}</div>
        <button className="model-switch" aria-pressed={model} onClick={()=>toggle(!model)}>{model?<><Shirt size={16}/>Flat lay</>:<><Box size={17}/>See in 3D</>}</button>
        {model?<Suspense fallback={<div className="mini-studio loading">Fitting this look…</div>}><Mini index={i}/></Suspense>:
        <div className="studio-lay" role="img" aria-label={look.alt} key={i}>
          {look.pieces.map(item=><img key={item} src={"/pieces/"+item+".webp"} alt="" draggable="false"/>)}
        </div>}
        <div className="show-controls">
          <div aria-live="polite"><strong>{look.name}</strong><span key={i} className="show-swatches">{look.palette.map(c=><i key={c} style={{background:c}}/>)}</span></div>
          <button className="btn" onClick={()=>set((i+1)%looks.length)}><Shuffle size={18}/>Next look</button>
        </div>
      </section>
      <div className="look-strip" role="group" aria-label="Sample looks">
        {looks.map((l,n)=><button key={l.name} aria-pressed={n===i} onClick={()=>set(n)}>
          <img src={"/pieces/"+l.pieces[0]+".webp"} alt=""/>{l.name}
        </button>)}
      </div>
      </section>
  )
}

export function Showcase({start=0}:{start?:number}){
  const [i,set]=useState(start)
  return <LookPreview i={i} next={()=>set((i+1)%looks.length)}/>
}

function LookPreview({i,next}:{i:number;next:()=>void}){
  const look=looks[i]
  return (
      <section className={"showcase stage-"+i} aria-label="Outfit preview">
        <div className="show-badge"><Sparkles size={17}/> Sample look</div>
        <div className="studio-lay" role="img" aria-label={look.alt} key={i}>
          {look.pieces.map(item=><img key={item} src={"/pieces/"+item+".webp"} alt="" draggable="false"/>)}
        </div>
        <div className="show-controls">
          <div aria-live="polite"><strong>{look.name}</strong><span className="show-swatches">{look.palette.map(c=><i key={c} style={{background:c}}/>)}</span></div>
          <button className="btn" onClick={next}><Shuffle size={18}/>Next look</button>
        </div>
      </section>
  )
}
