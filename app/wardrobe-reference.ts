import {sectionOf,type Piece} from "./catalog"
import {brandKey} from "./sizing"
import type {Axis} from "./garment-study"

// The caller supplies the current collection only. References are real
// measurements, never chart values, photos, inferred widths or size labels.
export function wardrobeReferences(chosen:Piece,key:Axis,visible:Piece[],favorites:string[]){
  const stars=new Set(favorites),brand=brandKey(chosen.brand)
  return visible.flatMap(item=>{
    const cm=item.garment?.[key]
    if(item.id===chosen.id||item.sample||item.kind!==chosen.kind||
      sectionOf(item)!==sectionOf(chosen)||cm===undefined||!Number.isFinite(cm)||cm<=0||cm>400)return []
    const favorite=stars.has(item.id)
    const score=(item.fitNote==="Just right"?8:0)+(favorite?4:0)+(brand&&brandKey(item.brand)===brand?2:0)
    const notes=[item.name,item.brand?.trim(),item.size,item.fitNote,favorite?"Favorite":""].filter(Boolean)
    return [{id:item.id,name:item.name,cm,score,label:notes.join(" · ")+" · "+cm+" cm"}]
  }).sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name)||a.cm-b.cm||a.id.localeCompare(b.id))
}
export function referenceInputs(cm:number,other:string,flat:boolean){
  return [String(flat?cm/2:cm),other]
}
