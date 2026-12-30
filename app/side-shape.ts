import type {Profile} from "./closet"
import type {Surface} from "./turn"

const bound=(v:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,v))
const rise=(v:number,lo:number,hi:number)=>{
  const t=bound((v-lo)/(hi-lo),0,1)
  return t*t*(3-2*t)
}

// Width and circumference do not determine a side view. These are
// independent drawing offsets in the bind pose, never changes in cm.
export function profileShape(p:Profile,shoulder:number){
  return {
    shoulder,
    drop:2.8+bound(p.shoulderSlope??0,-8,8)*.88,
    front:bound(.31*p.waist-.08*p.shoulders,0,5.5)+bound(p.stomach??0,-8,8)*1.35,
    rear:bound(.22*p.hips-.07*p.waist,-1,3.2)+bound(p.seat??0,-8,8)*1.26
  }
}
type Contour=ReturnType<typeof profileShape>

// Warp through the full stack after sewing and before calculating normals
// and recording rest positions. The same offset reaches a shirt, its
// buttons, a jacket, a trouser waistband and a belt. Extreme negative
// offsets still leave a monotone depth field, preserving layer order.
export function shapePanel(q:Contour,joint:Surface["joint"],pos:number[],from:number){
  if(joint==="head"||joint==="carry")return
  for(let k=from*3;k<pos.length;k+=3){
    const y=630-pos[k+1]
    if(y<102||y>395)continue
    if(y<204){
      const shoulder=rise(Math.abs(pos[k]),19,q.shoulder+4)
      pos[k+1]-=q.drop*shoulder*rise(y,102,133)*(1-rise(y,145,204))
    }
    if(joint==="arm"||y<188)continue
    const z=pos[k+2]
    if(z>0&&y<334&&q.front){
      pos[k+2]+=q.front*rise(z,0,33)*rise(y,188,257)*(1-rise(y,257,334))
    }else if(z<0&&y>249&&q.rear){
      pos[k+2]-=q.rear*rise(-z,0,33)*rise(y,249,315)*(1-rise(y,315,395))
    }
  }
}
