import {clamp,dimensions,limbShape,type Profile} from "./closet"

export const handles=[
  ["shoulders","Shoulders",-10,16,-1,138],
  ["arms","Upper arms",-4,6,1,171],
  ["torso","Chest",-6,8,-1,196],
  ["waist","Waist",-10,22,1,248],
  ["hips","Hips",-10,16,-1,311],
  ["thighs","Thighs",-6,8,1,390]
] as const
export type Handle=typeof handles[number]
export type Region=Handle[0]
export function adjust(profile:Profile,handle:Handle,value:number){
  const [key,,min,max]=handle
  const next=clamp(Math.round(value),min,max)
  const current=key==="arms"||key==="thighs"?limbShape(profile)[key]:profile[key]??0
  return current===next?profile:{...profile,[key]:next}
}
export function fromDrag(value:number,dx:number,handle:Handle){
  const gain=handle[3]-handle[2]<16?4:2.7
  return value+Math.round(dx*handle[4]/gain)
}
export function locations(profile:Profile,woman:boolean,width:number,height:number,three:boolean){
  const shape=dimensions(profile,woman)
  const {scale,shoulder,chest,waist,hip,arm,thigh}=shape
  const radii={shoulders:shoulder-3,arms:shoulder+19+.65*arm,torso:chest-1,waist,hips:hip,thighs:48+thigh*.5}
  const f=Math.min(height/660,width/(three?360:420))
  const full=three?Math.max(1,scale):1
  const packed=height<385
  const result=handles.map((handle,i)=>{
    const [key,,,,side,y]=handle
    const at=height/2+f*(300-(630-y)*scale/full)
    const x=width*.5+side*radii[key]*f/full
    const half=Math.min(width*.5-27,Math.max(76,f*(shape.wrist+42)))
    const center=width*.5+side*half
    const top=packed?height*.44+(Math.floor(i/2)-1)*Math.min(48,height*.225)+(side>0?height*.068:-height*.025):at
    return {handle,at,top,x,center}
  })
  return result
}
