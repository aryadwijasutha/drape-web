import type {Piece} from "./catalog"
import {clothingSize,measuresFor,type Dimension,type Garment} from "./sizing"
import type {FabricFamily} from "./cloth-response"

export type TrialEdit={field:Dimension;from:number|null;to:number}|{field:"fabricFamily";from:FabricFamily|null;to:FabricFamily}
export type TrialSave={op:"saveTrial";id:string;kind:string;photo:string;changes:TrialEdit[]}

// Only explicitly reviewed measurements or fabric can be kept. A
// comparison of size labels or cuts never changes real measurements.
export function trialSave(piece:Piece,dimensions?:Garment,fabric?:FabricFamily):TrialSave|undefined{
  if(piece.sample||!piece.photo)return
  const changes:TrialEdit[]=[]
  if(fabric){
    if(!clothingSize(piece)||fabric===piece.fabricFamily)return
    changes.push({field:"fabricFamily",from:piece.fabricFamily??null,to:fabric})
  }else if(dimensions){
    for(const field of measuresFor(piece.group,piece.kind)){
      const from=piece.garment?.[field]??null,to=dimensions[field]
      if(to===undefined||from===to)continue
      if(!Number.isFinite(to)||to<=0||to>400||Math.round(to*100)/100!==to)return
      changes.push({field,from,to})
    }
  }
  if(!changes.length||changes.length>2)return
  return {op:"saveTrial",id:piece.id,kind:piece.kind,photo:piece.photo,changes}
}
