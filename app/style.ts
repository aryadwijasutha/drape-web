import {accessoryBonus,footwearBonus,insulating} from "./accessory-pairing"
import {socks} from "./extra-types"
import {validSelection} from "./closet"
import {availableForMatching} from "./catalog"
import { type Piece, type Color, type Occasion, type Saved, type Focus, typeScore, all, occasions, validOutfit, sectionOf } from "./catalog"

import {affinity,type Preferences} from "./personal"

const neutral = new Set<Color>(["Charcoal","White","Cream","Gray","Black","Beige","Navy","Silver"])
const bright = new Set<Color>(["Yellow","Orange","Red","Pink","Purple","Green","Teal","Mint","Lavender"])
const tones: Color[][] = [
  ["Cream","Blue"],["Pink","Navy"],["Pink","Beige"],["Black","Burgundy"],["Black","Charcoal"],["Light blue","Brown"],["Olive","Beige"],["Light blue","Navy"],["Charcoal","Blue"],["Cream","Brown"],["Black","White"],
  ["Cream","Olive"],["White","Navy"],["Charcoal","Gray"],["Burgundy","Gray"],["Rust","Blue"],
  ["Pink","Navy"],["White","Blue"],["Navy","Brown"],["Olive","White"],["Beige","Brown"],["Black","Gray"]
]
function colorCost(a:Color,b:Color){
  if (a===b) return neutral.has(a)?2:6
  if(tones.some(pair=>pair.includes(a)&&pair.includes(b)))return 0
  if(neutral.has(a)||neutral.has(b))return 2
  return bright.has(a)&&bright.has(b)?15:5
}
const pairings:Record<string,string[]>={
  "Camp shirt":["Chinos","Shorts","Linen trousers"],"Oxford shirt":["Dress trousers","Chinos"],
  "Suit & tie":["Dress trousers"],"T-shirt":["Jeans","Cargo pants","Shorts"],"Hoodie":["Jeans","Joggers"],
  "Polo shirt":["Chinos","Linen trousers"],"Dress shirt":["Dress trousers"],"Athletic top":["Athletic shorts","Joggers","Leggings"],
  "Knit top":["Jeans","Wide-leg trousers","Midi skirt","Satin skirt"],"Blouse":["Midi skirt","Satin skirt","Wide-leg trousers","Pencil skirt"]
}
const prefer:Record<Occasion,string[]> = {
  Casual:["Sneakers","Sunglasses"],"Smart casual":["Loafers","Watch"],Office:["Loafers","Watch"],
  Streetwear:["Trainers","Cap"],Formal:["Dress shoes","Watch"],Vacation:["Sandals","Sunglasses"],"Date night":["Loafers","Watch"], Workout:["Running shoes","Cap"]
}
const womenPrefer:Record<Occasion,string[]>={
  Casual:["Sneakers","Sunglasses"],"Smart casual":["Ballet flats","Handbag"],Office:["Ballet flats","Watch"],
  Streetwear:["Trainers","Cap"],Formal:["Heels","Handbag"],Vacation:["Sandals","Sunglasses"],"Date night":["Heels","Handbag"],Workout:["Running shoes","Cap"]
}
const preferred=(p:Piece,o:Occasion)=>(sectionOf(p)==="Women"?womenPrefer:prefer)[o]
const names:Record<string,string> = {
  "Knit top":"Everyday Ease",Blouse:"Soft Tailoring","Midi dress":"City Chic",Sundress:"Sunlit Linen",Jumpsuit:"One & Done","Camp shirt":"Weekend Ease","Oxford shirt":"Modern Classic","T-shirt":"Off Duty","Polo shirt":"Quiet Luxury","Suit & tie":"After Hours",
  "Athletic top":"In Motion", "Dress shirt":"Sharp Lines", Sweater:"Soft Structure", Overshirt:"Easy Layers",
  "Batik shirt":"Batik Edit", Hoodie:"Street Standard", "Tank top":"Sun Break"
}
const titleByOccasion: Record<Occasion,string> = { Casual:"Easy Going", "Smart casual":"Polished Ease", Office:"Office Hours", Streetwear:"City Rhythm",Formal:"Black Tie", "Date night":"Evening Edit",Vacation:"On Holiday",Workout:"Active Hours" }
export type Look = Saved & {pieces: Piece[], title:string, score:number, why:string[], base:string}
export function describe(pieces:Piece[], occasion:Occasion) {
  const [top,bottom]=pieces
  const shoe=pieces.find(p=>p.group==="Shoes"), layered=pieces.find(p=>p.group==="Layers")
  const accessory=pieces.find(p=>p.group==="Accessories")
  const main=layered||top
  const casual=occasion==="Casual"||occasion==="Streetwear"||occasion==="Vacation"
  const text=(c:Color)=>c.toLowerCase()
  if(top.group==="One-pieces"){
    const simple=top.pattern==="Solid"
    const lines=[simple?"The "+text(top.color)+" "+top.kind.toLowerCase()+" creates a single, uninterrupted line.":"The "+top.pattern.toLowerCase()+" "+top.kind.toLowerCase()+" gives the look its focal point."]
    if(shoe)lines.push(shoe.color===top.color?"Matching "+text(shoe.color)+" "+shoe.kind.toLowerCase()+" carry that color down to the ground.":"The "+text(shoe.color)+" "+shoe.kind.toLowerCase()+(casual?" keep the outfit relaxed.":" add contrast at the hem."))
    if(layered)lines.push("Wear the "+layered.kind.toLowerCase()+" open to show the shape underneath.")
    if(accessory)lines.push("The "+text(accessory.color)+" "+accessory.kind.toLowerCase()+(accessory.color===shoe?.color?" ties in with the shoes.":" adds a finishing detail."))
    return lines
  }
  const colorLine=main.color===bottom.color?
    "Matching "+text(main.color)+" separates give this look a clean, continuous line.":
    neutral.has(bottom.color)&&!neutral.has(main.color)?
      "The "+text(bottom.color)+" base lets the "+text(main.color)+" "+main.kind.toLowerCase()+" stand out.":
      "Pairing "+text(main.color)+" with "+text(bottom.color)+" gives the outfit "+(colorCost(main.color,bottom.color)===0?"a clear, balanced contrast.":"a simple two-color foundation.")
  let fitLine=""
  if(top.pattern!=="Solid"&&bottom.pattern==="Solid") fitLine="Solid bottoms give the "+top.pattern.toLowerCase()+" top room to stand out."
  else if(top.fit==="Oversized"||top.fit==="Relaxed")fitLine=bottom.fit==="Relaxed"?"Roomy shapes carry through both pieces for a relaxed silhouette.":"The cleaner line of the "+bottom.kind.toLowerCase()+" balances the loose top."
  else fitLine=casual?"Leave the "+top.kind.toLowerCase()+" untucked for an easy finish.":occasion==="Workout"?"Keep the layers light for easy movement.":top.kind==="Suit & tie"?"The tailored lines keep the look formal from collar to hem.":"Tuck the "+top.kind.toLowerCase()+" into the "+bottom.kind.toLowerCase()+" for a defined waist."
  if(top.kind==="Knit top"&&["Wide-leg trousers","Jeans","Midi skirt"].includes(bottom.kind))fitLine="The fitted knit balances the extra volume below the waist."
  if(top.kind==="Blouse"&&bottom.kind.includes("skirt"))fitLine="Tuck the blouse into the skirt to keep the waistline clear."
  const finish = shoe&&accessory&&accessory.color===shoe.color?"The "+text(shoe.color)+" "+accessory.kind.toLowerCase()+" picks up the color of the "+shoe.kind.toLowerCase()+".":
    shoe?"The "+text(shoe.color)+" "+shoe.kind.toLowerCase()+(["Sneakers","Trainers","Running shoes","Sandals","Canvas shoes"].includes(shoe.kind)?" keep the look relaxed.":" give the outfit a polished finish."):""
  return [colorLine,fitLine,finish].filter(Boolean).map(s=>s[0].toUpperCase()+s.slice(1))
}
function evaluate(items:Piece[],o:Occasion){
  const [t,b]=items
  const s=items.find(x=>x.group==="Shoes")
  const a=items.find(x=>x.group==="Accessories")
  const l=items.find(x=>x.group==="Layers")
  const ideal=preferred(t,o)
  let cost=0
  for(const p of items){
    const v=typeScore(p,o)
    if(!v) return 0
    cost+=(5-v)*(p.group==="Accessories"?1.5:4)
    if (v<=2&&p.group!=="Accessories") cost+=7
  }
  if(t.group==="One-pieces"){
    if(items.length<2||a?.kind==="Tie")return 0
    if(s)cost+=(s.kind===ideal[0]?0:3)+(s.color===t.color?0:colorCost(t.color,s.color))
    if(a)cost+=(a.kind===ideal[1]?0:2)+Math.max(0,colorCost(a.color,t.color)-2)
    else if(s)cost+=2
    if(l)cost+=colorCost(l.color,t.color)+(l.pattern!=="Solid"&&t.pattern!=="Solid"?12:0)
    if(t.pattern!=="Solid"&&a?.pattern&&a.pattern!=="Solid")cost+=7
    return Math.max(0,Math.round(99-cost))
  }
  if(t.kind==="Suit & tie"&&(l||a?.kind==="Tie"||b.kind!=="Dress trousers"||t.color!==b.color)) return 0
  if(a?.kind==="Tie"&&!(["Oxford shirt","Dress shirt"].includes(t.kind)))return 0
  if(l&&t.kind==="Hoodie"&&l.kind==="Blazer")return 0
  if(o==="Formal"&&t.kind!=="Suit & tie"&&!l)cost+=3
  const volume=t.fit==="Oversized"&&b.fit==="Slim"||b.fit==="Oversized"&&t.fit==="Slim"
  if(volume)cost+=o==="Streetwear"?4:9
  if([t,b,l].filter(p=>p&&p.pattern!=="Solid").length>1)cost+=15
  if (!pairings[t.kind]?.includes(b.kind)) cost+=2
  if(b.kind==="Shorts"&&s?.kind==="Loafers")cost+=6
  if(t.fit==="Oversized"&&["Oversized","Relaxed"].includes(b.fit))cost+=2
  if(s?.kind==="Trainers"&&a?.kind==="Cap"&&a.color!==s.color&&a.color!==t.color&&a.color!==b.color)cost+=2
  cost+=t.kind==="Suit & tie"?0:colorCost(t.color,b.color)*1.8
  if(l)cost+=colorCost(t.color,l.color)+colorCost(b.color,l.color)
  if(s){
    cost+=s.kind===ideal[0]?0:2
    cost+=Math.max(0,colorCost(s.color,t.color)+colorCost(s.color,b.color)-2)*.85
    if(s.color===b.color&&o!=="Formal")cost+=1
  }
  if(a){
    cost+=a.kind===ideal[1]?0:2
    if(a.color!==s?.color)cost+=Math.max(0,colorCost(a.color,b.color)-2)
    if(a.kind==="Belt"&&s&&s.color!==a.color) cost+=5
  }
  if(new Set(items.map(p=>p.color).filter(c=>bright.has(c))).size>2)cost+=18
  return Math.max(0,Math.round(99-cost))
}
function formatLook(items:Piece[],o:Occasion,score:number):Look {
  let title=names[items[0].kind]||titleByOccasion[o]
  if(o==="Office"&&items[0].kind==="Suit & tie")title="Boardroom Classic"
  if(o==="Vacation")title="Coastal Days"
  if(o==="Date night")title="Evening Edit"
  if(o==="Workout")title="In Motion"
  if(o==="Formal")title="Tailored Evening"
  if(o==="Streetwear"&&items[0].kind==="T-shirt") title="Off Duty"
  if(items[1].kind==="Cargo pants")title="Urban Utility"
  if(items.some(p=>p.group==="Layers"))title="Layered Ease"
  return {pieces:items,ids:items.map(x=>x.id),occasion:o,title,score,why:describe(items,o),base:items[0].id+"~"+items[1].id}
}
export function restore(s:Saved,items:Piece[]){
  const pieces=s.ids.map(id=>items.find(p=>p.id===id)).filter((p):p is Piece=>!!p)
  if(pieces.length!==s.ids.length||!validOutfit(pieces))return
  const result=formatLook(pieces,s.occasion,evaluate(pieces,s.occasion))
  if(s.title)result.title=s.title
  return result
}
export function rank(items:Piece[],focus:Focus,anchor:string|string[], favorites:Saved[],round:number,prefs:Preferences={}):{looks:Look[],more:boolean,total:number,partners:string[],options?:Look[],bestRank?:number}{
  const companions=prefs.completeWith??[]
  const allIds=typeof anchor==="string"?(anchor?[anchor]:[]):anchor
  const pins=items.filter(p=>availableForMatching(p)&&allIds.includes(p.id))
  const pinnedExtras=pins.filter(p=>p.group==="Accessories").concat(companions)
  const sock=pinnedExtras.find(p=>socks(p.kind))
  const locked=(g:Piece["group"])=>pins.find(p=>p.group===g)
  const separates=locked("Tops")||locked("Bottoms")
  const dressLock=locked("One-pieces")
  if(companions.length&&(!locked("Accessories")||companions.some(p=>p.group!=="Accessories"||!items.includes(p)||!availableForMatching(p))||!validSelection([...pins,...companions],sectionOf(pins[0]))))
    return {looks:[],more:false,total:0,partners:[]}
  if(pins.length!==allIds.length||new Set(pins.map(p=>p.group)).size!==pins.length||separates&&dressLock)
    return {looks:[],more:false,total:0,partners:[]}
  const pool=items.filter(p=>availableForMatching(p)&&(!locked(p.group)||pins.includes(p))&&!(separates&&p.group==="One-pieces")&&!(dressLock&&["Tops","Bottoms"].includes(p.group)))
  const pref=new Map(pool.map(p=>[p,affinity(p,prefs.styles??[])+(prefs.favorites?.includes(p.id)?3:0)+(prefs.bias?.(p)??0)]))
  const bump=(p:Piece)=>pref.get(p)||0
  const liked=new Set(favorites.flatMap(s=>s.ids))
  const candidates=new Map<string,{pieces:Piece[],rank:number,score:number,occasion:Occasion}>()
  const hasShoes=pool.some(x=>x.group==="Shoes")
  for (const o of focus===all?occasions:[focus]) {
    if(pins.some(p=>typeScore(p,o)<3)||companions.some(p=>typeScore(p,o)<3))continue
    const get=(g:Piece["group"])=>pool.filter(x=>x.group===g&&typeScore(x,o)>=3&&!(prefs.climate==="Hot"&&insulating(x)&&!pins.includes(x)))
      .sort((x,y)=>typeScore(y,o)-typeScore(x,o)||bump(y)-bump(x)||Number(liked.has(y.id))-Number(liked.has(x.id)))
    const tops=get("Tops"),bottoms=get("Bottoms"), shoes=get("Shoes"), acc=get("Accessories"),layers=get("Layers")
    if(hasShoes&&!shoes.length) continue
    const record=(pieces:Piece[],score:number)=>{
      if(score<77||pins.some(p=>!pieces.includes(p))||!validOutfit(pieces))return
      if(companions.length){
        const core=pieces.filter(p=>p.group!=="Accessories")
        for(const accessory of companions){
          score=Math.min(score,evaluate([...core,accessory],o))
          if(score<77)return
        }
        pieces=pieces.concat(companions)
      }
      if(prefs.excluded?.size&&prefs.excluded.has(pieces.map(p=>p.id).sort().join("~")))return
      const main=pieces[0].group==="One-pieces"?1:2
      const key=pieces.slice(0,Math.max(2,main+Number(hasShoes))).map(p=>p.id).join("~")
      const versatility=focus===all ? occasions.filter(other=>pieces.every(p=>typeScore(p,other)>=3)).length*.8 : 0
      const rank=score+(pinnedExtras.length?accessoryBonus(pinnedExtras,pieces):0)+(prefs.pair?.(pieces)??0)+pieces.reduce((v,p)=>v+bump(p),0)*.76+versatility+pieces.reduce((v,p)=>v+(liked.has(p.id)?0.45:0),0)+(pieces.some(p=>p.group==="Layers") ? 0.35 : 0)
      if((candidates.get(key)?.rank||0)<rank)candidates.set(key,{pieces,score,rank,occasion:o})
    }
    const accent=(xs:Piece[],t:Piece,b:Piece,group:"Shoes"|"Accessories")=>xs.map(p=>{
      const color=group==="Shoes"?colorCost(t.color,p.color)+colorCost(b.color,p.color):colorCost(b.color,p.color)
      return {p, n:typeScore(p,o)*4+(group==="Shoes"?footwearBonus(sock,p):0)+(preferred(t,o).includes(p.kind)?5:0)-color+(liked.has(p.id)?1:0)+bump(p)}
    }).sort((x,y)=>y.n-x.n).map(q=>q.p)
    if(!separates)for(const dress of get("One-pieces")){
      const feet=hasShoes?accent(shoes,dress,dress,"Shoes").slice(0,4):[undefined]
      const extras=accent(acc,dress,dress,"Accessories").filter(p=>p.kind!=="Tie").slice(0,3)
      const options=locked("Accessories")?extras:[...extras,undefined]
      const layersForDress=locked("Layers")?[locked("Layers")!]:[undefined,...layers.filter(l=>!hasShoes||typeScore(l,o)===5).slice(0,2)]
      for(const s of feet)for(const l of layersForDress)for(const a of options){
        const outfit=[dress,s,l,a].filter((p):p is Piece=>!!p)
        if(outfit.length>1)record(outfit,evaluate(outfit,o))
      }
    }
    if(dressLock)continue
    for(const t of tops)for(const b of bottoms) {
      if(colorCost(t.color,b.color)>10)continue
      const feet=hasShoes?accent(shoes,t,b,"Shoes").slice(0,4):[undefined]
      const extra=accent(acc,t,b,"Accessories").find(p=>p.kind!=="Tie"||["Oxford shirt","Dress shirt"].includes(t.kind))
      const layer=layers.find(l=>(typeScore(l,o)===5||prefs.climate==="Cold"||prefs.climate==="Rainy")&&colorCost(l.color,t.color)<=2&&colorCost(l.color,b.color)<=2)
      const outer=locked("Layers")?[locked("Layers")!]:layer?[undefined,layer]:[undefined]
      for (const s of feet)for(const l of outer) {
        const bare=[t,b,s,l].filter((p):p is Piece=>!!p)
        let pieces=extra?[...bare,extra]:bare
        let score=evaluate(pieces,o)
        if(extra&&!pins.includes(extra)&&score<evaluate(bare,o)&&(score<77||score<evaluate(bare,o)-3)){pieces=bare;score=evaluate(bare,o)}
        record(pieces,score)
      }
    }
  }
  if(!candidates.size&&hasShoes&&!locked("Shoes"))return rank(pool.filter(p=>p.group!=="Shoes"),focus,anchor,favorites,round,prefs)
  const sorted=Array.from(candidates.values()).sort((a,b)=>b.rank-a.rank)
  const strong=sorted.filter((x,i)=>i<(prefs.bias?12:3)||x.rank>=sorted[0].rank-13).slice(0,250)
  const chosen:typeof strong=[]
  // Greedily select visually distinct combinations, preserving the strongest option first.
  while(chosen.length<Math.min(strong.length,30)) {
    let best=-Infinity, candidate
    for(const c of strong){
      if(chosen.includes(c))continue
      let penalty=0
      for (const prev of chosen){
        const sameTop=c.pieces[0]===prev.pieces[0],sameBottom=c.pieces[1]===prev.pieces[1]
        const sameShoe=hasShoes&&c.pieces.find(p=>p.group==="Shoes")===prev.pieces.find(p=>p.group==="Shoes")
        if(sameTop&&sameBottom)penalty+=22
        if(c.pieces[0].group==="One-pieces"&&prev.pieces[0].group==="One-pieces")penalty+=6
        if(sameTop&&!pins.includes(c.pieces[0]))penalty+=9
        if(sameBottom&&!pins.includes(c.pieces[1]))penalty+=6
        if(sameShoe&&!locked("Shoes"))penalty+=4
        if(focus===all&&prev.occasion===c.occasion)penalty+=4
      }
      if(c.rank-penalty>best){candidate=c;best=c.rank-penalty}
    }
    if(!candidate)break
    chosen.push(candidate)
  }
  const batch=chosen.length>3?(round%Math.ceil(chosen.length/3))*3:0
  const result=chosen.slice(batch,batch+3)
  if(chosen.length>3&&result.length<3)result.push(...chosen.slice(0,3-result.length))
  const looks=result.map(v=>formatLook(v.pieces,v.occasion,v.score))
  if(!prefs.styles?.length&&!prefs.favorites?.length&&!prefs.bias)looks.sort((a,b)=>b.score-a.score)
  const seen=new Set<string>()
  for (const look of looks) {
    if(seen.has(look.title))look.title=look.pieces[0].group==="One-pieces"?look.pieces[0].color+" "+look.pieces[0].kind.toLowerCase():look.pieces[0].color+" & "+look.pieces[1].color.toLowerCase()
    if(seen.has(look.title)) look.title=look.pieces[0].kind+" + "+(look.pieces[2]||look.pieces[1]).kind
    seen.add(look.title)
  }
  const partners=allIds.length?[...new Set(sorted.flatMap(c=>c.pieces.map(p=>p.id)).filter(id=>!allIds.includes(id)))]:[]
  return {looks,more:chosen.length>3,total:candidates.size,partners,
    bestRank:prefs.collect?sorted[0]?.rank:undefined,
    options:prefs.collect?sorted.slice(0,180).map(c=>formatLook(c.pieces,c.occasion,c.score)):undefined}
}

// Count distinct compatible partners across strong core looks. Do not
// count the same pairing twice for multiple occasions.
export function versatility(items:Piece[],onlyId?:string){
  const pairs=new Map(items.map(p=>[p.id,new Set<string>()]))
  {
    const pool=items.filter(p=>availableForMatching(p))
    const target=onlyId?pool.find(p=>p.id===onlyId):undefined
    if(onlyId&&!target)return pairs
    const bottoms=pool.filter(p=>p.group==="Bottoms")
    const extras=pool.filter(p=>["Shoes","Accessories","Layers"].includes(p.group))
    const eligible=new Map(pool.map(p=>[p,occasions.filter(o=>typeScore(p,o)>=3)]))
    const consider=(pieces:Piece[],opts:readonly Occasion[])=>{
      if(!opts.some(o=>evaluate(pieces,o)>=77))return
      for(const p of pieces)for(const q of pieces)if(p!==q)pairs.get(p.id)!.add(q.id)
    }
    for(const p of pool.filter(p=>p.group==="Tops"||p.group==="One-pieces")){
      const bases=p.group==="Tops"?bottoms.map(b=>[p,b]):[[p]]
      for(const base of bases){
        if(target&&!base.includes(target)&&!extras.includes(target))continue
        const possible=eligible.get(p)!.filter(o=>base.every(v=>typeScore(v,o)>=3))
        if(!possible.length||base.length===2&&colorCost(base[0].color,base[1].color)>10)continue
        const mustAdd=target&&!base.includes(target)
        if(!mustAdd&&base.length===2)consider(base,possible)
        for(const extra of mustAdd?[target!]:extras)consider([...base,extra],possible.filter(o=>typeScore(extra,o)>=3))
      }
    }
  }
  return pairs
}
