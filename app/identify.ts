import {extraNames} from "./extra-types"
import {groupOf,groups,kinds,type Piece,type Color} from "./catalog"
import {duplicate,type Quality} from "./photo-review"
import {personalMatches,ambiguityGap} from "./personal-types"
import {outlines} from "./type-outlines"
import {variants} from "./type-angles"

export type TypeHint={review?:boolean;kind:string;alternates:string[];source:"wardrobe"|"example"|"filename"|"outline"|"uncertain"}
const words:[string,string][]=[
  ...extraNames,
  ["kemeja lengan pendek|kemeja pendek","Camp shirt"],["kemeja kerja|kemeja putih formal","Dress shirt"],
  ["kemeja flanel|kemeja luar|flannel|flanel","Overshirt"],["kaos olahraga|kaus olahraga|jersey olahraga","Athletic top"],
  ["blus|blouse wanita","Blouse"],["kamisol","Camisole"],["atasan rajut|kaos rajut","Knit top"],["tunik","Tunic"],
  ["celana kulot|kulot|wide leg pants","Wide-leg trousers"],["celana bahan|celana formal","Dress trousers"],
  ["celana chino|chino","Chinos"],["celana jeans|jean","Jeans"],["celana linen|linen pants","Linen trousers"],
  ["celana pendek olahraga|celana olahraga pendek|sport shorts","Athletic shorts"],["celana jogger|jogger","Joggers"],
  ["celana legging|legging","Leggings"],["rok pensil","Pencil skirt"],["rok satin","Satin skirt"],["rok midi","Midi skirt"],
  ["rok maxi|rok panjang","Maxi skirt"],["gaun malam|evening gown","Evening dress"],["gaun panjang","Maxi dress"],
  ["gaun midi","Midi dress"],["gamis","Abaya"],["jaket angin","Windbreaker"],["mantel","Coat"],["kardigan","Cardigan"],
  ["jaket bomber|bomber jacket","Jacket"],["sepatu kanvas","Canvas shoes"],["sepatu bot","Boots"],
  ["sepatu hak tinggi|high heels","Heels"],["sepatu olahraga","Trainers"],["sepatu balet","Ballet flats"],
  ["loafer","Loafers"],["topi pantai|sun hat","Hat"],["kalung|pendant|necklace|perhiasan","Jewelry"],
  ["tas selempang|sling bag|crossbody bag","Bag"],["tas tangan","Handbag"],["gelang|bracelet","Other accessory"],
  ["denim jacket|jaket jeans|jaket denim","Denim jacket"],["running shoes|sepatu lari","Running shoes"],
  ["suit and tie|setelan jas","Suit & tie"],["dress shoes|sepatu pantofel","Dress shoes"],
  ["dress shirt|kemeja formal","Dress shirt"],["shirt dress","Day dress"],["kemeja batik|batik","Batik shirt"],
  ["t shirt|tshirt|tee|tees|kaos|kaus","T-shirt"],["polo|kaos polo|polo shirt","Polo shirt"],
  ["tanktop|tank top|singlet","Tank top"],["cargo|kargo","Cargo pants"],["jeans|denim","Jeans"],
  ["celana pendek|shorts","Shorts"],["celana panjang|pants|trousers","Other pants"],
  ["kemeja|shirt|shirts|oxford","Oxford shirt"],["blus","Blouse"],["rok mini","Mini skirt"],["rok|skirt","Midi skirt"],
  ["dress|gaun|terusan","Day dress"],["sweatshirt|jumper|sweater","Sweater"],["jaket","Jacket"],
  ["tas|backpack","Bag"],["shoulder bag","Handbag"],["sepatu sneakers|sneaker","Sneakers"],
  ["sandals|sandal","Sandals"],["topi|baseball cap","Cap"],["jam tangan","Watch"],["kacamata","Sunglasses"],
  ["ikat pinggang|sabuk","Belt"],["dasi","Tie"],["jilbab|kerudung","Hijab"],["syal","Scarf"]
]
const names=[...groups.flatMap(g=>Object.keys(kinds[g]).map(k=>[k.toLowerCase().replace(/[^a-z]+/g," "),k] as const)),
  ...words.flatMap(([names,k])=>names.split("|").map(n=>[n,k] as const))].sort((a,b)=>b[0].length-a[0].length)
// Only look at the last path segment. Query strings may contain unrelated
// product names and signed parameters. Never store or transmit the filename.
export function namedType(path:string){
  let file=path.split(/[?#]/)[0].split("/").at(-1)??""
  try{file=decodeURIComponent(file)}catch{/* literal basename */}
  const text=" "+file.toLowerCase().replace(/[^a-z]+/g," ").trim()+" "
  return names.find(([n])=>text.includes(" "+n+" "))?.[1]
}
const unpack=(s:string)=>Array.from(s,n=>parseInt(n,16)/15)
const examples=[...outlines,...variants].map(([kind,ratio,mask],i)=>({
  kind,ratio,grid:unpack(mask),penalty:i<outlines.length?0:.004
}))

// Compare normalized silhouettes in both orientations. The 8×8 coverage
// samples come from the duplicate check. RGB values are deliberately skipped.
function outlineTypes(quality:Quality|undefined,color:Color){
  const key=quality?.key,aspect=quality?.aspect
  if(!key||key.length!==257||!aspect||!Number.isFinite(aspect))return []
  const grid=unpack(key.slice(1).replace(/(.).{3}/g,"$1"))
  const coverage=grid.reduce((s,p)=>s+p,0)/64
  if(coverage>.958||coverage<.038)return []
  // Fine chains and pendants have little area even with a good cutout.
  // Only allow a close jewelry reference through the faint-photo guard.
  const fine=quality?.faint||coverage<.12
  const open=quality?.openGrid?unpack(quality.openGrid):undefined
  const scores=new Map<string,number>()
  const vote=(kind:string,score:number)=>scores.set(kind,Math.min(score,scores.get(kind)??Infinity))
  for(const ref of examples){
    const thin=ref.kind==="Eyeglasses"||ref.kind==="Jewelry"||ref.kind==="Other accessory"
    const handles=!!open&&(thin||ref.kind==="Handbag"||ref.kind==="Bag")
    if(fine&&!thin&&!handles)continue
    const aspectError=.24*Math.abs(Math.log(aspect/ref.ratio))
    if(aspectError>.24)continue
    let normal=0,flip=0,openNormal=0,openFlip=0
    for(let i=0;i<64;i++){
      normal+=Math.abs(grid[i]-ref.grid[i])
      flip+=Math.abs(grid[i]-ref.grid[i^7])
      if(handles&&open){
        openNormal+=Math.abs(open[i]-ref.grid[i])
        openFlip+=Math.abs(open[i]-ref.grid[i^7])
      }
    }
    const distance=Math.min(normal,flip)/64+aspectError+ref.penalty
    if((!fine||thin)&&(!fine||distance<.051))vote(ref.kind,distance)
    if(handles){
      const alternative=Math.min(openNormal,openFlip)/64+aspectError+ref.penalty+.004
      if(alternative<.083)vote(ref.kind,alternative)
    }
  }
  const ranked=()=>Array.from(scores,([kind,score])=>({kind,score})).sort((a,b)=>a.score-b.score)
  if(fine)return ranked()
  const width=(row:number)=>grid.slice(row*8,row*8+8).reduce((s,p)=>s+p,0)
  const split=[5,6,7].every(y=>grid[8*y+3]+grid[8*y+4]<grid[8*y+1]+grid[8*y+6]-.36)
  const bottomSplit=grid[59]+grid[60]<1.24&&grid[57]+grid[62]>1.15
  const sleeves=Math.max(width(2),width(3))>width(6)+1.1
  const flare=width(7)>width(3)+1.8&&width(5)>width(3)
  const center=(y:number)=>grid.slice(y*8,y*8+8).reduce((s,p,i)=>s+p*i,0)/Math.max(.1,width(y))
  const tilted=Math.abs(center(1)-center(6))>1.1
  // A diagonal object is often a cap, glove or sock. Tilt alone can
  // propose a shoe, but cannot justify committing to one.
  if(tilted&&aspect>1.04&&aspect<2&&width(7)<5)vote("Sneakers",.179)
  const strongest=ranked()[0]
  if(!strongest||strongest.score>.052){
    const pair=quality?.pair
    const midpoint=(row:number)=>grid[row*8+3]+grid[row*8+4]
    const top=width(1),middle=width(4),heel=width(6)
    const toe=Math.abs(center(1)-center(6))
    // Prefer a tall shaft and a bend at the toe to a single ratio.
    const sock=aspect<1.06&&toe>1.3&&heel>top+.65&&middle<5.9
    const pairedSocks=pair&&pair.fingers<4&&aspect<.96&&top<6&&heel>top-.6&&width(7)<heel
    if(sock||pairedSocks){
      vote(aspect<.68?"Knee-high socks":"Crew socks",.067)
      vote(aspect<.68?"Crew socks":"Knee-high socks",.095)
    }else if(pair&&aspect>.72&&aspect<1.7&&midpoint(6)<1.18&&middle>top-.75&&heel>=2.85){
      // A broad cuff, a narrower wrist and two matching palms.
      // Without distinct fingers keep both mitten and glove choices.
      const fingerless=aspect>1.26&&pair.fingers>=4
      const fingered=pair.fingers>3||width(2)-top>.78
      const palm=fingerless?"Fingerless gloves":fingered?"Gloves":"Mittens"
      vote(palm,fingered?.067:.104)
      vote(fingered?"Mittens":"Gloves",fingered?.095:.111)
      vote("Fingerless gloves",.124)
    }
    if(open&&open.length===64){
      let bridge=0,lenses=0
      for(let y=3;y<=6;y++){
        bridge+=open[8*y+3]+open[8*y+4]
        lenses+=open[8*y+1]+open[8*y+6]
      }
      if(aspect>1.9&&aspect<3.9&&bridge>lenses+1&&lenses<2.5&&coverage>.28)vote("Eyeglasses",.061)
      else if(aspect>1.08&&aspect<2.5&&toe>1.3&&coverage>.43&&middle>4.4){
        vote("Headband",.087)
        vote("Visor",.133)
      }
    }
    // Broad crown heuristics cannot displace a close reference.
    const specific=strongest&&strongest.score<.121
    if(!pair&&!specific&&aspect>1.13&&aspect<2.22&&top>1&&midpoint(5)>1.15){
      // A rounded crown has a fuller middle and a narrower lower
      // edge. A low flat cap tends to have an asymmetric peak.
      if(aspect>1.48&&width(3)>6&&middle>6.6&&width(7)<middle-2&&toe<1.65)vote("Beret",.119)
      if(aspect>1.52&&heel>6.4&&top<3.5&&width(4)>4&&width(7)>4.4)vote("Flat cap",.084)
      if(toe>1.18&&middle>4.5&&top>3.5&&top<6&&width(7)>2.7&&width(7)<heel-.9){
        vote("Snapback",.12)
        vote("Trucker cap",.135)
      }
      if(toe>1.72&&heel<4.7&&middle<5.1&&width(7)<3.8)vote("Ankle socks",.13)
      if(toe>1.2&&top>2.8&&middle>4&&heel>6.1&&width(7)>3.2)vote("Boots",.112)
    }
    const arch=grid[58]+grid[59]+grid[60]+grid[61]
    if(quality?.fragments&&aspect>1.08&&aspect<2.35&&toe>1.2){
      // Overlapping pairs with one elevated toe are common. The small
      // disconnected heel can support an alternative, not a confident fit.
      if(!pair&&width(7)<5&&heel>3.2)vote("Sneakers",.082)
      if(arch<2.6)vote("Heels",.153)
      if(pair&&aspect>1.35&&coverage<.58)vote("Ankle socks",.128)
    }
    if(strongest?.kind==="Sunglasses")vote("Eyeglasses",.122)
    if(strongest?.kind==="Trucker cap"||strongest?.kind==="Cap")vote("Snapback",.128)
  }
  const tee=sleeves&&!tilted&&aspect>.65&&aspect<1.42&&!split&&width(6)>3
  if(tee)vote("T-shirt",.086)
  if((split||bottomSplit)&&aspect<.82&&width(1)>4){
    vote("Other pants",.084)
    if(color==="Blue"||color==="Light blue")vote("Jeans",.053)
  }
  if(!quality?.pair&&aspect>=.82&&aspect<1.65&&bottomSplit&&width(1)>4&&!sleeves)vote("Shorts",.08)
  if(flare&&aspect<.74&&!split&&width(1)<5.4)vote("Day dress",.094)
  if(aspect>1.60&&aspect<3.55&&width(6)>5&&width(2)<5.6&&width(1)<5.4){
    // A level sole often spans the bottom of the outline, but a brim
    // can look similar from the side. Retain the alternatives on a tie.
    vote("Sneakers",width(7)>4.5?.115:.153)
    if(width(7)<4&&width(4)>5)vote("Visor",.176)
  }
  if(aspect<.29&&width(6)>width(2)+1.5)vote("Tie",.112)
  const order=ranked()
  // Avoid claiming a specific fabric, occasion or brand from shape alone.
  if(order[0]&&order[0].score>.054){
    const k=order[0].kind
    if(["Chinos","Jeans","Dress trousers","Cargo pants","Wide-leg trousers"].includes(k)){
      vote(color==="Blue"||color==="Light blue"?"Jeans":"Other pants",order[0].score-.002)
    }else if(["Polo shirt","Camp shirt","Athletic top","Knit top"].includes(k)&&tee)vote("T-shirt",order[0].score-.002)
    else if(["Loafers","Trainers","Running shoes","Dress shoes"].includes(k))vote("Sneakers",order[0].score-.002)
    else if(k==="Athletic shorts")vote("Shorts",order[0].score-.002)
  }
  return ranked()
}

// Explicit user hint only. Never auto-assign the result of this narrower
// search and never pass the expected label into the photo test.
export function accessoryOptions(quality:Quality|undefined){
  return outlineTypes(quality,"Gray").filter(m=>groupOf(m.kind)==="Accessories"&&m.score<.32)
    .slice(0,3).map(m=>m.kind)
}
export function identify(photo:{quality?:Quality;color:Color},path:string,owned:Piece[]=[]):TypeHint{
  const previous=duplicate(photo.quality?.key,owned)?.kind
  const name=namedType(path)
  const matches=outlineTypes(photo.quality,photo.color)
  const best=matches[0]
  const other=matches.find(m=>groupOf(m.kind)!==groupOf(best.kind))
  // When two specific cuts are nearly indistinguishable, offer both.
  // Broader fallbacks above deliberately share scores with their subtypes.
  const tie=best&&matches[1]&&best.score>=.020&&best.score<.052&&matches[1].score-best.score<.003
  const clear=best&&!tie&&best.score<.146&&(!other||other.score-best.score>.018||best.score<.045)
  const preferred=personalMatches(photo.quality,owned)
  const personal=preferred[0]
  const ambiguous=!!(personal&&preferred[1]&&preferred[1].score-personal.score<ambiguityGap)
  const crosses=!!(personal&&clear&&best.score<.09&&groupOf(personal.kind)!==groupOf(best.kind))
  const clash=!!(name&&clear&&best.score<.09&&groupOf(best.kind)!==groupOf(name))
  const source=previous?"wardrobe":clash?"uncertain":name?"filename":ambiguous||crosses?"uncertain":
    personal?"example":clear?"outline":"uncertain"
  const kind=previous||(source==="filename"?name!:source==="example"?personal.kind:source==="outline"?best.kind:"")
  const choices=[name,personal?.kind,ambiguous?preferred[1]?.kind:undefined,...matches.filter(m=>m.score<.235).map(m=>m.kind)]
  const alternates=[...new Set(choices.filter((v):v is string=>!!v&&v!==kind))].slice(0,kind?2:3)
  // Broad outline rules can confuse unrelated items. Keep candidates
  // visible but flag these auto-picks for confirmation during a batch.
  const review=source==="outline"&&best.score>.054
  return {kind,alternates,source,...(review?{review:true}:{})}
}



// Reuse the photo, without using any expected label. Restrict candidates
// only when someone explicitly selects a category in the picture picker.
// This list never mutates the current type or recognition history.
export function pictureMatches(photo:{quality?:Quality;color:Color},hint:TypeHint|undefined,allowed:string[],narrow:boolean){
  const visible=new Set(allowed)
  const suggestions=hint?[hint.kind,...hint.alternates]:[]
  const extra=narrow?outlineTypes(photo.quality,photo.color).filter(m=>m.score<.32).map(m=>m.kind):[]
  return [...new Set([...suggestions,...extra])].filter(kind=>kind&&visible.has(kind)).slice(0,3)
}
