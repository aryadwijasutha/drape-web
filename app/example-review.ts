import type {Piece} from "./catalog"
import {shape,shapeDistance,ambiguityGap} from "./personal-types"

type Entry={item:Piece;outline:NonNullable<ReturnType<typeof shape>>}
function eligible(p:Piece):Entry[]{
  if(p.sample||!p.photo||!p.kind)return []
  const outline=shape(p.imageKey)
  return outline?[{item:p,outline}]:[]
}

export function trainingOverview(items:Piece[]){
  const table=new Map<string,{kind:string;ready:number;chosen:number;total:number}>()
  for(const p of items){
    if(p.sample||!p.kind)continue
    const row=table.get(p.kind)??{kind:p.kind,ready:0,chosen:0,total:0}
    row.total++
    if(eligible(p).length){row.ready++;if(p.typeExample)row.chosen++}
    table.set(p.kind,row)
  }
  // Prefer uncovered types where the user has several choices.
  const rows=[...table.values()].sort((a,b)=>Number(!!a.chosen)-Number(!!b.chosen)||b.ready-a.ready||a.kind.localeCompare(b.kind))
  const missing=rows.filter(r=>r.ready>0&&!r.chosen)
  return {rows,missing}
}

type Pair={item:Piece;other:Piece;distance:number}
export function reviewType(items:Piece[],kind:string){
  const entries=items.flatMap(eligible)
  const selected=entries.filter(r=>r.item.typeExample)
  const own=entries.filter(r=>r.item.kind===kind)
  const conflicts:Pair[]=[]
  const options:{item:Piece;distance:number}[]=[]
  let similar=0,unclear=0
  // Bound pairwise work in very large wardrobes. Prefer checking the
  // examples already in use, then suggest a new shape from the rest.
  const candidates=[...own.filter(r=>r.item.typeExample),...own.filter(r=>!r.item.typeExample)]
  const limit=Math.max(1,Math.floor(80000/Math.max(1,selected.length)))
  for(const a of candidates.slice(0,limit)){
    let same=Infinity,other:Pair|undefined
    for(const b of selected){
      if(a.item.id===b.item.id)continue
      const distance=shapeDistance(a.outline,b.outline)
      if(b.item.kind===kind)same=Math.min(same,distance)
      else if(distance<ambiguityGap&&(!other||distance<other.distance))
        other={item:a.item,other:b.item,distance}
    }
    if(other){
      if(a.item.typeExample)conflicts.push(other)
      else unclear++
    }else if(!a.item.typeExample){
      // A nearly identical outline is unlikely to add useful shape detail.
      if(same<ambiguityGap)similar++
      else options.push({item:a.item,distance:same})
    }
  }
  conflicts.sort((a,b)=>a.distance-b.distance)
  options.sort((a,b)=>b.distance-a.distance)
  const chosen=own.filter(r=>r.item.typeExample).length
  return {chosen,ready:own.length,suggested:options.map(r=>r.item),conflicts,similar,unclear,limited:own.length>limit}
}
