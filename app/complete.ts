import {all,sectionOf,shirtKind,type Piece,type Focus,type Section,type Saved} from "./catalog"
import {preferences,signature,type ClosetData} from "./advisor"
import {validSelection} from "./closet"
import {rank,restore} from "./style"

export type RequestLook={section:Section;pool:Piece[];chosen:Piece[];pins:string[];goal:Focus;saved:Saved[];data:ClosetData;shuffle:boolean;retry:boolean}
export type Proposal={pieces:Piece[];reason:string}
export function suggest(job:RequestLook,random=Math.random):Proposal{
  const {section,chosen,pins,goal,saved,data,shuffle,retry}=job
  const keep=shuffle?[]:chosen.filter(p=>pins.includes(p.id))
  const fail=(reason:string)=>({pieces:[],reason})
  if(keep.some(p=>p.unavailable))return fail("Unpause or remove the paused piece first.")
  const pool=[...keep,...job.pool.filter(p=>!p.unavailable&&sectionOf(p)===section&&!keep.some(k=>k.id===p.id))]
  if(!pool.length)return fail("Add some clothes or switch wardrobes to try samples.")
  const prefs=preferences(pool,data,section,"Top picks")
  // The ranker scores one accessory at a time. Preserve all manually selected
  // slots and require each additional accessory to work with the same core.
  const accessories=keep.filter(p=>p.group==="Accessories").sort((a,b)=>Number(b.kind==="Tie")-Number(a.kind==="Tie"))
  const anchors=keep.filter(p=>p.group!=="Accessories").concat(accessories.slice(0,1))
  const current=signature(chosen.map(p=>p.id))
  const options:Proposal[]=[]
  const attempt=(locked:Piece[])=>{
    const ranked=rank(pool,goal,locked.map(p=>p.id),saved,0,{...prefs,collect:true})
    let choices=ranked.options??[]
    if(locked.some(p=>p.group==="Layers"&&shirtKind(p.kind))&&!locked.some(p=>p.group==="Tops")){
      const light=choices.filter(l=>["T-shirt","Tank top","Knit top","Camisole","Crop top"].includes(l.pieces[0].kind)||l.pieces[0].group==="One-pieces")
      if(light.length)choices=light
    }
    for(const look of choices){
      const base=look.pieces.filter(p=>p.group!=="Accessories")
      if(accessories.slice(1).some(p=>{
        const items=[...base,p]
        return (restore({ids:items.map(a=>a.id),occasion:look.occasion},items)?.score??0)<77
      }))continue
      const pieces=[...look.pieces,...accessories.slice(1)]
      if(!validSelection(pieces,section)||!keep.every(k=>pieces.includes(k))||pieces.length<=keep.length)continue
      if(signature(pieces.map(p=>p.id))===current)continue
      options.push({pieces,reason:look.occasion+" · "+look.title})
      if(options.length===16)break
    }
  }
  attempt(anchors)
  // A fully pinned base can leave only an optional layer or accessory to add.
  if(!options.length&&!shuffle&&keep.length>=1){
    for(const p of pool.filter(p=>["Accessories","Layers"].includes(p.group)&&!anchors.some(q=>q.group===p.group)).slice(0,18)){
      attempt([...anchors,p])
      if(options.length>=16||(!retry&&options.length))break
    }
  }
  if(!options.length)return fail(retry?"No other strong match. Try another occasion or change a piece.":shuffle?"No fresh look for this selection. Try a different occasion or wardrobe.":"No strong additions for these pieces. Try another occasion, remove an item or include samples.")
  return shuffle||retry?options[Math.floor(random()*options.length)]:options[0]
}
