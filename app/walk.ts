export const poses=["Relaxed","Step","Walk","Poised","Inspect","Straight"] as const
export type Pose=typeof poses[number]
// In-place walk, two steps per cycle. Coordinates are relative to the
// floor in rig units. Feet use independent world-space bones.
export const walkPeriod=1.34
export function gait(seconds:number){
  const t=seconds*2*Math.PI/walkPeriod
  const travel=Math.cos(t),cross=Math.sin(t)
  return {
    travel,cross,weight:cross*4.8,
    // The pelvis is lowest at double support and rises over the stance foot.
    height:312-.42-3.33*travel*travel,
    sway:.107*Math.sin(t-.35)
  }
}

export function walkingLeg(frame:ReturnType<typeof gait>,side:number,shortStep:boolean){
  const pace=shortStep?.76:1
  const swing=Math.max(0,-frame.cross*side)
  const rise=swing*swing*(shortStep?9:14)
  const foot=frame.travel*side*38*pace
  // Intersect the thigh and shin lengths. Solve in the sagittal plane
  // and choose the forward knee solution. The ankle stays on the ground
  // for the stance half of the cycle.
  const height=frame.height-25-rise
  const distance=Math.hypot(foot,height)
  const along=(134*134-153*153+distance*distance)/(2*distance)
  const bend=Math.sqrt(Math.max(0,134*134-along*along))
  const kneeY=frame.height-(along*height-bend*foot)/distance
  const kneeZ=(along*foot+bend*height)/distance
  return {foot,rise,kneeY,kneeZ,pitch:-frame.travel*side*swing*swing*.14}
}
