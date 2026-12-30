"use client"
import {useEffect,useRef,useState} from "react"
import {layoutNames,asLayout,dragLayout,nextLayout,type StageLayout} from "./stage-layout"

type Control={layout:StageLayout;choose:(next:StageLayout)=>void}
const key="drape-phone-split"
export function useStageLayout():Control{
  const [layout,set]=useState<StageLayout>("balanced")
  useEffect(()=>{
    try{set(asLayout(localStorage.getItem(key)))}catch{}
  },[])
  return {layout,choose(next){
    set(next)
    try{localStorage.setItem(key,next)}catch{}
  }}
}
export function LayoutPicker({layout,choose}:Control){
  return <>
    <h3>Phone layout</h3>
    <div role="group" aria-label="Phone layout" className="sheet-switch split-picker">
      {(Object.keys(layoutNames) as StageLayout[]).map(key=><button type="button" key={key} aria-pressed={layout===key} onClick={()=>choose(key)}>{layoutNames[key]}</button>)}
    </div>
    <small className="split-hint">Drag or tap the bar under the avatar to resize.</small>
  </>
}
export function StageHandle({layout,choose}:Control){
  const origin=useRef<{id:number;y:number} | undefined>(undefined)
  const suppress=useRef(false)
  const [direction,hint]=useState<StageLayout>()
  const label="Phone layout · "+layoutNames[layout]+". Tap for "+layoutNames[nextLayout(layout)]+" or drag up or down."
  return <button className="stage-handle" type="button" aria-label={label} title={label}
    onKeyDown={e=>{
      if(!["ArrowUp","ArrowDown","Home","End"].includes(e.key))return
      e.preventDefault()
      choose(e.key==="Home"?"clothes":e.key==="End"?"avatar":dragLayout(layout,e.key==="ArrowUp"?-40:40))
    }}
    onPointerDown={e=>{
      if(!e.isPrimary||e.button!==0)return
      suppress.current=false
      origin.current={id:e.pointerId,y:e.clientY}
      e.currentTarget.setPointerCapture(e.pointerId)
    }}
    onPointerMove={e=>{
      const start=origin.current
      if(!start||start.id!==e.pointerId)return
      const delta=e.clientY-start.y
      hint(Math.abs(delta)>20?dragLayout(layout,delta):undefined)
    }}
    onPointerUp={e=>{
      const start=origin.current
      if(!start||start.id!==e.pointerId)return
      const delta=e.clientY-start.y
      suppress.current=Math.abs(delta)>8
      if(suppress.current)choose(dragLayout(layout,delta))
      origin.current=undefined
      hint(undefined)
    }}
    onLostPointerCapture={()=>{origin.current=undefined;hint(undefined)}}
    onPointerCancel={()=>{origin.current=undefined;hint(undefined)}}
    onClick={e=>{
      if(!suppress.current||!e.detail)choose(nextLayout(layout))
      suppress.current=false
    }}>
    {direction&&<span>{layoutNames[direction]}</span>}
    <i aria-hidden="true"/>
  </button>
}
