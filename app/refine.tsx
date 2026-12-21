"use client"
import {useState,useRef,useEffect,type CSSProperties,type PointerEvent} from "react"
import {Eraser,Paintbrush,Undo2,RotateCcw,Check,Plus,Minus,Hand,ZoomIn,ZoomOut,Eye} from "lucide-react"
import {silhouette,usable} from "./silhouette"
import {isolate,outline,type Mark,type Point} from "./selection"
import {maskedPhoto,type Processed,type Photo} from "./photo"

type Props={image:Processed;worn?:boolean;done:(mask:Uint8ClampedArray,cutout:Photo)=>void;cancel:()=>void}
type Mode="Select"|"Outline"|"Brush"|"Auto"
type Snapshot={mask:Uint8ClampedArray;marks:Mark[];points:Point[];mode:Mode;amount:number;ready:boolean}
export function Refine({image,done,cancel,worn=false}:Props){
  const {source,alpha}=image
  const {width:w,height:h}=source
  const initial=():Snapshot=>({mask:worn?silhouette(source,0):alpha.slice(),marks:[],points:[],mode:worn?"Select":"Brush",amount:50,ready:!worn})
  const [edit,set]=useState(initial)
  const {mode,mask,marks,points,amount,ready}=edit
  const canvas=useRef<HTMLCanvasElement>(null)
  const [size,setSize]=useState(worn?2:5)
  const [keep,choose]=useState(true)
  const [eraser,erase]=useState(true)
  const [history,collect]=useState<Snapshot[]>([])
  const [busy,setBusy]=useState(false)
  const [error,message]=useState("")
  const [peek,preview]=useState(false)
  const [original,compare]=useState(false)
  const [zoom,magnify]=useState(1)
  const [pan,move]=useState({x:0,y:0})
  const [hand,drag]=useState(false)
  const current=useRef<{id:number;trace:Point[];at:Point;pan:Point}|null>(null)
  const radius=Math.max(1,Math.max(w,h)*size/200/zoom)
  const guider=mode==="Select"||mode==="Outline"
  function paint(trail:Point[]=[]){
    const ctx=canvas.current?.getContext("2d")
    if(!ctx)return
    if(original){ctx.putImageData(source,0,0);return}
    const result=ctx.createImageData(w,h)
    result.data.set(source.data)
    for(let i=0;i<w*h;i++){
      const a=mask[i]
      result.data[4*i+3]=!peek&&(guider||mode==="Brush"&&!eraser)?Math.max(a,source.data[4*i+3]*.24):a
    }
    ctx.putImageData(result,0,0)
    if(peek||!guider)return
    function line(path:Point[],color:string,r:number,fill=false){
      if(!path.length||!ctx)return
      ctx.lineCap=ctx.lineJoin="round"
      ctx.strokeStyle=color;ctx.lineWidth=r*2;ctx.beginPath()
      path.forEach(({x,y})=>ctx.lineTo(x,y));ctx.lineTo(path.at(-1)!.x+.01,path.at(-1)!.y);ctx.stroke()
      if(fill){
        ctx.fillStyle="#4059fa2b";ctx.fill()
        for(const p of path){ctx.beginPath();ctx.arc(p.x,p.y,r*2.8,0,Math.PI*2);ctx.fillStyle="white";ctx.fill();ctx.stroke()}
      }
    }
    if(mode==="Outline")line(points,"#455df4",Math.max(1,Math.max(w,h)/480/zoom),true)
    else{
      const color=(v:boolean)=>v?"#18bb88dc":"#f14460dd"
      for(const m of marks)line(m.points,color(m.keep),m.radius)
      line(trail,color(keep),radius)
    }
  }
  useEffect(()=>{paint()},[edit,peek,zoom,eraser,original])
  useEffect(()=>{canvas.current?.closest("dialog")?.scrollTo(0,0)},[])
  function remember(){
    const before={...edit,mask:mask.slice()}
    collect(prev=>[...prev.slice(-11),before]);message("")
  }
  function locate(e:PointerEvent<HTMLCanvasElement>){
    const rect=e.currentTarget.getBoundingClientRect()
    return {x:Math.min(w,Math.max(0,(e.clientX-rect.left)*w/rect.width)),y:Math.min(h,Math.max(0,(e.clientY-rect.top)*h/rect.height))}
  }
  function mark(e:PointerEvent<HTMLCanvasElement>){
    const f=current.current
    if(!f||f.id!==e.pointerId)return
    if(hand){
      const el=e.currentTarget,maxX=(zoom-1)*el.clientWidth*.5,maxY=(zoom-1)*el.clientHeight*.5
      move({x:Math.max(-maxX,Math.min(maxX,f.pan.x+e.clientX-f.at.x)),y:Math.max(-maxY,Math.min(maxY,f.pan.y+e.clientY-f.at.y))})
      return
    }
    const p=locate(e),prev=f.trace.at(-1)??p
    f.trace.push(p)
    if(mode==="Select"){paint(f.trace);return}
    const steps=Math.ceil(Math.hypot(p.x-prev.x,p.y-prev.y)/(.45*radius))||1
    for(let s=1;s<=steps;s++){
      const cx=prev.x+(p.x-prev.x)*s/steps,cy=prev.y+(p.y-prev.y)*s/steps
      for(let j=Math.max(0,Math.floor(cy-radius));j<Math.min(h,cy+radius);j++)
        for(let i=Math.max(0,Math.floor(cx-radius));i<Math.min(w,cx+radius);i++){
          if((i-cx)**2+(j-cy)**2<=radius*radius)mask[j*w+i]=eraser?0:source.data[(j*w+i)*4+3]
        }
    }
    paint()
  }
  function finish(e:PointerEvent<HTMLCanvasElement>){
    const f=current.current
    if(!f||f.id!==e.pointerId)return
    current.current=null
    if(hand)return
    if(mode==="Select"){
      const next=[...marks,{points:f.trace,radius,keep}]
      set({...edit,marks:next,mask:isolate(source,next),ready:true})
    }else set({...edit,ready:ready||eraser,marks:[]})
  }
  function changeMode(next:Mode){
    if(mode===next)return
    if(points.length)remember()
    drag(false);preview(false);message("");choose(true)
    set({...edit,mode:next,points:[]})
  }
  function changeZoom(n:number){
    magnify(n);move({x:0,y:0});drag(n>1)
  }
  async function apply(){
    if(!ready||!usable(mask,w,h,true)){message("Keep the garment and clear the surrounding areas first.");return}
    setBusy(true)
    try{
      const photo=await maskedPhoto(source,mask,true)
      if(!photo)throw Error()
      done(mask.slice(),photo)
    }catch{message("Couldn’t create this cutout. Try a different selection.")}
    finally{setBusy(false)}
  }
  const hint=mode==="Select"?"Mark the fabric in green. Use Remove on skin, hair and other clothes. Add marks until only your piece remains.":
    mode==="Outline"?"Tap around the garment, following its edges. Finish the outline to keep only what’s inside.":
    mode==="Brush"?"Erase leftover edges or restore missing detail. Zoom in and use Move to pan.":"For flat lays, adjust how much background to remove. This replaces the current mask."
  return <div className="inset fine">
    <h2>{worn?"Select the garment":"Refine cutout"}</h2>
    <p className="muted">{hint}</p>
    <div className="cut-work">
      <div className="cut-view">
        <div className="checker cut-canvas">
          <canvas ref={canvas} width={w} height={h} style={{aspectRatio:w+"/"+h,"--ratio":w/h,
            transform:`translate(${pan.x}px,${pan.y}px) scale(${zoom})`,cursor:hand?"grab":"crosshair"} as CSSProperties}
            aria-label="Garment cutout brush area"
            onPointerDown={e=>{
              if(!e.isPrimary||busy||original||(!hand&&(peek||mode==="Auto")))return
              if(!hand){
                remember()
                if(mode==="Outline"){set({...edit,points:[...points,locate(e)]});return}
              }
              e.currentTarget.setPointerCapture(e.pointerId)
              current.current={id:e.pointerId,trace:[],pan,at:{x:e.clientX,y:e.clientY}}
              mark(e)
            }}
            onPointerMove={mark} onLostPointerCapture={finish} onPointerUp={finish} onPointerCancel={finish}/>
        </div>
        <div className="zoom-row">
          <button type="button" aria-label="Zoom out" disabled={zoom<=1} onClick={()=>changeZoom(zoom-1)}><ZoomOut size={17}/></button>
          <output>{zoom}×</output>
          <button type="button" aria-label="Zoom in" disabled={zoom>=5} onClick={()=>changeZoom(zoom+1)}><ZoomIn size={17}/></button>
          <button type="button" aria-pressed={hand} disabled={zoom===1} onClick={()=>drag(!hand)}><Hand size={15}/>Move</button>
          <button type="button" aria-pressed={peek} disabled={!!points.length||!ready} onClick={()=>preview(!peek)}><Eye size={16}/>{peek?"Edit":"Preview"}</button>
        </div>
      </div>
      <div className="cut-controls">
        <div className="segments cut-tabs">{(["Select","Outline","Brush","Auto"] as const).map(t=>
          <button key={t} type="button" aria-pressed={mode===t} onClick={()=>changeMode(t)}>{t}</button>)}</div>
        {mode==="Select"&&<div className="segments label-tools">
          <button type="button" aria-pressed={keep&&!hand} onClick={()=>{choose(true);drag(false);preview(false)}}><Plus size={16}/>Keep</button>
          <button type="button" aria-pressed={!keep&&!hand} disabled={!marks.length} onClick={()=>{choose(false);drag(false);preview(false)}}><Minus size={16}/>Remove</button>
        </div>}
        {mode==="Outline"&&<button type="button" className="btn outline" disabled={points.length<3} onClick={()=>{
          remember();set({...edit,mask:outline(source,points),marks:[],points:[],mode:"Brush",ready:true});drag(false)
        }}>Finish outline · {points.length} points</button>}
        {mode==="Auto"&&<label className="track"><span>Background removal<output>{amount}%</output></span>
          <input aria-label="Background removal" type="range" min={0} max={100} value={amount} disabled={peek||busy}
            onChange={e=>{const value=+e.currentTarget.value;remember();set({...edit,amount:value,marks:[],mask:silhouette(source,value,true),ready:!worn})}}/></label>}
        {mode==="Brush"&&<div className="segments">
          <button type="button" aria-pressed={eraser&&!hand} onClick={()=>{erase(true);drag(false);preview(false)}}><Eraser size={16}/>Erase</button>
          <button type="button" aria-pressed={!eraser&&!hand} onClick={()=>{erase(false);drag(false);preview(false)}}><Paintbrush size={16}/>Restore</button>
        </div>}
        {(mode==="Brush"||mode==="Select")&&<label className="track"><span>Brush size<output>{size}%</output></span>
          <input aria-label="Brush size" type="range" min={1} max={18} value={size} onChange={e=>setSize(+e.currentTarget.value)}/></label>}
        <div className="cut-tools">
          <button type="button" className="text" disabled={!history.length} onClick={()=>{
            set(history.at(-1)!);collect(history.slice(0,-1));message("");preview(false);choose(true);drag(false)
          }}><Undo2 size={16}/>Undo</button>
          <button type="button" className="text" aria-label="Hold to see original" title="Hold to compare with original"
            onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);compare(true)}} onLostPointerCapture={()=>compare(false)}
            onKeyDown={e=>{if(e.key===" "||e.key==="Enter")compare(true)}} onKeyUp={()=>compare(false)} onBlur={()=>compare(false)}>
            <Eye size={16}/>Hold original</button>
          <button type="button" className="text" onClick={()=>{remember();set(initial());changeZoom(1);preview(false);choose(true)}}><RotateCcw size={16}/>Reset</button>
        </div>
        <p className="hint">{hand?"Drag to move. Tap Move again to draw.":worn?"Check the neckline, hands and hem. The saved photo includes everything visible in Preview.":"Select and Outline start a new mask. Undo brings back your previous cutout."}</p>
        {error&&<p role="alert" className="error">{error}</p>}
      </div>
    </div>
    <div className="footer"><button type="button" className="btn outline" disabled={busy} onClick={cancel}>Cancel</button>
      <button type="button" className="btn primary" disabled={busy||original||!ready||!!points.length} onClick={()=>{if(worn&&!peek){changeZoom(1);preview(true)}else void apply()}}>
        <Check size={17}/>{worn&&!peek?"Review cutout":"Use cutout"}</button></div>
  </div>
}
