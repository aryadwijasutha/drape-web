"use client"
import {useState} from "react"
import {Settings,Check} from "lucide-react"
import {Modal} from "../ui"
import type {Section,CollectionFilter} from "../catalog"

export function DemoSettings({collection,section,choose}:{
  collection:CollectionFilter;section:Section;choose:(filter:CollectionFilter,avatar:Section)=>void
}){
  const [draft,edit]=useState<{filter:CollectionFilter;avatar:Section}>()
  const close=()=>edit(undefined)
  return <>
    <button type="button" className="demo-settings" aria-haspopup="dialog" aria-label="Demo settings" title="Demo settings" onClick={()=>edit({filter:collection,avatar:section})}>
      <Settings size={19}/><span>Settings</span>
    </button>
    {draft&&<Modal tour="demoSettings" title="Demo settings" close={close}>
      <div className="inset demo-preferences">
        <h2>Demo settings</h2>
        <p>Changes apply to this sample session and reset on refresh.</p>
        <h3>Avatar</h3>
        <div className="prefs-choices" role="group" aria-label="Avatar">
          {(["Men","Women"] as const).map(s=><button key={s} aria-pressed={s===draft.avatar} onClick={()=>edit({...draft,avatar:s})}>{s==="Men"?"Male":"Female"}</button>)}
        </div>
        <h3>Clothes to show</h3>
        <div className="prefs-choices" role="group" aria-label="Clothes to show">
          {(["Men","Women","Both"] as const).map(s=><button key={s} aria-pressed={s===draft.filter} onClick={()=>edit({...draft,filter:s})}>{s}</button>)}
        </div>
        <div className="demo-apply">
          <button className="text" onClick={close}>Cancel</button>
          <button className="btn primary" onClick={()=>{close();if(draft.avatar!==section||draft.filter!==collection)choose(draft.filter,draft.avatar)}}><Check size={17}/>Apply</button>
        </div>
      </div>
    </Modal>}
  </>
}
