"use client"
import {ChevronDown} from "lucide-react"
import {useState} from "react"
import {applicableReasons} from "./reason-model"
import type {Piece} from "./catalog"
import {resolve} from "./closet"
import {passReasons,type Vote,type PassReason} from "./personal"

const explain:Record<PassReason,string>={
  "Just this combination":"The pieces can still rank just as highly in other outfits.",
  "Colors clash":"Similar color pairings will rank lower.",
  "Too many layers":"Looks with an outer layer will rank lower.",
  "Too many patterns":"Looks with this many patterns or more will rank lower.",
  "Too formal":"We’ll favor more casual pairings with these clothes.",
  "Too casual":"We’ll favor dressier pairings with these clothes."
}

// Keep Pass a one-tap action. This editor always refers to the previous
// recommendation, even if the room has moved on to another look.
export function WhyPass({vote,stock,busy,commit,label,changed}:{vote:Vote;stock:Piece[];busy:boolean;commit:(payload:object)=>Promise<boolean>;label:string;changed?:(vote:Vote)=>void}){
  const [sending,wait]=useState(false)
  const [error,fail]=useState(false)
  if(vote.like)return null
  const ps=resolve(vote.ids,stock,{outerShirt:vote.outerShirt})
  const options=applicableReasons(ps,passReasons,vote.reason)
  async function choose(reason:string){
    if(sending||busy)return
    wait(true);fail(false)
    const next={...vote,reason:reason?reason as PassReason:undefined}
    try{
      if(await commit({op:"vote",vote:next}))changed?.(next)
      else fail(true)
    }catch{fail(true)}finally{wait(false)}
  }
  return <div className="pass-reason">
    <label><span>{label} <small>(optional)</small></span>
      <span className="select">
        <select disabled={busy||sending} value={vote.reason??""} onChange={e=>void choose(e.target.value)}>
          <option value="">No reason</option>
          {options.map(reason=><option key={reason}>{reason}</option>)}
        </select><ChevronDown size={16}/>
      </span>
    </label>
    {vote.reason&&!error&&<small role="status">{explain[vote.reason]}</small>}
    {error&&<small role="alert">Couldn’t save this reason. Try again.</small>}
  </div>
}
