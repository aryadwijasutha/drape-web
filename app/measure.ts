import type { Section } from "./catalog"
export const limits={
  heightCm:[100,240],weightKg:[20,350],
  shouldersCm:[20,85],chestCm:[40,230],underbustCm:[35,220],waistCm:[35,240],hipsCm:[40,240],
  footLengthCm:[12,42],footWidthCm:[4,19]
} as const
export type Metric=keyof typeof limits
export type Measurements={heightCm:number;weightKg:number}&Partial<Record<Exclude<Metric,"heightCm"|"weightKg">,number>>
const bound=(x:number,min:number,max:number)=>Math.min(max, Math.max(min,x))
const round=(x:number)=>Math.round(x*10)/10
// A visual interpolation between the app's body presets. Circumferences
// replace their corresponding estimate when supplied. No size inference.
export function estimate(m:Measurements,section:Section) {
  const f=section==="Women",h=m.heightCm
  const baseHeight=f?165:175,baseWeight=f?60:73
  const mass=Math.sqrt(m.weightKg/baseWeight)*baseHeight/h-1
  const girth=bound(mass,-.31,.61)
  const delta=(value:number|undefined,ref:number,guess:number,ratio:number)=>
    value===undefined?guess*girth:(value*baseHeight/h-ref)*ratio
  const size=(n:number,high=16)=>Math.round(bound(n,-10,high))
  return {
    shoulders:size(delta(m.shouldersCm,f?38:44,42,1.52)),
    waist:size(delta(m.waistCm,f?73:84,88,.72),22),
    hips:size(delta(m.hipsCm,f?97:96,53,.60)),
    height:round(bound((h-180)*.39,-14,3)),
    measurements:m,
  }
}
// Scale both circumferences to the same drawing height. The difference
// controls front projection only when both measurements were supplied.
export function bustDifference(m:Measurements|undefined){
  if(m?.chestCm===undefined||m.underbustCm===undefined)return
  return bound((m.chestCm-m.underbustCm)*165/m.heightCm,0,35)
}
export function chestWidth(m:Measurements|undefined,woman:boolean,shoulder:number){
  if(!m?.chestCm)return shoulder-6
  const center=woman?50:60
  // Split the extra circumference between frame width and the front curve.
  // A 14-unit difference preserves the proportions of the original drawing.
  // The full value remains the unmodified garment-sizing reference.
  const difference=woman?bustDifference(m):undefined
  const projection=difference===undefined?0:(difference-14)*.54
  const chest=center+(m.chestCm*(woman?165:175)/m.heightCm-(woman?90:98)-projection)*.61
  return Math.round(bound(chest,shoulder-14,shoulder+10))
}
