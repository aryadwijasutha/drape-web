import type {Measurements} from "./measure"
import type {Garment} from "./sizing"
import type {Ring} from "./turn"

export type ShoeTrial=Pick<Garment,"insoleCm"|"widthCm">
export const shoeReference={insoleCm:26,widthCm:10}
export const shoeBounds={insoleCm:[12,42],widthCm:[4,19]} as const
const round=(n:number)=>Math.round(n*100)/100
const signed=(n:number)=>(n>0?"+":"")+round(n)+" cm"
const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n))

// Ratios are relative to the current foot or a stated drawing reference.
// A missing axis keeps the original category pattern. The raw difference
// remains available even outside the mesh's safe deformation interval.
export function shoeFit(garment?:ShoeTrial,body?:Measurements){
  const length=body?.footLengthCm??shoeReference.insoleCm
  const width=body?.footWidthCm??shoeReference.widthCm
  const L=garment?.insoleCm??length,W=garment?.widthCm??width
  const long=clamp(L/length,.92,1.16),wide=clamp(W/width,.9,1.16)
  const capped=long!==L/length||wide!==W/width
  const source=[
    garment?.insoleCm&&("length "+signed(L-length)+(body?.footLengthCm?" vs your foot":" vs "+length+" cm reference")),
    garment?.widthCm&&("width "+signed(W-width)+(body?.footWidthCm?" vs your foot":" vs "+width+" cm reference"))
  ].filter(Boolean).join(" · ")
  const note=source?"Insole "+source+". "+(capped?"The drawing is limited at this difference. ":"")+"Approximate 3D shape only.":"Shoe labels are for reference. Add the insole length or inside width in cm for a 3D preview."
  return {long,wide,capped,note,length,width}
}
export type Grade=Pick<ReturnType<typeof shoeFit>,"long"|"wide">
export function shoeLabel(g?:ShoeTrial){
  if(g?.insoleCm&&g.widthCm)return g.insoleCm+" × "+g.widthCm+" cm"
  if(g?.insoleCm)return g.insoleCm+" cm long"
  if(g?.widthCm)return g.widthCm+" cm wide"
  return "Original"
}

// Preserve ground height, the heel pivot, the boot shaft and the ankle.
// Ease the width adjustment in below the collar, grading both sides equally.
export function gradeRing(row:Ring,side:number,grade:Grade):Ring{
  const [y,x,z,w,d]=row
  const t=clamp((y-586)/26,0,1),a=t*t*(3-2*t)
  const wide=1+a*(grade.wide-1)
  const extra=a*(grade.long-1)
  const near=z-d+extra*Math.max(0,z-d),far=z+d+extra*Math.max(0,z+d)
  const axis=side*(29+Math.max(z,0)*.142)
  return [y,axis+(x-axis)*wide,(near+far)/2,w*wide,(far-near)/2]
}
