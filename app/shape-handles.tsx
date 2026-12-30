"use client"
import {useEffect,useRef,useState} from "react"
import {MoveHorizontal} from "lucide-react"
import {adjust,locations,fromDrag,type Region} from "./shape-control"
import {limbShape,type Profile} from "./closet"

export type SculptControl={
  selected:Region
  select:(k:Region)=>void
  change:(next:Profile)=>void
}
export function ShapeHandles({control,profile,woman,three}:{control:SculptControl;profile:Profile;woman:boolean;three:boolean}){
  const node=useRef<HTMLDivElement>(null)
  const [rect,resize]=useState([0,0])
  const drag=useRef<{x:number;id:number;start:number;zone:Region;profile:Profile}|null>(null)
  useEffect(()=>{
    const observer=new ResizeObserver(([entry])=>resize([entry.contentRect.width,entry.contentRect.height]))
    observer.observe(node.current!)
    return ()=>observer.disconnect()
  },[])
  const [width,height]=rect
  const rows=locations(profile,woman,width,height,three)
  return <div ref={node} className="shape-layer" role="group" aria-label="Drag to shape avatar">
    {width>0&&<>
      <svg aria-hidden="true" width={width} height={height}>
        {rows.map(({handle:[key,,,,side],center,x,at,top})=><g key={key} className={key===control.selected?"current":""}>
          <path d={`M${center} ${top} L${x+side*8} ${at} H${x}`}/>
          <circle cx={x} cy={at} r={key===control.selected?4.5:3}/>
          {key===control.selected&&<path className="cross" d={`M${x} ${at} H${width-x}`}/>}
        </g>)}
      </svg>
      {rows.map(({handle,center,top})=>{
        const [key,label,low,high,sign]=handle
        const value=key==="arms"||key==="thighs"?limbShape(profile)[key]:profile[key]??0
        return <button type="button" key={key} style={{left:center,top}} role="slider" title={label} aria-label={label+" on avatar"}
          aria-valuenow={value} aria-valuemin={low} aria-valuemax={high} aria-valuetext={String(value)+" shape units"}
          className={key===control.selected?"current":""}
          onFocus={()=>control.select(key)} onClick={()=>control.select(key)}
          onPointerDown={e=>{
            if(!e.isPrimary||e.button!==0||drag.current)return
            control.select(key)
            drag.current={id:e.pointerId,x:e.clientX,start:value,zone:key,profile}
            e.currentTarget.setPointerCapture(e.pointerId)
          }} onPointerMove={e=>{
            const d=drag.current
            if(d&&d.id===e.pointerId&&key===d.zone)control.change(adjust(profile,handle,fromDrag(d.start,e.clientX-d.x,handle)))
          }} onPointerCancel={()=>{
            if(drag.current)control.change(drag.current.profile)
            drag.current=null
          }} onPointerUp={()=>{drag.current=null}} onLostPointerCapture={()=>{drag.current=null}}
          onKeyDown={e=>{
            const next=({ArrowRight:value+1,ArrowLeft:value-1,ArrowUp:value+1,ArrowDown:value-1,End:high,Home:low} as Record<string,number>)[e.key]
            if(typeof next==="number"){e.preventDefault();control.change(adjust(profile,handle,next))}
          }}><span><MoveHorizontal size={16}/></span>
          <b className={sign===1?"to-right":"to-left"}>{Math.min(center,width-center)>=85?label:Math.min(center,width-center)>=71?(key==="arms"?"Arms":label):""}</b>
        </button>
      })}
    </>}
  </div>
}
