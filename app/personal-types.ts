import type {Piece} from "./catalog"
import type {Quality} from "./photo-review"

// The existing duplicate key contains 8×8 cells of coverage and color.
// Ignore RGB for personal type matching so other colors can match.
export function shape(key?:string){
  if(!key||!/^[1-9a-e][0-9a-f]{256}$/.test(key))return
  const mask=new Uint8Array(64)
  let sum=0
  for(let j=0;j<64;j++)sum+=mask[j]=parseInt(key[1+4*j],16)
  if(sum<.038*960||sum>.958*960)return
  return {mask,aspect:parseInt(key[0],16)}
}

export const ambiguityGap=.014
export const exampleDistance=.062
type Outline=NonNullable<ReturnType<typeof shape>>
export function shapeDistance(target:Outline,ref:Outline){
  const tilt=Math.abs(ref.aspect-target.aspect)
  if(tilt>1)return Infinity
  let same=0,flip=0
  for(let i=0;i<64;i++){
    same+=Math.abs(target.mask[i]-ref.mask[i])
    flip+=Math.abs(target.mask[i]-ref.mask[i^7])
  }
  return Math.min(same,flip)/960+tilt*.027
}

export function usableExample(key?:string){return !!shape(key)}
export function markedExample(p:Piece){
  return !!p.typeExample&&!p.sample&&!!p.photo&&!!p.kind&&usableExample(p.imageKey)
}

export function personalMatches(q:Quality|undefined,owned:Piece[]){
  const scores=new Map<string,number>()
  const target=shape(q?.key)
  if(!target||q?.edge)return []
  for(const p of owned){
    if(!p.typeExample||p.sample||!p.kind||!p.photo)continue
    const ref=shape(p.imageKey)
    if(!ref)continue
    const distance=shapeDistance(target,ref)
    if(distance>(q?.faint ? .022 : exampleDistance))continue
    scores.set(p.kind,Math.min(distance,scores.get(p.kind)??Infinity))
  }
  return Array.from(scores,([kind,score])=>({kind,score})).sort((a,b)=>a.score-b.score)
}
