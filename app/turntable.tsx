"use client"
import {useEffect,useMemo,useRef,useState,type ReactNode} from "react"
import {RotateCcw,RotateCw} from "lucide-react"
import {faceMaterial} from "./face-surface"
import {mannequin,renderTurn,type Texture} from "./turn"
import {skins,hairs} from "./figure"
import type {Piece,Section} from "./catalog"
import type {Profile,Styling} from "./closet"

// Tiny taps should not change the renderer, and a near-front drag should
// settle at the same view as the Front control.
function settled(angle:number){
  const target=Math.round(angle/90)*90
  return Math.abs(angle-target)<=3?target:angle
}

// Capture each fitted SVG part independently. For the front half of each
// volume we can use the real cloth panels, seams and graphic placement.
// No raster from "My photo" is used as a texture.
async function texture(group:Element){
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg")
  svg.setAttribute("viewBox","-150 0 300 660")
  svg.setAttribute("width","600");svg.setAttribute("height","1320")
  const face=group.getAttribute("data-surface")==="face"
  if(face){
    const defs=group.parentElement?.querySelector(":scope > defs")
    if(defs)svg.appendChild(defs.cloneNode(true))
  }
  const clone=group.cloneNode(true) as SVGGElement
  clone.removeAttribute("transform")
  svg.appendChild(clone)
  // Image references within a standalone SVG must be self-contained.
  for(const node of Array.from(svg.querySelectorAll("image"))){
    const href=node.getAttribute("href")??""
    if(href.startsWith("data:image/"))continue
    if(!href.startsWith("/pieces/")){node.remove();continue}
    const src=new Image()
    src.src=href
    await src.decode()
    const tile=document.createElement("canvas")
    tile.width=src.width;tile.height=src.height
    tile.getContext("2d")!.drawImage(src,0,0)
    node.setAttribute("href",tile.toDataURL())
  }
  const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:"image/svg+xml"}))
  try{
    const image=new Image()
    image.src=url
    await image.decode()
    const canvas=document.createElement("canvas")
    canvas.width=450;canvas.height=990
    const ctx=canvas.getContext("2d")!
    ctx.drawImage(image,0,0,canvas.width,canvas.height)
    const result:Texture=ctx.getImageData(0,0,canvas.width,canvas.height)
    const tone=group.querySelector("[data-fabric]")?.getAttribute("data-fabric")
    if(tone&&/^#[a-f0-9]{6}$/i.test(tone))result.fabric=tone
    return result
  }finally{URL.revokeObjectURL(url)}
}
export function Turntable({children,profile,section,items,styling,enabled,manual=false,editingFace=false}:{
  children:ReactNode;profile:Profile;section:Section;items:Piece[];styling?:Styling;enabled:boolean;manual?:boolean;editingFace?:boolean
}){
  const [angle,setAngle]=useState(0)
  const [textures,apply]=useState<{map:Map<string,Texture>;ids:Set<string>}>()
  const node=useRef<HTMLDivElement>(null)
  const canvas=useRef<HTMLCanvasElement>(null)
  const drag=useRef<{x:number;angle:number;id:number}|null>(null)
  const [focus,zoom]=useState(false)
  const [head,bind]=useState<{key:string;map:ImageData}>()
  const portrait=profile.portrait
  const material=portrait&&head?.key===portrait.map?head.map:undefined
  useEffect(()=>{
    let live=true
    if(!portrait){bind(undefined);zoom(false);return}
    void faceMaterial(portrait).then(map=>{if(live)bind({key:portrait.map,map})}).catch(()=>{if(live)bind(undefined)})
    return ()=>{live=false}
  },[portrait])
  useEffect(()=>{zoom(!!portrait&&editingFace);setAngle(0)},[!!portrait,editingFace])
  const close=focus&&!!material&&enabled
  const active=enabled&&(angle!==0||!!material&&(close||!manual))
  const turn=(n:number)=>setAngle(((Math.round(n)%360)+360)%360)
  function finishDrag(){
    if(!drag.current)return
    drag.current=null
    setAngle(value=>settled(value)%360)
  }
  const body=useMemo(()=>mannequin(profile,section,items,styling??{},skins[profile.skin],hairs[profile.hair],skins[portrait?.skin??profile.skin]),[profile,section,items,styling])
  useEffect(()=>{if(!enabled){setAngle(0);drag.current=null}},[enabled])
  useEffect(()=>{
    const svg=node.current?.querySelector("svg.figure")
    // Warm the textures in the front view. Keep them across turns and wait
    // for a complete first frame before covering the illustrated preview.
    if(!enabled||!svg){apply(undefined);return}
    let job=0,timer:ReturnType<typeof setTimeout>
    function refresh(){
      clearTimeout(timer)
      const own=++job
      timer=setTimeout(async()=>{
        const map=new Map<string,Texture>()
        const groups=Array.from(svg!.querySelectorAll("[data-surface]"))
        await Promise.all(groups.map(async group=>{
          if(portrait&&group.getAttribute("data-surface")==="face")return
          try{map.set(group.getAttribute("data-surface")!,await texture(group))}catch{/* Material colour remains available. */}
        }))
        if(job===own)apply({map,ids:new Set(groups.map(g=>g.getAttribute("data-surface")!))})
      },30)
    }
    const observer=new MutationObserver(refresh)
    observer.observe(svg,{subtree:true,childList:true,attributes:true})
    refresh()
    return ()=>{job++;clearTimeout(timer);observer.disconnect()}
  },[enabled,portrait])
  const width=close?960:600,height=close?1024:1320
  const buffer=useRef<{image:ImageData;z:Float32Array}|undefined>(undefined)
  useEffect(()=>{
    if(!active||!textures||items.some(p=>!textures.ids.has(p.id)))return
    const tick=requestAnimationFrame(()=>{
      const ctx=canvas.current?.getContext("2d")
      if(!ctx)return
      if(buffer.current?.image.width!==width)buffer.current={image:ctx.createImageData(width,height),z:new Float32Array(width*height)}
      const {image,z}=buffer.current
      const maps=new Map(textures.map)
      if(material)maps.set("portrait",material)
      renderTurn(body,angle,maps,image,z,close?171:660)
      ctx.putImageData(image,0,0)
      ctx.canvas.dataset.ready="true"
    })
    return ()=>cancelAnimationFrame(tick)
  },[body,angle,textures,active,material,close,width,height,items])
  const label=angle===0?"Front":angle===180?"Back":angle===90||angle===270?"Side":angle+"°"
  return <div className={"scene"+(enabled?" rotatable":"")+(active?" turned":"")+(close?" close-up":"")} ref={node}>
    <div className="turn-area" onPointerDown={e=>{
      if(!enabled||!e.isPrimary||e.button!==0)return
      e.currentTarget.setPointerCapture(e.pointerId)
      drag.current={x:e.clientX,angle,id:e.pointerId}
    }} onPointerMove={e=>{
      const f=drag.current
      if(enabled&&f&&f.id===e.pointerId){
        const delta=e.clientX-f.x
        turn(Math.abs(delta)<3?f.angle:f.angle+delta*360/Math.max(200,e.currentTarget.clientWidth))
      }
    }} onPointerUp={finishDrag} onPointerCancel={finishDrag} onLostPointerCapture={finishDrag}>
      {children}
      {active&&<canvas className="turn-body" width={width} height={height} ref={canvas} role="img" aria-label={label+" view of "+items.map(p=>p.name).join(", ")}/>}
    </div>
    {enabled&&<>
      <button type="button" className="turn-step prev" title="Turn left 45°" aria-label="Rotate avatar left" onClick={()=>turn(angle-45)}><RotateCcw size={18}/></button>
      <button type="button" className="turn-step next" title="Turn right 45°" aria-label="Rotate avatar right" onClick={()=>turn(angle+45)}><RotateCw size={18}/></button>
      <div className="view-turn">
        <button type="button" onClick={()=>turn(angle?0:90)} title={angle?"Return to front":"See side view"}>{angle?"Front":"360°"}</button>
        {angle!==0&&<><button type="button" onClick={()=>turn(180)} aria-pressed={angle===180}>Back</button><output>{angle}°</output></>}
      </div>
      {material?<button className="portrait-zoom" aria-pressed={close} onClick={()=>zoom(!close)}>{close?"Full body":"Face"}</button>:active&&<span className="turn-note">Estimated<br/>auto fit</span>}
    </>}
  </div>
}
