import {availableForMatching} from "./catalog"
import {all,typeScore,occasions,shirtKind,type Piece,type Focus,type Section,type Saved} from "./catalog"
import {preferences,signature,type ClosetData} from "./advisor"
import {validSelection} from "./closet"
import {suggestSwap} from "./swap"
import {rank} from "./style"
import {pairingTip} from "./accessory-pairing"
import {varied,changeText} from "./look-variety"

export type RequestLook={swapId?:string;section:Section;pool:Piece[];chosen:Piece[];pins:string[];goal:Focus;saved:Saved[];data:ClosetData;shuffle:boolean;retry:boolean}
export type MatchOption={pieces:Piece[];reason:string;occasion?:Focus}
export type Proposal=MatchOption&{alternatives?:MatchOption[]}
export function suggest(job:RequestLook,random=Math.random):Proposal{
  if(job.swapId)return suggestSwap(job,job.swapId)
  const {section,chosen,pins,goal,saved,data,shuffle,retry}=job
  const keep=shuffle?[]:chosen.filter(p=>pins.includes(p.id))
  const fail=(reason:string)=>({pieces:[],reason})
  if(!shuffle&&pins.some(id=>!keep.some(p=>p.id===id)))return fail("A pinned piece is unavailable. Update the pins and try again.")
  if(keep.some(p=>p.inLaundry))return fail("A piece is in the laundry. Mark it clean or take it off before completing this look.")
  if(keep.some(p=>p.unavailable))return fail("Unpause or remove the paused piece first.")
  const pool=[...keep,...job.pool.filter(p=>availableForMatching(p)&&!keep.some(k=>k.id===p.id))]
  if(!pool.length&&job.pool.some(p=>p.inLaundry))return fail("Your pieces are in the laundry or paused. Mark one clean or resume matching in Wardrobe.")
  if(!pool.length)return fail("Add some clothes or switch wardrobes to try samples.")
  const prefs=preferences(pool,data,section,"Top picks")
  const passed=new Set(data.votes.filter(v=>v.section===section&&!v.like).map(v=>signature(v.ids)))
  const permitted=(goal===all?occasions:[goal]).filter(o=>keep.every(p=>typeScore(p,o)>=3))
  if(!permitted.length)return fail(goal===all?"Your pins suit different occasions. Unpin one and try again.":"One of your pins doesn’t suit "+goal+". Try another occasion or unpin it.")
  const possible=pool.filter(p=>permitted.some(o=>typeScore(p,o)>=3))
  const has=(group:Piece["group"])=>possible.some(p=>p.group===group)
  const separates=keep.some(p=>p.group==="Tops"||p.group==="Bottoms")
  const setting=goal===all?"":" for "+goal
  if(separates||!has("One-pieces")){
    if(!has("Tops")&&!has("Bottoms"))return fail("Add a top and bottom or a one-piece"+setting+". Your outfit is unchanged.")
    if(!has("Tops"))return fail("Add or unpause a top"+setting+" to go with your bottoms.")
    if(!has("Bottoms"))return fail("Add or unpause bottoms"+setting+" to go with your top.")
  }else if(!has("Shoes")&&!has("Layers")&&!has("Accessories")&&(!has("Tops")||!has("Bottoms")||keep.some(p=>p.group==="One-pieces"))){
    return fail("Add shoes, a layer or an accessory"+setting+" to finish the one-piece.")
  }
  if(keep.length&&!validSelection(keep,section))return fail("Two pins use the same spot. Keep one of them and try again.")
  // Use one canonical accent for the core generator. Score the rest with the
  // same garments and occasion before the ranker prunes similar looks.
  const accessories=keep.filter(p=>p.group==="Accessories").sort((a,b)=>Number(b.kind==="Tie")-Number(a.kind==="Tie")||a.kind.localeCompare(b.kind))
  const anchors=keep.filter(p=>p.group!=="Accessories").concat(accessories.slice(0,1))
  const current=signature(chosen.map(p=>p.id))
  const options:{pieces:Piece[];occasion:Focus;why:string;score:number}[]=[]
  const seen=new Set([current,...passed])
  const attempt=(locked:Piece[])=>{
    const ranked=rank(pool,goal,locked.map(p=>p.id),saved,0,{...prefs,collect:true,completeWith:accessories.slice(1)})
    let choices=ranked.options??[]
    if(locked.some(p=>p.group==="Layers"&&shirtKind(p.kind))&&!locked.some(p=>p.group==="Tops")){
      const light=choices.filter(l=>["T-shirt","Tank top","Knit top","Camisole","Crop top"].includes(l.pieces[0].kind)||l.pieces[0].group==="One-pieces")
      if(light.length)choices=light
    }
    for(const look of choices){
      const pieces=look.pieces
      if(!validSelection(pieces,section)||!keep.every(k=>pieces.includes(k))||pieces.length<=keep.length)continue
      const code=signature(pieces.map(p=>p.id))
      if(seen.has(code))continue
      seen.add(code)
      options.push({pieces,score:look.score,occasion:look.occasion,why:pairingTip(accessories,pieces)||look.why[0]})
      if(options.length>=32)break
    }
  }
  attempt(anchors)
  // A fully pinned base can leave only an optional layer or accessory to add.
  const pinnedBase=keep.some(p=>p.group==="One-pieces")||keep.some(p=>p.group==="Tops")&&keep.some(p=>p.group==="Bottoms")
  if(!shuffle&&keep.length>=1&&(!options.length||pinnedBase&&options.length<3)){
    const canExpand=pinnedBase&&options.length<3
    for(const p of pool.filter(p=>["Accessories","Layers"].includes(p.group)&&!anchors.some(q=>q.group===p.group)).slice(0,18)){
      attempt([...anchors,p])
      if(options.length>=16||(!canExpand&&!retry&&options.length))break
    }
  }
  if(!options.length&&passed.size&&seen.size===new Set([current,...passed]).size&&passed.has(current))return fail("No fresh match left. Undo your pass or try another occasion.")
  if(!options.length&&keep.length&&keep.length===pool.length)return fail("Every available piece is pinned. Add shoes, a layer or an accessory, or release a pin.")
  if(!options.length)return fail(retry?"No other strong match. Try another occasion or change a piece.":shuffle?"No fresh look for this selection. Try a different occasion or wardrobe.":"No strong additions for these pieces. Try another occasion, remove an item or include samples.")
  const first=shuffle||retry?options[Math.floor(random()*options.length)]:options[0]
  const choices:MatchOption[]=varied(options,first).map(({pieces,occasion,why},index)=>{
    const change=index?changeText(pieces,first.pieces)+" ":""
    return {pieces,occasion,reason:occasion+" · "+change+why}
  })
  return {...choices[0],alternatives:choices}
}
