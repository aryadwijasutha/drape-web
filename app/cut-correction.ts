import type {Mark} from "./selection"

// Show the pixels left out of the cutout using the source's alpha.
// A transparent source pixel must remain transparent in both views.
export const omitted=(alpha:number,source:number)=>Math.max(0,source-alpha)

// Local Keep can only restore. Local Remove can only subtract. A broader
// selection pass is allowed to see all strokes to understand the edges,
// but it cannot discard work elsewhere in the image.
export function localCorrection(mask:Uint8ClampedArray,proposal:Uint8ClampedArray,w:number,h:number,mark:Mark){
  if(mask.length!==w*h||proposal.length!==mask.length)throw Error("Selection dimensions changed")
  const result=mask.slice()
  const radius=Math.max(4,mark.radius*4)
  const spacing=Math.max(1,radius/4)
  function dab(x:number,y:number){
    const first=Math.max(0,Math.ceil(y-radius)),last=Math.min(h-1,Math.floor(y+radius))
    for(let j=first;j<=last;j++){
      const span=Math.sqrt(Math.max(0,radius*radius-(j-y)**2))
      const a=Math.max(0,Math.ceil(x-span)),b=Math.min(w-1,Math.floor(x+span))
      for(let i=j*w+a;i<=j*w+b;i++)
        result[i]=mark.keep?Math.max(mask[i],proposal[i]):Math.min(mask[i],proposal[i])
    }
  }
  let prior=mark.points[0]
  if(!prior)return result
  dab(prior.x,prior.y)
  for(const point of mark.points.slice(1)){
    const dx=point.x-prior.x,dy=point.y-prior.y
    const len=Math.hypot(dx,dy)
    if(len<spacing&&point!==mark.points.at(-1))continue
    const steps=Math.max(1,Math.ceil(len/spacing))
    for(let k=1;k<=steps;k++)dab(prior.x+dx*k/steps,prior.y+dy*k/steps)
    prior=point
  }
  return result
}
