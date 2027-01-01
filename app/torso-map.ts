// Inverse map for short sleeves. The collar, sleeve-to-body corners and
// hem give three independent cross-grain directions. Straightening only
// the outer alpha mask leaves the photographed lean in the print.
import {shirtFabric} from "./tee-fabric"
import type {Raster} from "./silhouette"
import type {FlatLay} from "./flat-shape"
import type {describeCutout} from "./lay-raster"

type Outline=NonNullable<ReturnType<typeof describeCutout>>
const clamp=(x:number,l:number,h:number)=>Math.max(l,Math.min(h,x))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
function smooth(v:number){
  const t=clamp(v,0,1)
  return t*t*(3-2*t)
}
const median=(list:number[],fallback=0)=>list.length?list.sort((a,b)=>a-b)[Math.floor(list.length/2)]:fallback

export function torsoMap(shape:Outline,alpha:Uint8ClampedArray,source:Raster,settings:FlatLay){
  const stride=source.width
  const {box,rows}=shape,{w,h}=box
  if(w/h<.55||w/h>1.95)return
  const band=Math.max(1,Math.round(.011*h))
  const span=(i:number)=>rows.slice(Math.max(0,i-band),Math.min(h,i+band+1)).filter(r=>r.right>r.left)
  // Estimate each underarm separately. At a cuff the outer boundary
  // rapidly moves inward, then becomes a much straighter side seam.
  function underarm(side:number){
    const at=(i:number)=>median(span(i).map(r=>side<0?r.left:r.right),w/2)
    let best=0,corner
    for(let y=Math.round(.19*h);y<h*.64;y++){
      const x=at(y)
      if((x/w-.5)*side<.12)continue
      const run=(at(y-9*band)-x)*side
      const fall=(at(y+4*band)-x)*side
      const score=run+.52*(at(y-3*band)-x)*side+Math.min(0,fall)*1.55-.05*w*Math.abs(y/h-.405)
      if(run>w*.053&&score>best){best=score;corner={x,y}}
    }
    return corner
  }
  const l=underarm(-1),r=underarm(1)
  if(!l||!r||r.x-l.x<w*.32||r.x-l.x>w*.89||Math.abs(l.y-r.y)>h*.275)return
  const pitX=(l.x+r.x)/2,pitY=(l.y+r.y)/2
  const pitSlope=(r.y-l.y)/(r.x-l.x)
  // The ends of an open neckline form a short gap high on the mask.
  // Ignore incidental holes in the print and the sleeve openings.
  const collar=rows.slice(0,Math.ceil(h*.13)).flatMap((row,y)=>row.gaps
    .filter(g=>g.r-g.l>w*.044&&g.r-g.l<w*.44&&Math.abs((g.l+g.r)/2-pitX)<.23*w)
    .map(g=>({x:(g.l+g.r)/2,y})))
  const neckY=collar.length>=2?collar.at(-1)!.y:h*.058
  const neckX=median(collar.map(p=>p.x),median(rows.slice(0,Math.round(.075*h)).filter(t=>t.right-t.left>.18*w).map(t=>(t.left+t.right)/2),pitX))
  const lean=clamp((neckX-pitX)/Math.max(.2*h,pitY-neckY),-.54,.54)
  if(Math.abs(lean-pitSlope)>.5)return
  const axis=lean*.64+pitSlope*.36
  const seamWidth=(r.x-l.x)/(1+axis*pitSlope)
  const half=seamWidth*.5
  // The hem can hang at a different angle from the shoulders. Fit a
  // robust line across its central part, discarding the upper corners,
  // loose threads and gaps rather than chasing each wrinkle separately.
  const hem=new Float32Array(w)
  for(let x=0;x<w;x++)for(let y=h-1;y>=h*.48;y--){
    if(alpha[(box.y+y)*stride+box.x+x]>160){hem[x]=y;break}
  }
  const hx=clamp(pitX-axis*(h*.84-pitY),half*.7,w-1-half*.7)
  const slopes:number[]=[],bottoms:number[]=[]
  for(let i=0;i<21;i++){
    const dx=(.22+.023*i)*half
    const a=hem[Math.round(hx-dx)],b=hem[Math.round(hx+dx)]
    if(a>.52*h&&b>.52*h){slopes.push((b-a)/(2*dx));bottoms.push((a+b)/2)}
  }
  if(bottoms.length<7)return
  const hemY=median(bottoms)
  if(hemY-pitY<h*.18)return
  const hemSlope=clamp(median(slopes),-.78,.78)
  const angle=clamp(.58*axis+.42*pitSlope,-.52,.52)
  const midSlope=clamp(hemSlope-angle,-.4,.4)
  const targetSlope=angle+(Math.abs(hemSlope)>.05?midSlope:0)
  const tilt=Math.abs(angle)<.028?0:angle
  const level=Math.abs(targetSlope)<.04?0:targetSlope
  const cloth=shirtFabric(source,alpha,shape)
  const turn=smooth((Math.abs(tilt)+.6*Math.abs(level)-.027)/.145)
  const offset=turn*(cloth?.printOffset(pitX,pitY,axis,half)??0)
  const shift=settings.axis*w/100
  const radius=half*mix(.963,1.165,turn)
  const angleAdjust=clamp(settings.printAngle??0,-20,20)*Math.PI/180
  const size=1+clamp(settings.printScale??0,-20,20)/100
  const pivot=.45*hemY
  const neckBottom=Math.max(neckY,h*.04)
  const end=clamp(hemY-.023*h,h*.68,h*.984)
  const line=(v:number)=>v<.062?neckBottom*v/.062:mix(neckBottom,end,(v-.062)/.938)
  const leanAt=(y:number)=>pitX-axis*(y-pitY)
  const origin=leanAt(neckBottom)
  function row(v:number){
    const y=line(v)
    const slope=tilt*smooth((v-.025)/.16)+(level-tilt)*smooth((v-.31)/.695)*.918
    const dy=y-pivot,cos=Math.cos(angleAdjust)/size,sin=Math.sin(angleAdjust)/size
    const sy=pivot+dy*cos
    const correction=offset*smooth((v-.04)/.11)-half*(level-tilt)*.21*smooth((v-.41)/.41)
    const cx=leanAt(sy)+(neckX-origin)*(1-smooth(v/.47))+shift+correction+dy*sin
    return {cx,y:sy+dy*sin*slope,dx:radius*(cos+axis*sin),dy:radius*(cos*slope-sin)}
  }
  return {row,cloth,turn}
}
