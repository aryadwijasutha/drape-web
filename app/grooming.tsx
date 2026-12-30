"use client"
import {useState} from "react"
import {Check} from "lucide-react"
import {eyeShades,eyeNames,faceNames} from "./face-options"
import type {Profile} from "./closet"
import {cuts,families,beards,facial,shades,shadeNames} from "./groom"

export function Grooming({p,set}:{p:Profile;set:(v:Profile)=>void}){
  const [filter,select]=useState("All")
  const [page,choose]=useState<"Hair"|"Facial hair"|"Face">("Hair")
  const jaw=page==="Facial hair"
  const current=jaw?facial(p):p.style
  const palette=jaw?p.beardTone??p.hair:p.hair
  const list=jaw?beards:cuts
  return <div className="grooming">
    <div className="segments" role="group" aria-label="Hair and face options">
      {(["Hair","Facial hair","Face"] as const).map(name=>name==="Face"&&p.portrait?null:
        <button type="button" key={name} aria-pressed={page===name} onClick={()=>choose(name)}>{name}</button>)}
    </div>
    {page==="Face"&&!p.portrait?<div className="face-options">
      <div className="room-field"><h3>Face shape</h3>
        <div className="pills" role="group" aria-label="Face shape">
          {faceNames.map((name,i)=><button type="button" className="pill" key={name} aria-pressed={(p.faceShape??0)===i} onClick={()=>set({...p,faceShape:i})}>{name}</button>)}
        </div>
      </div>
      <div className="room-field"><h3>Eye color · {eyeNames[p.eyes??0]}</h3>
        <div className="color-row" role="group" aria-label="Eye color">
          {eyeShades.map((c,i)=><button key={i} type="button" aria-label={eyeNames[i]+" eyes"} title={eyeNames[i]} className="swatch" aria-pressed={(p.eyes??0)===i} style={{background:c}} onClick={()=>set({...p,eyes:i})}/>)}
        </div>
      </div>
      <button type="button" className="text" disabled={!p.eyes&&!p.faceShape} onClick={()=>set({...p,eyes:undefined,faceShape:undefined})}>Reset face and eyes</button>
    </div>:<>
    <div className="groom-label"><b>{list[current]}</b>{(!jaw||current!==0)&&<span>{shadeNames[palette]}</span>}</div>
    {(!jaw||current!==0)&&<>
      {jaw&&<label className="check"><input type="checkbox" checked={p.beardTone==null} onChange={e=>set({...p,beardTone:e.target.checked?undefined:p.hair})}/>Match hair color</label>}
      <div className="color-row" role="group" aria-label={jaw?"Facial hair color":"Hair color"}>
        {shades.map((c,i)=><button key={i} className="swatch" type="button" aria-label={shadeNames[i]} title={shadeNames[i]} aria-pressed={i===palette} onClick={()=>set(jaw?{...p,beardTone:i}:{...p,hair:i})} style={{background:c}}/>)}
      </div>
    </>}
    {!jaw&&<div className="cut-filters" role="group" aria-label="Filter hairstyles">
      {["All","Short","Medium","Long","Tied"].map(name=><button key={name} aria-pressed={filter===name} onClick={()=>select(name)}>{name}</button>)}
    </div>}
    <div className="hair-grid gallery-heads">
      {list.map((name,i)=>!jaw&&filter!=="All"&&families[i]!==filter?null:<button key={name} aria-pressed={current===i}
          onClick={()=>set(jaw?{...p,beard:i!==0,facial:i}:{...p,style:i})}>
        <span><img loading="lazy" width="166" height="166" alt="" src={"/groom/"+(jaw?"face-":"hair-")+i+".webp"}/>{current===i&&<Check size={17}/>}</span>{name}
      </button>)}
    </div>
    {jaw&&p.portrait&&<p className="hint">Clean removes the added beard. Facial hair in your original photo will still be visible.</p>}
    </>}
  </div>
}
