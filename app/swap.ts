import type {MatchOption,Proposal,RequestLook} from "./complete"
import {cleanStyle,type Styling,slot,validSelection,asLayer,canLayer} from "./closet"
import {availableForMatching,all,type Piece,type Occasion} from "./catalog"
import {preferences,signature} from "./advisor"
import {rank} from "./style"
import {changes,varied} from "./look-variety"
import {pairingTip} from "./accessory-pairing"

export const swapBase=(pieces:Piece[])=>pieces.length>=2&&(pieces.some(p=>p.group==="One-pieces")||
  pieces.some(p=>p.group==="Tops")&&pieces.some(p=>p.group==="Bottoms"))

type Scored={pieces:Piece[];occasion:Occasion;score:number;priority:number;reason:string}
export function suggestSwap(job:RequestLook,id:string):Proposal{
  const {chosen,pool,section,pins,data,goal}=job
  const fail=(reason:string)=>({pieces:[],reason})
  const before=chosen.find(p=>p.id===id)
  if(!before||!validSelection(chosen,section)||!swapBase(chosen))return fail("Complete your outfit before swapping a piece.")
  if(pins.includes(id))return fail("Unpin this piece to swap it.")
  if(pins.some(pin=>!chosen.some(p=>p.id===pin)))return fail("A pinned item is missing. Check your pins first.")
  const rest=chosen.filter(p=>p!==before)
  if(rest.some(p=>!availableForMatching(p)))return fail("Another piece is paused or in laundry. Make it available or swap that piece first.")
  const occupied=new Set(chosen.map(p=>p.id))
  const options:Scored[]=[]
  const stock=pool.filter(p=>!occupied.has(p.id)&&availableForMatching(p))
  const prefs=preferences([...rest,...stock],data,section,"Top picks")
  const liked=new Set(job.saved.flatMap(s=>s.ids))
  let eligible=0
  for(const item of stock){
    const next=before.group==="Layers"&&canLayer(item)?asLayer(item):item
    if(slot(next)!==slot(before)||!changes([next],[before]).length)continue
    eligible++
    const pieces=chosen.map(p=>p===before?next:p)
    if(!validSelection(pieces,section)||prefs.excluded?.has(signature(pieces.map(p=>p.id))))continue
    // Lock the entire candidate. Optional layers or extras must not change
    // while we compare the single requested slot. A tie needs its collar.
    const extras=pieces.filter(p=>p.group==="Accessories").sort((a,b)=>Number(b.kind==="Tie")-Number(a.kind==="Tie"))
    const locked=pieces.filter(p=>p.group!=="Accessories"||p===extras[0]).map(p=>p.id)
    const result=rank(pieces,goal,locked,[],0,{...prefs,completeWith:extras.slice(1),collect:true})
    const look=result.options?.[0]
    if(!look||result.bestRank===undefined||look.pieces.length!==pieces.length||!pieces.every(p=>look.pieces.includes(p)))continue
    const reason=pairingTip(extras,look.pieces)||look.why.find(line=>line.toLowerCase().includes(next.kind.toLowerCase()))||look.why[0]
    options.push({pieces,score:look.score,priority:result.bestRank+(liked.has(next.id)?.45:0),occasion:look.occasion,
      reason:look.occasion+" · Try "+next.name+" instead of "+before.name+". "+reason})
  }
  if(!eligible)return fail("No other available "+(before.group==="Accessories"?before.kind.toLowerCase():"piece for this slot")+" with a different style. Your outfit is unchanged.")
  if(!options.length)return fail("No strong swap"+(goal===all?"":" for "+goal)+". Try a different piece or occasion. Your outfit is unchanged.")
  options.sort((a,b)=>b.priority-a.priority||b.score-a.score)
  const alternatives=varied(options,options[0]).map(({pieces,occasion,reason})=>({pieces,occasion,reason}))
  return {...alternatives[0],alternatives}
}

export function swapPreviews(original:Piece[],replace:string,options:MatchOption[],style?:Styling){
  const before=original.find(p=>p.id===replace)
  if(!before)return []
  const seen=new Set(original.map(p=>p.id))
  const result=[{item:before,choice:-1,pieces:original,styling:style}]
  for(const [choice,{pieces}] of options.entries()){
    const item=pieces.find(p=>!seen.has(p.id))
    if(!item||slot(item)!==slot(before)||pieces.length!==original.length||
      pieces.some(p=>p.id===replace)||!original.every(p=>p.id===replace||pieces.some(other=>other.id===p.id)))continue
    result.push({item,choice,pieces,styling:cleanStyle(style,pieces)})
    seen.add(item.id)
    if(result.length===4)break
  }
  return result
}
