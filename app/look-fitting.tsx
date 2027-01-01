"use client"
import {useState,useMemo} from "react"
import {CalendarDays,Grid2X2,PersonStanding} from "lucide-react"
import {Figure} from "./figure"
import {Turntable} from "./turntable"
import {resolve,type Draft,type Profile} from "./closet"
import type {Piece,Section} from "./catalog"
import {PieceImage} from "./ui"

type Props={list:Draft[];profile:Profile;stock:Piece[];section:Section;grid:()=>void;open:(d:Draft)=>void;plan:(d:Draft)=>void}

export function LookFitting({list,profile,stock,section,grid,open,plan}:Props){
  const [choice,choose]=useState(0)
  const index=choice<list.length?choice:0
  const options=useMemo(()=>list.map((d,i)=>({items:resolve(d.ids,stock,d.styling),title:d.title||"Look "+(i+1),draft:d})),[list,stock])
  const current=options[index]
  if(!current)return <div className="inset" role="status">These looks are no longer available.</div>
  const {draft,items,title}=current
  const missing=items.length!==draft.ids.length
  return <div className="swap-studio look-fitting">
    <h2>Compare outfits</h2>
    <div className="draft-preview">
      <div className="studio">
        <Turntable enabled draft={{}} idleMotion={false} profile={profile} section={section} items={items} styling={draft.styling}>
          <Figure profile={profile} section={section} items={items} styling={draft.styling} mode={draft.view}/>
        </Turntable>
      </div>
    </div>
    <div className="swap-side">
      <div className="look-stage-tools">
        <button type="button" className="text" onClick={grid}><Grid2X2 size={16}/>Side by side</button>
        <span>{index+1} of {list.length}</span>
      </div>
      <div className="look-switcher" role="group" aria-label="Preview an outfit">
        {options.map((option,i)=><button key={i} type="button" aria-label={"Show look "+(i+1)+", "+option.title}
          aria-pressed={i===index} onClick={()=>choose(i)}>
          <span aria-hidden="true">{option.items.slice(0,4).map(p=><span className="look-piece" key={p.id}><PieceImage p={p}/></span>)}</span>
          <b>{option.title}</b>
        </button>)}
      </div>
      <div className="swap-caption" aria-live="polite" aria-atomic="true">
        <strong>{title}</strong>
        <p>{missing?"A piece is missing. Check the other outfits.":items.map(p=>p.name).join(" · ")}</p>
      </div>
      <div className="swap-decision">
        <button type="button" className="btn outline" onClick={()=>plan(draft)} disabled={missing}><CalendarDays size={17}/>Plan</button>
        <button type="button" className="btn primary" onClick={()=>open(draft)} disabled={missing}><PersonStanding size={17}/>Try on</button>
      </div>
      <p className="hint">Rotate the avatar, then switch outfits to compare the same angle. Unseen panels are estimates.</p>
    </div>
  </div>
}
