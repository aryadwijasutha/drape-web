import {cleanStyle,resolve,transformKey} from "./closet"
import type {Piece} from "./catalog"
import type {Entry} from "./personal"

export type Removal = {entry:Entry; remove:string[]}
export function itemTitle(ids:string[],items:Piece[]){
  return resolve(ids,items).map(p=>p.name).join(" + ").slice(0,60).trim()
}

// Calendar entries are snapshots. Never change the source look, trip or clothing.
export function afterRemoval({entry,remove}:Removal,items:Piece[]):Entry|undefined{
  const ids=entry.ids.filter(id=>!remove.includes(id))
  if(!ids.length)return
  const styling=cleanStyle(entry.styling,resolve(ids,items,entry.styling))
  const layout={...entry.layout}
  for(const id of remove)for(const mode of ["Illustrated","Item photos"] as const){
    for(const photo of [true,false])delete layout[transformKey(id,mode,photo)]
  }
  const title=entry.title===itemTitle(entry.ids,items)?itemTitle(ids,items):entry.title
  return {...entry,suggested:undefined,ids,styling,layout,title}
}
export function countRemoved(changes:Removal[]){
  let outfits=0,pieces=0,worn=0
  for(const {entry,remove} of changes){
    if(entry.worn)worn++
    if(entry.ids.length===remove.length)outfits++
    else pieces+=remove.length
  }
  return {outfits,pieces,worn}
}
export function describeRemoval(changes:Removal[]){
  const {outfits,pieces}=countRemoved(changes)
  return [outfits?outfits+(outfits===1?" outfit":" outfits"):"",pieces?pieces+(pieces===1?" piece":" pieces"):""].filter(Boolean).join(" and ")
}
export function togglePieces(changes:Removal[],targets:Entry[],id?:string):Removal[]{
  const next=new Map(changes.map(c=>[c.entry.id,c]))
  const complete=targets.every(e=>{
    const selection=next.get(e.id)?.remove
    return id?selection?.includes(id):selection?.length===e.ids.length
  })
  for(const entry of targets){
    const current=next.get(entry.id)?.remove??[]
    const remove=id?(complete?current.filter(v=>v!==id):[...new Set([...current,id])]):complete?[]:entry.ids
    if(remove.length)next.set(entry.id,{entry,remove})
    else next.delete(entry.id)
  }
  return [...next.values()]
}
