// The camera scale and canvas size stay fixed across views of a single
// garment. Count only pixels gained or lost from that item's coverage.
export const angles=["Front","Side","Back"] as const
export type Angle=typeof angles[number]
export type Direction=Angle|"Auto"
export type Changes={area:number}
export async function bestDrawing<T extends Changes>(
  view:Direction, cache:Map<Angle,T>, draw:(angle:Angle)=>T,
  canceled:()=>boolean, pause:()=>Promise<void>
){
  let best:{angle:Angle;drawing:T}|undefined
  for(const angle of view==="Auto"?angles:[view]){
    if(canceled())return
    let drawing=cache.get(angle)
    if(!drawing){
      // Let another tap or a change to the measurements cancel this request.
      if(best)await pause()
      if(canceled())return
      drawing=draw(angle)
      cache.set(angle,drawing)
    }
    // Stable ties favor a front view.
    if(!best||drawing.area>best.drawing.area)best={angle,drawing}
  }
  return best
}
