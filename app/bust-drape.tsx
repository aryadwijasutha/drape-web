import type {FabricFamily} from "./cloth-response"
import {bustPanel,type BustShape} from "./bust"

// Soft fabric lighting in the flat drawing. The caller clips to its own pattern.
export function BustDrape({shape,id,pad,outer,kind,fabric}:{shape:BustShape;id:string;pad?:number;outer?:boolean;kind?:string;fabric?:FabricFamily}){
  const {span,depth,level,ease}=bustPanel(shape,pad,outer,kind,fabric)
  if(!depth)return null
  const strength=Math.min(1,depth/19)*(1-.55*ease)
  const width=span*1.38
  return <g pointerEvents="none" opacity={strength}>
    <defs>
      <radialGradient id={id+"lit"}><stop stopColor="white" stopOpacity=".21"/><stop offset="1" stopColor="white" stopOpacity="0"/></radialGradient>
      <radialGradient id={id+"fold"}><stop stopColor="#211526" stopOpacity=".23"/><stop offset="1" stopColor="#211526" stopOpacity="0"/></radialGradient>
    </defs>
    {[-1,1].map(side=><g key={side} transform={`translate(${side*span*.84} ${level}) rotate(${-side*7})`}>
      <ellipse cy={-7} rx={width} ry={22} fill={`url(#${id}lit)`}/>
      <ellipse cy={18+ease*9} rx={width} ry={13+ease*6} fill={`url(#${id}fold)`}/>
    </g>)}
  </g>
}
