import type {Shape} from "./closet"

// The same measurement can be absent on a hand-shaped avatar, a height &
// weight avatar or the demo. Invert the existing avatar sliders for a
// drawing scale in that case. Never write estimates into a user's profile
// or feed them into shopping advice or a size recommendation.
export function drawingScale(s:Shape){
  const m=s.body,f=s.woman,base=f?165:175
  const heightCm=m?.heightCm??Math.round(base*s.scale)
  const fromShape=(offset:number,center:number,ratio:number)=>
    Math.max(1,Math.round((center+offset/ratio)*heightCm/base))
  return {
    heightCm,
    chestCm:m?.chestCm??fromShape(s.chest-(f?50:60),f?90:98,.61),
    shouldersCm:m?.shouldersCm??fromShape(s.shoulder-(f?56:66),f?38:44,1.52),
    waistCm:m?.waistCm??fromShape(s.waist-(f?39:49),f?73:84,.72),
    hipsCm:m?.hipsCm??fromShape(s.hip-(f?57:52),f?97:96,.60)
  }
}
