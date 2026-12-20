"use client"
import {useState,useRef,useEffect,type PointerEvent} from "react"
import {Eraser,Paintbrush,Undo2,RotateCcw,Check} from "lucide-react"
import {silhouette,usable} from "./silhouette"
import {maskedPhoto,type Processed,type Photo} from "./photo"

type Props={image:Processed;done:(mask:Uint8ClampedArray,cutout:Photo)=>void;cancel:()=>void}
export function Refine({image,done,cancel}:Props){
  const {source,alpha}=image
  const {width:w,height:h}=source
  const mask=useRef<Uint8ClampedArray>(alpha.slice())
  const canvas=useRef<HTMLCanvasElement>(null)
  const last=useRef<{x:number;y:number;id:number}|null>(null)
  const [size,setSize]=useState(5)
  const [eraser,erase]=useState(true)
  const [amount,setAmount]=useState(50)
  const [history,collect]=useState<{mask:Uint8ClampedArray;amount:number}[]>([])
  const [busy,setBusy]=useState(false)
  const [error,message]=useState("")
  const [peek,original]=useState(false)
  function paint(all=false){
    const ctx=canvas.current?.getContext("2d")
    if(!ctx)return
    if(all){ctx.putImageData(source,0,0);return}
    const result=ctx.createImageData(w,h)
    result.data.set(source.data)
    for(let i=0;i<w*h;i++)result.data[4*i+3]=mask.current[i]
    ctx.putImageData(result,0,0)
  }
  useEffect(()=>{paint(peek)},[peek])
  function remember(){
    const before={amount,mask:mask.current.slice()}
    collect(prev=>[...prev.slice(-9),before]);message("")
  }
  function mark(e:PointerEvent<HTMLCanvasElement>){
    if(!last.current||last.current.id!==e.pointerId)return
    const rect=e.currentTarget.getBoundingClientRect()
    const x=(e.clientX-rect.left)*w/rect.width,y=(e.clientY-rect.top)*h/rect.height
    const a=Number.isNaN(last.current.x)?x:last.current.x,b=Number.isNaN(last.current.y)?y:last.current.y
    const radius=Math.max(1,Math.max(w,h)*size/200),steps=Math.ceil(Math.hypot(x-a,y-b)/(.45*radius))||1
    for(let s=1;s<=steps;s++){
      const cx=a+(x-a)*s/steps,cy=b+(y-b)*s/steps
      for(let j=Math.max(0,Math.floor(cy-radius));j<Math.min(h,cy+radius);j++){
        for(let i=Math.max(0,Math.floor(cx-radius));i<Math.min(w,cx+radius);i++){
          if((i-cx)**2+(j-cy)**2>radius*radius)continue
          mask.current[j*w+i]=eraser?0:source.data[(j*w+i)*4+3]
        }
      }
    }
    last.current={x,y,id:e.pointerId}
    paint()
  }
  async function apply(){
    if(!usable(mask.current,w,h)){message("Keep the garment and clear the surrounding background first.");return}
    setBusy(true)
    try{
      const photo=await maskedPhoto(source,mask.current)
      if(!photo)throw Error()
      done(mask.current.slice(),photo)
    }catch{message("Couldn’t create the cutout. Try another photo.")}
    finally{setBusy(false)}
  }
  return <div className="inset fine">
    <h2>Refine cutout</h2>
    <p className="muted">Adjust the background first. Brush over any remaining areas to erase or restore them.</p>
    <div className="cut-work">
      <div className="checker cut-canvas">
        <canvas ref={canvas} width={w} height={h} style={{aspectRatio:w+"/"+h,width:w>=h?"100%":"auto",height:w<h?"100%":"auto"}}
          aria-label="Garment cutout brush area"
          onPointerDown={e=>{if(peek||busy||!e.isPrimary)return;e.currentTarget.setPointerCapture(e.pointerId);remember();last.current={x:NaN,y:NaN,id:e.pointerId};mark(e)}}
          onPointerMove={mark} onLostPointerCapture={()=>last.current=null} onPointerUp={()=>last.current=null} onPointerCancel={()=>last.current=null}/>
      </div>
      <div className="cut-controls">
        <label className="track"><span>Background removal<output>{amount}%</output></span>
          <input aria-label="Background removal" type="range" min={0} max={100} value={amount} disabled={peek||busy}
            onChange={e=>{const value=+e.currentTarget.value;remember();setAmount(value);mask.current=silhouette(source,value,true).slice();paint()}}/></label>
        <div className="segments">
          <button type="button" disabled={peek} aria-pressed={eraser} onClick={()=>erase(true)}><Eraser size={16}/>Erase</button>
          <button type="button" disabled={peek} aria-pressed={!eraser} onClick={()=>erase(false)}><Paintbrush size={16}/>Restore</button>
        </div>
        <label className="track"><span>Brush size<output>{size}%</output></span>
          <input aria-label="Brush size" type="range" min={1} max={24} value={size} disabled={peek} onChange={e=>setSize(+e.currentTarget.value)}/></label>
        <div className="cut-tools">
          <button type="button" className="text" disabled={!history.length||peek} onClick={()=>{
            const before=history[history.length-1];mask.current=before.mask;setAmount(before.amount);collect(history.slice(0,-1));paint();message("")
          }}><Undo2 size={16}/>Undo</button>
          <button type="button" className="text" disabled={peek} onClick={()=>{remember();setAmount(50);mask.current=silhouette(source).slice();paint()}}><RotateCcw size={16}/>Reset</button>
        </div>
        <label className="check"><input type="checkbox" checked={peek} onChange={()=>original(!peek)}/>Show original</label>
        {error&&<p role="alert" className="error">{error}</p>}
      </div>
    </div>
    <div className="footer"><button type="button" className="btn outline" disabled={busy} onClick={cancel}>Cancel</button>
      <button type="button" className="btn primary" disabled={busy||peek} onClick={apply}><Check size={17}/>Use cutout</button></div>
  </div>
}
