import {outlines} from "./type-outlines"
import {layShape} from "./flat-shape"

// Local, type-conditioned k-nearest-neighbor regression. Only the 8 by 8
// masks and aspect ratios learned from the catalog are in the reference set.
// A close match contributes proportions, never pixels, labels or measurements.
const training=outlines.flatMap(([kind,aspect,mask])=>{
  const group=layShape(kind)
  return group?[{kind,group,aspect,grid:Array.from(mask,c=>parseInt(c,16)/15)}]:[]
})
export function estimateFlatAspect(kind:string,alpha:Uint8ClampedArray,stride:number,box:{x:number;y:number;w:number;h:number}){
  const group=layShape(kind)
  const {x,y,w,h}=box
  if(!group||!w||!h)return
  const grid=new Float32Array(64),unit=64/(w*h)
  for(let i=0;i<h;i++){
    const row=Math.floor(i*8/h)*8
    for(let j=0;j<w;j++)if(alpha[(i+y)*stride+x+j]>105)grid[row+Math.floor(j*8/w)]+=unit
  }
  const distances=training.filter(s=>s.group===group).map(s=>{
    let direct=0,reversed=0
    for(let i=0;i<64;i++){
      const px=Math.min(1,grid[i])
      direct+=Math.abs(px-s.grid[i])
      reversed+=Math.abs(px-s.grid[i^7])
    }
    // An arm held against the body can make the photographed garment
    // significantly narrower. Give its width less weight than the mask.
    const d=Math.min(direct,reversed)/64+.11*Math.abs(Math.log(w/h/s.aspect))+(s.kind===kind?0:.18)
    return {ratio:s.aspect,d}
  }).sort((a,b)=>a.d-b.d).slice(0,4)
  let weight=0,total=0
  for(const {ratio,d} of distances){
    const k=1/(.026+d)**2
    total+=k*ratio;weight+=k
  }
  return weight?total/weight:undefined
}
