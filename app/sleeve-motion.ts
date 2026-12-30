import {sectionAt} from "./sleeve-fit"
import type {Surface} from "./turn"

export type FlexPoint={i:number;x:number;z:number;dx:number;dz:number;right:boolean}
const unit=(v:number)=>Math.max(0,Math.min(1,v))

// Two opposing creases run diagonally into the elbow. Calculate offsets
// once on the rest mesh, not on every frame. Stop before the cuff trim,
// and leave rolled sleeves, watches, gloves and bare forearms alone.
export function bendField(s:Surface,pos:number[],start:number,out:FlexPoint[]){
  if(s.joint!=="arm"||!s.response||s.sewn?.rolled)return
  const end=s.rings.at(-1)![0]
  if(end<231)return
  const right=s.rings[0][1]>0
  const {weight,bunch,give,slack}=s.response
  const strength=(.80+.78*bunch+.48*slack)*(.63+.46*weight)*(1-.29*give)
  for(let i=start;i<pos.length/3;i++){
    const y=630-pos[i*3+1]
    if(y<198||y>278||y>=end-13)continue
    const row=sectionAt(s.rings,y)
    if(!row)continue
    const x=pos[i*3],z=pos[i*3+2],ux=(x-row[1])/row[3],uz=(z-row[2])/row[4]
    const span=Math.hypot(ux,uz)
    if(span<.35)continue
    const nx=ux/span,nz=uz/span
    const offset=y-236+nx*(right?6:-6)-nz*3
    const fade=Math.exp(-((offset/23)**2))*unit((end-13-y)/12)
    const fold=Math.cos(offset*.32)+.32*Math.cos(offset*.54+.8)
    // Bunch inside a bend. Stretch the outside gently, always above
    // the arm. No position on the sleeve moves inward by over 0.7 units.
    const radial=Math.max(-.7,Math.min(2.45,strength*fade*((.72+.48*nz)*fold+.28)))
    if(Math.abs(radial)>.005)out.push({i,x,z,dx:nx*radial,dz:nz*radial,right})
  }
}

type Positions={setX:(i:number,x:number)=>unknown;setZ:(i:number,z:number)=>unknown;needsUpdate:boolean}
export function flexSleeve(field:FlexPoint[],pos:Positions){
  let prevL=NaN,prevR=NaN
  return (left:number,right:number)=>{
    // A mesh may be reused by another rig in a different pose.
    if(prevL===left&&prevR===right)return
    for(const v of field){
      const force=v.right?right:left
      pos.setX(v.i,v.x+v.dx*force)
      pos.setZ(v.i,v.z+v.dz*force)
    }
    prevL=left;prevR=right
    pos.needsUpdate=true
  }
}
