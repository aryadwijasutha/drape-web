"use client"
import {useState} from "react"
import {Shuffle,Sparkles,CalendarDays,PersonStanding} from "lucide-react"
import {looks} from "./sample-looks"

export function DemoHero(){
  const [i,set]=useState(0)
  const url=i?"/demo?look="+i:"/demo"
  return (
      <section className="hero front-width">
        <div className="pitch">
          <h1>New outfits.<br/><em>Same clothes.<svg viewBox="0 0 265 17" fill="none" aria-hidden><path d="M4 13Q112 -2 259 8Q174 6 123 14" stroke="currentColor" strokeLinecap="round" strokeWidth="5"/></svg></em></h1>
          <p>Turn the clothes you already own into outfits you’ll actually wear. Mix pieces, try them on an avatar and plan your week.</p>
          <div className="join-row">
            <a href={url} className="btn primary"><PersonStanding size={20}/>Try dressing room</a>
            <a href={url+(i?"&":"?")+"view=planner"} className="btn outline"><CalendarDays size={18}/>Try planner</a>
          </div>
          <small>Try a sample wardrobe. Changes reset on refresh.</small>
        </div>
        <LookPreview i={i} next={()=>set((i+1)%looks.length)}/>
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
