import {all,occasions,typeScore,type Focus,type Piece} from "./catalog"
import type {Styling} from "./closet"
import {styleOptions} from "./fit"

export const canCuff=(p:Piece)=>["Jeans","Chinos","Cargo pants","Dress trousers","Other pants","Wide-leg trousers","Linen trousers","Jumpsuit"].includes(p.kind)
export const hasPlacket=(p:Piece)=>p.group==="Tops"&&["Oxford shirt","Camp shirt","Polo shirt","Dress shirt","Batik shirt","Blouse","Overshirt"].includes(p.kind)

export function finishLook(items:Piece[],goal:Focus){
  const values:Styling={},steps:{action:string;why:string}[]=[]
  const {layer,top,canTuck,canRoll,zip}=styleOptions(items)
  const shoe=items.find(p=>p.group==="Shoes"),bottom=items.find(p=>p.group==="Bottoms")
  const best=occasions.map(occasion=>({occasion,fit:items.reduce((n,p)=>n+typeScore(p,occasion),0)})).sort((a,b)=>b.fit-a.fit)[0]
  const occasion=goal===all?best.occasion:goal
  const formal=["Office","Formal"].includes(occasion)
  const relaxed=["Casual","Vacation","Streetwear"].includes(occasion)
  const neat=formal||occasion==="Smart casual"
  const belt=items.some(p=>p.kind==="Belt"),tie=items.some(p=>p.kind==="Tie")
  const advise=(action:string,why:string)=>steps.push({action,why})
  if(canTuck&&top&&bottom){
    const full=belt||tie||formal||bottom.kind.includes("skirt")||bottom.kind==="Dress trousers"
    const loose=["Oversized","Relaxed"].includes(top.fit)
    const casualShape=["Hoodie","Sweater","Tunic","Athletic top"].includes(top.kind)
    const tuck=casualShape?"out":full?"in":loose||bottom.kind==="Wide-leg trousers"||neat?"front":"out"
    values.tuck=tuck
    const target=layer?"the inner top":"the top"
    if(tuck==="in")advise("Tuck in "+target,belt?"Show the belt and define the waist.":tie?"Keep the shirt smooth under the tie.":"Keep the waistline clean with "+bottom.kind.toLowerCase()+".")
    else if(tuck==="front")advise("Front tuck "+target,loose?"Give the roomy top some shape without adding bulk at the sides.":"Define the waist while keeping the sides relaxed.")
    else advise("Leave "+target+" untucked",casualShape?"Let the hem fall naturally without bunching.":"Keep a relaxed line over the "+bottom.kind.toLowerCase()+".")
  }
  const pants=items.find(canCuff)
  if(pants){
    const ankle=shoe&&["Sneakers","Canvas shoes","Trainers","Loafers","Ballet flats","Boots","Sandals"].includes(shoe.kind)
    const roll=!formal&&ankle&&["Jeans","Chinos","Linen trousers"].includes(pants.kind)&&pants.fit!=="Oversized"
    values.cuffs=roll?"single":"normal"
    if(roll)advise("Roll the cuffs once","A small break above your "+shoe.kind.toLowerCase()+" shows the shoe shape.")
    else advise("Keep the cuffs down",formal?"A continuous trouser line suits a more formal setting.":"Keep the leg line uninterrupted and avoid bulk around the ankle.")
  }
  if(layer){
    values.closure=zip&&occasion==="Workout"?"half":formal&&layer.kind==="Blazer"?"closed":"open"
    if(values.closure==="open")advise("Wear the "+layer.kind.toLowerCase()+" open",top?"Let the "+top.kind.toLowerCase()+" show through the center.":"Frame the outfit with two vertical lines.")
    else if(values.closure==="half")advise("Half zip the layer","Leave room for movement at the neck.")
    else advise("Button the blazer","Give the waist a more tailored line.")
  }
  if(top&&hasPlacket(top)&&!tie){
    values.buttons=occasion==="Formal"?"closed":occasion==="Vacation"?"two":"one"
    advise(values.buttons==="closed"?"Close the collar":values.buttons==="two"?"Open two buttons":"Open one button",formal?"Keep the collar neat.":"Soften the neckline.")
  }
  if(canRoll){
    values.sleeves=relaxed?"rolled":"down"
    advise(relaxed?"Roll the sleeves":"Keep sleeves down",relaxed?"Balance a casual outfit with a little more forearm showing.":"Keep the cuffs aligned for a sharper finish.")
  }
  return {values,steps,occasion}
}

// finishLook emits one recommendation per property, in the same order.
export function quickFinish(items:Piece[],goal:Focus,styling:Styling={}){
  const {steps,values}=finishLook(items,goal)
  const defaults:Styling={tuck:styleOptions(items,styling).tuck,closure:"open",buttons:"one",sleeves:"down",cuffs:"normal"}
  const tips=(Object.keys(values) as (keyof Styling)[]).map((key,i)=>({
    ...steps[i],key,patch:{[key]:values[key]} as Styling,active:(styling[key]??defaults[key])===values[key]
  }))
  const next=tips.find(t=>!t.active)
  if(next)return next
  // For dresses or a look that already has the suggested finish, offer a
  // relevant alternate detail instead of a control with no visible effect.
  const {layer,canRoll,canTuck}=styleOptions(items,styling)
  if(canRoll)return styling.sleeves==="rolled"?{action:"Lower sleeves",why:"Bring the cuffs back to the wrist.",patch:{sleeves:"down"} as Styling}:
    {action:"Roll the sleeves",why:"Show the forearm for a more relaxed finish.",patch:{sleeves:"rolled"} as Styling}
  if(layer)return styling.closure==="closed"?{action:"Open the layer",why:"Let the inner piece show.",patch:{closure:"open"} as Styling}:
    {action:"Close the layer",why:"Try a continuous line down the front.",patch:{closure:"closed"} as Styling}
  if(canTuck&&goal!=="Formal")return defaults.tuck==="out"?{action:"Try a front tuck",why:"Define the waist while keeping the sides loose.",patch:{tuck:"front"} as Styling}:
    {action:"Leave it untucked",why:"Let the hem fall naturally.",patch:{tuck:"out"} as Styling}
  if(items.some(p=>p.kind==="Watch"))return {action:"Switch watch wrist",why:"Try it on the other side.",patch:{watch:styling.watch==="right"?"left":"right"} as Styling}
  return undefined
}
