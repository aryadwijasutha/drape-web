import {panelEase,type FabricFamily} from "./cloth-response"
import {bustDifference} from "./measure"
import type {Profile} from "./closet"

// Model units are local to the avatar. These values estimate a clothed
// silhouette. Circumferences cannot specify the full shape or bra size.
export type BustShape={depth:number;level:number;span:number}
export type BustPanel=BustShape&{ease:number}
const bounded=(n:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,n))
export function bustShape(p:Profile,chest:number):BustShape{
  const difference=bustDifference(p.measurements)
  const base=difference===undefined?11.5+(chest-50)*.10:2.4+difference*.68
  return {depth:bounded(base+(p.bustDepth??0)*1.6,0,28),level:186-(p.bustLift??0)*1.65,span:bounded(chest*.45,16,29)}
}
export function bustPanel(shape:BustShape,ease=0,outer=false,kind?:string,override?:FabricFamily):BustPanel{
  const free=bounded((ease-1)/14,0,.91)
  return {...shape,ease:outer?1:kind?panelEase(kind,free,override):free}
}

const smooth=(n:number)=>{const x=bounded(n,0,1);return x*x*(3-2*x)}
// Rise gradually from the collarbone. Firmer cloth bridges the front
// and settles toward the waist instead of fully tracing the lower curve.
export function bustRise(panel:BustPanel,y:number){
  if(y<=133||y>=252||!panel.depth)return 0
  const dy=y-panel.level
  const scale=dy<0?31+panel.depth*.15+panel.ease*4:19+panel.depth*.25+panel.ease*16
  const t=(dy/scale)**2
  // A broader crown blends into the upper front and rounds off in profile.
  const rounded=t*(.74+.26*t)
  return panel.depth*Math.exp(-rounded)*smooth((y-133)/26)*smooth((252-y)/24)
}

// Keep the back and side seams fixed. The same shape is sampled by the
// skin, athletic base, tops, dresses, jackets, straps and front inserts.
export function frontOffset(panel:BustPanel,rise:number,x:number,cos:number){
  if(cos<=0||!rise)return 0
  const u=Math.abs(x)/panel.span
  const bridge=Math.exp(-u*u*2.9)
  const round=Math.exp(-(((u-1)/.76)**2))+Math.exp(-(((u+1)/.76)**2))
  const support=.96+.25*round-(.37-.31*panel.ease)*bridge
  return rise*support*cos**1.15
}
