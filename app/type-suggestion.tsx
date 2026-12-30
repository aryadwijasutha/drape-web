"use client"
import {ChevronDown,Sparkles} from "lucide-react"
import {usableExample} from "./personal-types"
import {groupOf,combinedSamples} from "./catalog"
import {accessoryGroups,accessoryChoices} from "./item-types"
import {accessoryOptions,type TypeHint} from "./identify"
import type {Quality} from "./photo-review"
import {useMemo,useState} from "react"

const illustrations=new Map(combinedSamples.filter(p=>p.group==="Accessories").map(p=>[p.kind,p.photo]))
function AccessoryPicker({guesses,current,pick}:{guesses:string[];current:string;pick:(kind:string)=>void}){
  const [group,setGroup]=useState("")
  const options=accessoryChoices(group,guesses)
  return <section className="accessory-picker" aria-label="Accessory types">
    <label className="select">
      <select value={group} aria-label="Accessory group" onChange={e=>setGroup(e.target.value)}>
        <option value="">{guesses.length?"Suggested shapes":"Choose a group"}</option>
        {accessoryGroups.map(g=><option key={g.group} value={g.group}>{g.group} ({g.types.length})</option>)}
      </select><ChevronDown size={16}/>
    </label>
    <div role="group" aria-label={group||"Suggested accessories"}>
      {options.map(name=><button type="button" key={name} aria-pressed={name===current} onClick={()=>pick(name)}>
        <img alt="" width={44} height={44} loading="lazy" src={illustrations.get(name)}/>
        <span>{name}</span>
      </button>)}
    </div>
  </section>
}

export function TypeSuggestion({hint,kind,manual,pick,quality,confirm=false}:{confirm?:boolean;quality?:Quality;hint?:TypeHint;kind:string;manual:boolean;pick:(value:string)=>void}){
  const [narrow,limit]=useState(false)
  const accessories=useMemo(()=>accessoryOptions(quality),[quality])
  if(!hint)return null
  const label=hint.source==="example"?"From your examples":hint.source==="wardrobe"?"Matched a saved piece":hint.source==="filename"?"From the file name":"From the photo"
  const options=manual?[hint.kind].filter(v=>v&&v!==kind):hint.alternates
  const showHint=narrow||!manual||!!kind&&groupOf(kind)==="Accessories"
  if(manual&&!options.length&&!showHint)return null
  return <div className="type-guess">
    <span role="status"><Sparkles size={15}/>{narrow?(accessories.length?"Pick a shape or browse by group.":"No close shape. Choose a group to browse all accessories."):manual?"Your choice · "+groupOf(kind):hint.review?"Possible match · Check the type":hint.kind?label+" · "+groupOf(hint.kind):
      options.length?"Which type looks right?":"Couldn’t tell the type. Choose it above."}</span>
    {!manual&&!narrow&&confirm&&hint.review&&kind&&<button type="button" className="text narrow-guess" onClick={()=>pick(kind)}>Confirm {kind.toLowerCase()}</button>}
    {narrow&&<AccessoryPicker guesses={accessories} current={kind} pick={value=>{limit(false);pick(value)}}/>}
    {!narrow&&options.length>0&&<div>{options.map(option=><button type="button" key={option} onClick={()=>{limit(false);pick(option)}}>{manual?"Use "+option:option}</button>)}</div>}
    {showHint&&<button type="button" className="text narrow-guess" aria-pressed={narrow} onClick={()=>limit(!narrow)}>{narrow?"All suggestions":"Try accessories"}</button>}
  </div>
}

export function ExampleChoice({kind,imageKey,value,change}:{kind:string;imageKey?:string;value?:boolean;change:(on:boolean)=>void}){
  if(!kind||!usableExample(imageKey))return null
  return <label className="teach-type">
    <input type="checkbox" checked={!!value} onChange={e=>change(e.target.checked)}/>
    <span>Use as an example for {kind}<small>Suggest this type for similar shapes in my wardrobe.</small></span>
  </label>
}
