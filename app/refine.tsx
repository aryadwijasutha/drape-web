"use client"
import {TourButton} from "./section-tour"
import {useState,useRef,useEffect,type CSSProperties,type PointerEvent} from "react"
import {emptySteps,commitStep,moveStep} from "./cut-history"
import {Eraser,Paintbrush,Undo2,Redo2,RotateCcw,Check,Plus,Minus,Hand,ZoomIn,ZoomOut,Eye} from "lucide-react"
import {localCorrection,omitted} from "./cut-correction"
import {silhouette,usable} from "./silhouette"
import {outline,type Mark,type Point} from "./selection"
import {createSelectionEngine} from "./cut-engine"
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
  const [history,collect]=useState(()=>emptySteps<Snapshot>())
  const [busy,setBusy]=useState(false)
  const [selecting,progress]=useState(false)
  const pixels=useRef<ImageData|null>(null)
  const engine=useRef<ReturnType<typeof createSelectionEngine>|null>(null)
  const pending=useRef(false)
  useEffect(()=>()=>{
    pending.current=false
    engine.current?.cancel()
    engine.current=null
    pixels.current=null
  },[source])
  function stopSelection(){
    engine.current?.cancel()
    pending.current=false
    progress(false)
    paint()
  }
  const [error,message]=useState("")
  const [peek,showPreview]=useState(false)
  const [removed,seeRemoved]=useState(false)
  const [local,limit]=useState(false)
  const focused=local&&ready&&mode==="Select"&&marks.length>0
  function preview(value:boolean){showPreview(value);seeRemoved(false)}
  const [backdrop,background]=useState<"Grid"|"Light"|"Dark">("Grid")
  function correct(retain:boolean){
    preview(false);drag(false);message("")
    choose(retain);erase(!retain);limit(mode==="Select"&&marks.length>0)
    set({...edit,mode:mode==="Select"&&marks.length?"Select":"Brush",points:[]})
  }
  const [original,compare]=useState(false)
  const [zoom,magnify]=useState(1)
  const [pan,move]=useState({x:0,y:0})
  const [hand,drag]=useState(false)
  const current=useRef<{id:number;trace:Point[];at:Point;pan:Point;before?:Snapshot}|null>(null)
  const radius=Math.max(1,Math.max(w,h)*size/200/zoom)
  const guider=mode==="Select"||mode==="Outline"
  const color=(v:boolean)=>v?"#18bb88dc":"#f14460dd"
  function paint(){
    const ctx=canvas.current?.getContext("2d")
    if(!ctx)return
    if(original){ctx.putImageData(source,0,0);return}
    if(!pixels.current||pixels.current.width!==w||pixels.current.height!==h){
      pixels.current=ctx.createImageData(w,h)
      pixels.current.data.set(source.data)
    }
    const result=pixels.current
    for(let i=0;i<w*h;i++){
      const a=mask[i]
      result.data[4*i+3]=peek&&removed?omitted(a,source.data[4*i+3]):!peek&&(guider||mode==="Brush"&&!eraser)?Math.max(a,source.data[4*i+3]*.24):a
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
      for(const m of marks)line(m.points,color(m.keep),m.radius)
    }
  }
  useEffect(()=>{paint()},[edit,peek,removed,zoom,eraser,original,source])
  useEffect(()=>{canvas.current?.closest("dialog")?.scrollTo(0,0)},[])
  function snapshot():Snapshot{return {...edit,mask:mask.slice()}}
  function remember(before=snapshot()){
    collect(prev=>commitStep(prev,before));message("")
  }
  function travel(direction:"undo"|"redo"){
    if(current.current||busy||original||pending.current)return
    const next=moveStep(history,edit,direction)
    if(!next)return
    // The last Undo or Redo disables its own button. Keep keyboard shortcuts
    // scoped to the editor even when the button can no longer hold focus.
    canvas.current?.focus({preventScroll:true})
    set(next.value);collect(next.steps);message("");preview(false);choose(true);drag(false)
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
    if(mode==="Select"){
      // While drawing, update just the new segment. The next committed
      // mask repaints all marks at once.
      const ctx=canvas.current?.getContext("2d")
      if(ctx){
        ctx.lineCap="round";ctx.lineWidth=2*radius
        ctx.strokeStyle=color(keep)
        ctx.beginPath();ctx.moveTo(prev.x,prev.y);ctx.lineTo(p.x+.01,p.y);ctx.stroke()
      }
      return
    }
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
      if(e.type==="pointercancel"||e.type==="lostpointercapture"||!f.trace.length){paint();return}
      progress(true);pending.current=true
      const job=engine.current??=createSelectionEngine(source)
      job.select(next,result=>{
        if(!pending.current)return
        pending.current=false
        remember()
        const revised=focused?localCorrection(mask,result,w,h,next.at(-1)!):result
        set({...edit,marks:next,mask:revised,ready:true})
        progress(false)
      },()=>{
        stopSelection()
        message("Couldn’t update this selection. Your previous cutout is safe. Try Outline or Brush.")
      })
    }else if(f.before){
      if(e.type==="pointercancel"||e.type==="lostpointercapture"){
        set(f.before)
        return
      }
      remember(f.before)
      set({...edit,ready:ready||eraser,marks:[]})
    }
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
  const hint=peek&&removed?"These pixels will be left out. If a sleeve or a print is visible here, recover it before saving.":peek?worn?"Check the collar, sleeves and hem. Use cutout to preview a flat lay for tops, layers and bottoms.":"Check the edges, collar and space under the sleeves. Switch backgrounds to spot gaps or leftover pixels.":focused?"Draw on the area to fix. Only nearby pixels can change. Increase the brush size to cover more.":mode==="Select"?"Mark fabric with Keep, including contrasting collars and prints. Use Remove on skin, hair and other clothes.":
    mode==="Outline"?"Tap around the garment, following its edges. Finish the outline to keep only what’s inside.":
    mode==="Brush"?"Erase leftover edges or restore missing detail. Zoom in and use Move to pan.":"For flat lays, adjust how much background to remove. This replaces the current mask."
  return <div className="inset fine" onKeyDown={e=>{
    if(!(e.ctrlKey||e.metaKey)||e.altKey||e.nativeEvent.isComposing)return
    const key=e.key.toLowerCase()
    if(key!=="z"&&key!=="y")return
    e.preventDefault();e.stopPropagation()
    if(!e.repeat)travel(key==="y"||e.shiftKey?"redo":"undo")
  }}>
    <TourButton topic={worn?"worn":"refine"} place="dialog"/>
    <h2>{worn?"Select the garment":"Refine cutout"}</h2>
    <p className="muted">{hint}</p>
    <div className="cut-work">
      <div className="cut-view">
        <div className="checker cut-canvas" data-check={peek?backdrop:"Grid"}>
          <canvas ref={canvas} tabIndex={-1} width={w} height={h} style={{aspectRatio:w+"/"+h,"--ratio":w/h,
            transform:`translate(${pan.x}px,${pan.y}px) scale(${zoom})`,cursor:hand?"grab":peek?"default":"crosshair"} as CSSProperties}
            aria-label={peek?removed?"Removed pixels":"Garment to keep":"Garment cutout brush area"}
            onPointerDown={e=>{
              if(current.current||!e.isPrimary||e.button!==0||pending.current||busy||original||(!hand&&(peek||mode==="Auto")))return
              e.currentTarget.focus({preventScroll:true})
              if(!hand){
                message("")
                if(mode==="Outline"){remember();set({...edit,points:[...points,locate(e)]});return}
              }
              e.currentTarget.setPointerCapture(e.pointerId)
              current.current={id:e.pointerId,trace:[],pan,at:{x:e.clientX,y:e.clientY},
                before:!hand&&mode==="Brush"?snapshot():undefined}
              mark(e)
            }}
            onPointerMove={mark} onLostPointerCapture={finish} onPointerUp={finish} onPointerCancel={finish}/>
        </div>
        {selecting&&<div className="cut-progress">
          <span role="status">Finding edges…</span>
          <button type="button" onClick={stopSelection}>Stop</button>
        </div>}
        <div className="zoom-row" inert={selecting||busy}>
          <button type="button" aria-label="Zoom out" disabled={zoom<=1} onClick={()=>changeZoom(zoom-1)}><ZoomOut size={17}/></button>
          <output>{zoom}×</output>
          <button type="button" aria-label="Zoom in" disabled={zoom>=5} onClick={()=>changeZoom(zoom+1)}><ZoomIn size={17}/></button>
          <button type="button" aria-pressed={hand} disabled={zoom===1||peek} onClick={()=>drag(!hand)}><Hand size={15}/>Move</button>
          <button type="button" aria-pressed={peek} disabled={!!points.length||!ready} onClick={()=>{drag(!peek&&zoom>1);preview(!peek)}}><Eye size={16}/>{peek?"Edit":"Preview"}</button>
        </div>
      </div>
      <div className="cut-controls" inert={selecting||busy}>
        {peek?<div className="cut-review">
          <div className="segments" role="group" aria-label="Review cutout">
            <button type="button" aria-pressed={!removed} onClick={()=>seeRemoved(false)}>Kept</button>
            <button type="button" aria-pressed={removed} onClick={()=>seeRemoved(true)}>Removed</button>
          </div>
          <div className="segments" role="group" aria-label="Preview background">
            {(["Grid","Light","Dark"] as const).map(t=>
              <button type="button" key={t} aria-pressed={backdrop===t} onClick={()=>background(t)}>{t}</button>)}
          </div>
          <p className="hint">The background is only for review. Your cutout stays transparent.</p>
          <button className="btn outline" type="button" disabled={busy} onClick={()=>correct(true)}><Plus size={16}/>Recover missing fabric</button>
          <button className="btn outline" type="button" disabled={busy} onClick={()=>correct(false)}><Minus size={16}/>Remove leftover areas</button>
        </div>:<>
        <div className="segments cut-tabs">{(["Select","Outline","Brush","Auto"] as const).map(t=>
          <button key={t} type="button" aria-pressed={mode===t} onClick={()=>changeMode(t)}>{t}</button>)}</div>
        {mode==="Select"&&<div className="segments label-tools">
          <button type="button" aria-pressed={keep&&!hand} onClick={()=>{choose(true);drag(false);preview(false)}}><Plus size={16}/>Keep</button>
          <button type="button" aria-pressed={!keep&&!hand} disabled={!marks.length} onClick={()=>{choose(false);drag(false);preview(false)}}><Minus size={16}/>Remove</button>
        </div>}
        {mode==="Select"&&ready&&marks.length>0&&<label className="local-mask">
          <input type="checkbox" checked={local} onChange={e=>limit(e.target.checked)}/>Only fix near this stroke
        </label>}
        {mode==="Outline"&&<button type="button" className="btn outline" disabled={points.length<3} onClick={()=>{
          remember();set({...edit,mask:outline(source,points),marks:[],points:[],mode:"Brush",ready:true});drag(false)
        }}>Finish outline · {points.length} {points.length===1?"point":"points"}</button>}
        {mode==="Auto"&&<label className="track"><span>Background removal<output>{amount}%</output></span>
          <input aria-label="Background removal" type="range" min={0} max={100} value={amount} disabled={peek||busy}
            onChange={e=>{const value=+e.currentTarget.value;remember();set({...edit,amount:value,marks:[],mask:silhouette(source,value,true),ready:!worn})}}/></label>}
        {mode==="Brush"&&<div className="segments">
          <button type="button" aria-pressed={eraser&&!hand} onClick={()=>{erase(true);drag(false);preview(false)}}><Eraser size={16}/>Erase</button>
          <button type="button" aria-pressed={!eraser&&!hand} onClick={()=>{erase(false);drag(false);preview(false)}}><Paintbrush size={16}/>Restore</button>
        </div>}
        {(mode==="Brush"||mode==="Select")&&<label className="track"><span>Brush size<output>{size}%</output></span>
          <input aria-label="Brush size" type="range" min={1} max={18} value={size} onChange={e=>setSize(+e.currentTarget.value)}/></label>}
        </>}
        <div className="cut-tools">
          <button type="button" className="text" disabled={!history.past.length||original} aria-keyshortcuts="Control+z Meta+z"
            onClick={()=>travel("undo")}><Undo2 size={16}/>Undo</button>
          <button type="button" className="text" disabled={!history.future.length||original} aria-keyshortcuts="Control+Shift+z Meta+Shift+z Control+y"
            onClick={()=>travel("redo")}><Redo2 size={16}/>Redo</button>
          <button type="button" className="text" aria-label="Hold to see original" title="Hold to compare with original"
            onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);compare(true)}} onLostPointerCapture={()=>compare(false)}
            onKeyDown={e=>{if(e.key===" "||e.key==="Enter")compare(true)}} onKeyUp={()=>compare(false)} onBlur={()=>compare(false)}>
            <Eye size={16}/>Hold original</button>
          <button type="button" className="text" onClick={()=>{remember();set(initial());limit(false);changeZoom(1);preview(false);choose(true)}}><RotateCcw size={16}/>Reset</button>
        </div>
        <p className="hint">{peek?zoom>1?"Drag to move. Hold original to compare.":"Hold original to compare. Zoom in to inspect details.":hand?"Drag to move. Tap Move again to draw.":worn?"Check the neckline, hands and hem. The saved photo includes everything visible in Preview.":"Select and Outline start a new mask. Undo brings back your previous cutout."}</p>
        {error&&<p role="alert" className="error">{error}</p>}
      </div>
    </div>
    <div className="footer"><button type="button" className="btn outline" disabled={busy} onClick={()=>{engine.current?.cancel();cancel()}}>Cancel</button>
      <button type="button" className="btn primary" disabled={busy||selecting||original||!ready||!!points.length} onClick={()=>{if(peek&&removed)seeRemoved(false);else if(worn&&!peek){changeZoom(1);preview(true)}else void apply()}}>
        <Check size={17}/>{peek&&removed?"Show kept fabric":worn&&!peek?"Review cutout":"Use cutout"}</button></div>
  </div>
}
