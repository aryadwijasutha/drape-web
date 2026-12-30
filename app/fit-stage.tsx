"use client"
import {createContext,useEffect,useRef} from "react"
import {Check} from "lucide-react"
import type {Piece} from "./catalog"

export type AvatarPair={left:Piece;right:Piece;labels:[string,string];images:ImageData[];base:Piece;back:HTMLButtonElement}
export const PreviewOnAvatar=createContext<((pair:AvatarPair)=>void)|undefined>(undefined)

export function PairControls({pair,left,choose,close}:{pair:AvatarPair;left:boolean;choose:(left:boolean)=>void;close:()=>void}){
  const root=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const node=root.current!
    node.querySelectorAll("canvas").forEach((canvas,i)=>{
      const image=pair.images[i]
      canvas.width=image.width;canvas.height=image.height
      canvas.getContext("2d")?.putImageData(image,0,0)
    })
    node.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({preventScroll:true})
    const area=node.closest(".room-panel")
    if(area)area.scrollTop=0
    if(window.matchMedia("(max-width:690px)").matches)node.closest(".workspace")?.scrollIntoView({block:"start",behavior:"instant"})
  },[pair])
  useEffect(()=>{
    const escape=(e:KeyboardEvent)=>{
      if(e.key==="Escape"&&!e.defaultPrevented&&!document.querySelector("dialog[open],.quality-panel")){
        e.preventDefault()
        close()
      }
    }
    window.addEventListener("keydown",escape)
    return ()=>window.removeEventListener("keydown",escape)
  },[close])
  return <div className="on-avatar" ref={root}>
    <button type="button" className="text return-pair" onClick={close}>Back to comparison</button>
    <h2>{pair.base.name}</h2>
    <p>Choose a version to wear. Turn the avatar in 3D to check the sides and back.</p>
    <div role="group" aria-label="Show on avatar">
      {pair.labels.map((label,i)=><button type="button" key={i} aria-label={(i?"Right option, ":"Left option, ")+label}
        aria-pressed={i===0?left:!left} onClick={()=>choose(i===0)}>
        <canvas aria-hidden/>
        <b>{label}</b>
        <span><Check size={16}/></span>
      </button>)}
    </div>
    <div role="status">On avatar · {pair.labels[left?0:1]}</div>
    <p className="hint">Back to comparison restores the right option. Neither preview changes your wardrobe.</p>
  </div>
}
