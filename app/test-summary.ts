import {startupText,type Startup} from "./first-draw"
import type {Mode} from "./graphics"
import type {Result} from "./frame-test"

export type Run={scene?:symbol;snapshot:Result;mode:Mode;pieces:number;moving:boolean}
export const recentRuns=(previous:Run[],next:Run)=>[next,...previous].slice(0,3)

// An opaque token identifies this exact preview in memory. It is never
// shared, persisted, or derived from wardrobe IDs or photos.
export function comparison(runs:Run[]){
  const [now,previous]=runs
  if(!previous)return ""
  if(!now.scene||now.scene!==previous.scene||now.pieces!==previous.pieces){
    return "Preview changed. Repeat this test without changing the outfit, pose or camera to compare runs."
  }
  const delta=(a:number,b:number)=>{
    const n=Math.round((a-b)*10)/10
    return (n>0?"+":"")+n
  }
  const a=now.snapshot,b=previous.snapshot
  const settings=now.mode===previous.mode?"Same setting":previous.mode+" → "+now.mode
  const resolution=a.width!==b.width||a.height!==b.height?" Render size changed.":""
  const auto=a.adaptiveFrames||b.adaptiveFrames?" Auto adjusted resolution during a turn.":""
  const motion=now.moving!==previous.moving?" Idle motion changed.":""
  return settings+" · "+delta(a.median,b.median)+" FPS median · "+delta(a.average,b.average)+" FPS average vs previous."+resolution+motion+auto
}

export function verdict(r:Result){
  if(r.median<30&&r.meanWork!==undefined&&r.average*r.meanWork<400)return "Below 30 FPS. Most time was between draws. Retest with the tab in front or try 2D."
  if(r.median<30)return r.tier==="performance"?"Below 30 FPS. Try 2D for a lighter view.":"Below 30 FPS. Try Performance and test again."
  if(r.p95>50||r.average<30)return r.tier==="performance"?"Median reached 30 FPS, but some frames were slow. Try 2D for a lighter view.":"Median reached 30 FPS, but some frames were slow. Try the same look in Performance."
  return "Reached the 30 FPS median target."
}

// List the fields explicitly. No account details, device IDs, wardrobe IDs,
// garment names or photos belong in a result the tester may choose to share.
export function testSummary(runs:Run[],startup?:Startup){
  return ["Drape · 3D rotation tests · newest first",...(startup?[startupText(startup)]:[]),...runs.slice(0,3).map(({snapshot:r,mode,pieces,moving},i)=>[
    "#"+(runs.length-i)+" · "+mode+" · "+r.tier+" · "+(r.software?"software":"WebGL")+" · "+r.width+" × "+r.height+(r.adaptiveFrames?" final · "+r.adaptiveFrames+" frames at reduced resolution":""),
    pieces+" pieces · idle motion "+(moving?"on":"off")+" · "+r.frames+" frames in "+(r.elapsed/1000).toFixed(1)+" s",
    r.median+" FPS median · "+r.average+" FPS average · 95% of frame intervals within "+r.p95+" ms"+(r.meanWork===undefined?"":" · "+r.meanWork+" ms average draw call")
  ].join("\n"))].join("\n\n")
}
