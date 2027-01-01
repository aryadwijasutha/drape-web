"use client"
import {useEffect,useMemo,useRef,useState} from "react"
import {createPortal} from "react-dom"
import {Check,ImagePlus,LoaderCircle,Pencil,RotateCcw,ScanLine,Shirt,Trash2} from "lucide-react"
import {palette,sectionOf,type Piece} from "./catalog"
import {defaults} from "./closet"
import {mannequin,renderTurn,type Texture} from "./turn"
import {Modal} from "./ui"
import {Refine} from "./refine"
import {processPhoto,storedPhoto,type Processed} from "./photo"
import {backTexture} from "./warp"
import {photoProblem} from "./messages"
import {backLabel,centered,imageFor,placement,settingsFor,type BackEdit,type PanelSettings,type BackMap} from "./back-panel"

export type SaveBack=(p:Piece,edit:BackEdit)=>Promise<boolean>
type Body=ReturnType<typeof mannequin>
type Input=string|Blob|undefined

function surface(w:number,h:number){
  const el=document.createElement("canvas")
  el.width=w;el.height=h
  return el.getContext("2d")!
}
// Original artwork for testing alignment in the sample room. No uploads or account writes.
function samplePrint(color:Piece["color"]){
  const c=surface(384,512),ink=["White","Beige","Cream","Light blue","Pink","Silver","Lavender","Mint","Yellow"].includes(color)?"#26395c":"#fff4db"
  c.fillStyle=ink;c.strokeStyle=ink;c.lineWidth=4
  c.beginPath();c.arc(192,201,56,Math.PI,Math.PI*2);c.fill()
  for(let i=0;i<6;i++){
    c.beginPath();c.moveTo(96,209+i*8);c.bezierCurveTo(160,171+i*8,220,250+i*8,288,207+i*8);c.stroke()
  }
  c.font="bold 24px sans-serif";c.textAlign="center"
  c.fillText("DAYBREAK",192,299)
  return c.canvas
}
async function decodePanel(src:NonNullable<Input>,color:Piece["color"]){
  if(src==="example")return samplePrint(color)
  const file=typeof src==="string"?await storedPhoto(src):src
  const bitmap=await createImageBitmap(file)
  try{
    const c=surface(bitmap.width,bitmap.height)
    c.drawImage(bitmap,0,0)
    return c.canvas
  }finally{bitmap.close()}
}

export function useBackMap(piece?:Piece,edit?:BackEdit,attempt=0){
  const color=piece?.color??"White",id=piece?.id
  const {mode,zoom,x,y}=settingsFor(piece,edit)
  const input=mode==="photo"?imageFor(piece,edit):undefined
  const [asset,setAsset]=useState<{input:Input;id?:string;attempt:number;color:Piece["color"];canvas?:HTMLCanvasElement}>()
  useEffect(()=>{
    let live=true
    if(!input){setAsset(undefined);return}
    const commit=(canvas?:HTMLCanvasElement)=>{if(live)setAsset({id,input,attempt,color,canvas})}
    void decodePanel(input,color).then(commit,()=>commit())
    return ()=>{live=false}
  },[input,id,attempt,color])
  const found=asset&&input&&asset.input===input&&asset.id===id&&asset.attempt===attempt&&asset.color===color?asset:undefined
  const source=found?.canvas
  // Refit once per cutout, never per slider tick or animation frame.
  const fitted=useMemo(()=>{
    if(!source||input==="example")return source
    const c=surface(384,512),pixels=c.createImageData(384,512)
    const im=source.getContext("2d")!.getImageData(0,0,source.width,source.height)
    try{
      if(!backTexture(im,pixels,piece?.group==="One-pieces",piece?.kind??""))return source
      c.putImageData(pixels,0,0)
      return c.canvas
    }catch{return undefined}
  },[source,input,piece?.group,piece?.kind])
  const back=useMemo<BackMap|undefined>(()=>{
    if(!fitted||!id)return
    const c=surface(384,512),p=placement({zoom,x,y},384,512)
    c.drawImage(fitted,p.left,p.top,p.width,p.height)
    return {id,map:c.getImageData(0,0,384,512)}
  },[id,fitted,zoom,x,y])
  return {back,loading:!!input&&!found,failed:!!found&&!fitted,source}
}
function Swatch({source,color}:{source:HTMLCanvasElement;color?:string}){
  const ref=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{const c=ref.current!.getContext("2d")!
    c.clearRect(0,0,72,72)
    const scale=70/Math.max(source.width,source.height)
    const w=scale*source.width,h=scale*source.height
    c.drawImage(source,(72-w)/2,(72-h)/2,w,h)
  },[source])
  return <canvas width={72} height={72} aria-label="Back image" style={{background:color}} ref={ref}/>
}

function Preview({piece,body,maps,back,mode}:{piece:Piece;body?:Body;maps?:Map<string,Texture>;back?:BackMap;mode:PanelSettings["mode"]}){
  const [angle,turn]=useState(180)
  const ref=useRef<HTMLCanvasElement>(null)
  const model=useMemo(()=>{
    if(body)return body
    const section=sectionOf(piece)
    return mannequin(defaults(section),section,[piece],{},"#d99a6e","#25242a")
  },[body,piece])
  useEffect(()=>{
    const frame=requestAnimationFrame(()=>{
      const canvas=ref.current,ctx=canvas?.getContext("2d")
      if(!canvas||!ctx)return
      const w=420,h=680,buf=ctx.createImageData(w,h)
      renderTurn(model,angle,maps??new Map(),buf,new Float32Array(w*h),405,back,mode==="fabric"?undefined:piece.id)
      ctx.putImageData(buf,0,0)
    })
    return ()=>cancelAnimationFrame(frame)
  },[angle,model,back,mode,piece.id,maps])
  return <div className="panel-preview">
    <div><canvas ref={ref} role="img" aria-label={piece.name+" back alignment at "+angle+" degrees"} width={420} height={680}/></div>
    <div className="segments" role="group" aria-label="Check seams">
      {["Left seam","Back","Right seam"].map((name,i)=><button type="button" key={name} aria-pressed={angle===135+45*i} onClick={()=>turn(135+45*i)}>{name}</button>)}
    </div>
  </div>
}
function dispose(photo?:Processed){
  if(photo){URL.revokeObjectURL(photo.original.url);if(photo.cutout)URL.revokeObjectURL(photo.cutout.url)}
}
type Props={piece:Piece;initial?:BackEdit;close:()=>void;apply:(edit:BackEdit)=>void;body?:Body;maps?:Map<string,Texture>;busy?:boolean;demo?:boolean;room?:boolean}
export function BackDialog({piece,initial,close,apply,body,maps,busy=false,demo=false,room=false}:Props){
  const [edit,change]=useState<BackEdit>(()=>initial??{settings:settingsFor(piece),prior:piece.rear?.revision,remove:false,revision:""})
  const [pending,stage]=useState<Processed>()
  const [refining,refine]=useState(false)
  const [error,report]=useState("")
  const [working,work]=useState(false)
  const [attempt,retry]=useState(0)
  const input=useRef<HTMLInputElement>(null)
  const alive=useRef(true)
  useEffect(()=>{alive.current=true;return ()=>{alive.current=false}},[])
  useEffect(()=>()=>dispose(pending),[pending])
  const {back,failed,loading,source}=useBackMap(piece,edit,attempt)
  const has=imageFor(piece,edit)
  const {mode}=edit.settings
  const photo=mode==="photo"
  const blocked=working||busy||refining||photo&&(!back||loading||failed)
  const temporary=room&&piece.sample
  function update(settings:Partial<PanelSettings>,patch?:Partial<BackEdit>){
    report("")
    change({...edit,...patch,settings:{...edit.settings,...settings},revision:crypto.randomUUID()})
  }
  function selectPhoto(){
    if(has)update({mode:"photo"})
    else if(demo)update({mode:"photo",...centered},{example:true})
    else input.current?.click()
  }
  async function load(file?:File){
    if(!file||working||busy)return
    const message=photoProblem(file)
    if(message){report(message);return}
    if(file.size>12000000){report("Choose a back photo up to 12 MB.");return}
    report("");work(true)
    try{
      const photo=await processPhoto(file)
      if(!alive.current){dispose(photo);return}
      stage(photo)
      if(!photo.cutout){refine(true);return}
      update({mode:"photo",...centered},{file:photo.cutout.blob,remove:false,example:false})
    }catch{report("Couldn’t open the back photo. Choose a clear JPG, PNG, WebP or AVIF.")}
    finally{if(alive.current)work(false)}
  }
  const dirty=!!edit.revision&&edit.revision!==initial?.revision
  const held=!!has&&!photo
  const canRemove=!!has&&!demo
  const labels=["Scale","Horizontal","Vertical"]
  const confirm=temporary?"Apply preview":room?"Save back":"Use this back"
  const controls=<div className="inset panel-editor" data-unsaved={dirty||refining||working}>
    <h2>Back detail</h2>
    <p className="panel-name">{piece.name||piece.kind} · {piece.group==="One-pieces"?"Upper panel":"Torso panel"}</p>
    <div className="panel-layout">
      <Preview piece={piece} body={body} maps={maps} mode={mode} back={back}/>
      <section>
        <div className="segments panel-modes" role="group" aria-label="Back source">
          <button type="button" disabled={busy||working} aria-pressed={mode==="fabric"} onClick={()=>update({mode:"fabric"})}>Match fabric</button>
          <button type="button" disabled={busy||working} aria-pressed={mode==="plain"} onClick={()=>update({mode:"plain"})}>Plain</button>
          <button type="button" disabled={busy||working} aria-pressed={photo} onClick={selectPhoto}>{demo?"Sample print":"Photo"}</button>
        </div>
        <input hidden type="file" aria-label="Choose back photo" accept="image/jpeg,image/png,image/webp,image/avif" ref={input} onChange={e=>{void load(e.target.files?.[0]);e.target.value=""}}/>
        {!photo&&<p className="panel-copy">{mode==="fabric"?"Drape estimates the back using the fabric color and any stripes or checks. Front graphics stay on the front.":"Use just the fabric color on the back. The front stays unchanged."}</p>}
        {demo&&!photo&&<button type="button" className="btn outline panel-add" onClick={selectPhoto}><Shirt size={17}/>Try a sample print</button>}
        {!demo&&!has&&<><button type="button" className="btn outline panel-add" onClick={selectPhoto} disabled={working||busy}>
          {working?<LoaderCircle size={17} className="spin"/>:<ImagePlus size={17}/>}{working?"Preparing photo…":"Add back photo"}</button>
          <p className="hint">Use a flat photo of the {piece.group==="One-pieces"?"upper back":"back"}, up to 12 MB. Check the cutout before saving.</p></>}
        {loading&&<p className="hint" role="status">Loading the back photo…</p>}
        {failed&&<p className="upload-error" role="alert">Couldn’t load the back photo. <button type="button" className="text" onClick={()=>retry(n=>n+1)}>Retry</button></p>}
        {photo&&source&&<div className="panel-source">
          <Swatch source={source} color={edit.example?palette[piece.color]:undefined}/><div><strong>{backLabel(piece,edit)}</strong><p className="hint">Align the print, then check both seams.</p></div>
        </div>}
        {held&&<p className="hint">{demo?"Sample print is off.":"Photo kept with the garment. Select Photo to use it again."}</p>}
        {photo&&back&&<div className="panel-sliders">
          {(["zoom","x","y"] as const).map((key,i)=><label key={key}>
            <span>{labels[i]}<strong aria-hidden="true">{edit.settings[key]}%</strong></span>
            <input type="range" aria-label={labels[i]} aria-valuetext={edit.settings[key]+"%"} min={i?-35:60} max={i?35:180} value={edit.settings[key]} disabled={busy||working} onChange={e=>update({[key]:Number(e.target.value)})}/>
          </label>)}
          <button type="button" className="text" onClick={()=>update(centered)} disabled={busy||working}><RotateCcw size={15}/>Reset alignment</button>
        </div>}
        {canRemove&&<div className="panel-tools">
          <button type="button" className="text" onClick={()=>input.current?.click()} disabled={busy||working}><ImagePlus size={16}/>{working?"Preparing…":"Replace"}</button>
          {pending&&edit.file&&<button type="button" className="text" onClick={()=>refine(true)} disabled={busy||working}><Pencil size={15}/>Refine</button>}
          <button type="button" className="text delete" disabled={busy||working} onClick={()=>{stage(undefined);update({mode:photo?"fabric":mode,...centered},{file:undefined,remove:true,example:false})}}><Trash2 size={15}/>Remove</button>
        </div>}
        {edit.remove&&piece.rear?.image&&<p role="status" className="review-warning">Saving removes the old back photo. <button type="button" className="text" onClick={()=>update(settingsFor(piece),{remove:false})}>Undo</button></p>}
        {error&&<p className="upload-error" role="alert">{error}</p>}
        <p className="hint panel-policy">{temporary?"This sample changes only in the current dressing room.":room?"Saving updates this piece wherever you wear it.":"Your back detail will be saved with the item."}</p>
      </section>
    </div>
    <div className="footer"><button type="button" disabled={busy} className="btn outline" onClick={close}>Cancel</button>
      <button type="button" disabled={blocked} className="btn primary" onClick={()=>dirty?apply(edit):close()}><Check size={17}/>{busy?"Saving…":dirty?confirm:"Done"}</button></div>
  </div>
  return createPortal(<Modal wide tour={refining&&pending?undefined:"back"} title="Back detail" close={close}>
    {refining&&pending?<div data-unsaved="true"><Refine image={pending} worn={false} cancel={()=>{refine(false);if(!pending.cutout)stage(undefined)}} done={(alpha,cutout)=>{
      stage({...pending,alpha,cutout,original:{...pending.original,url:URL.createObjectURL(pending.original.blob)}})
      update({mode:"photo",...centered},{file:cutout.blob,remove:false,example:false})
      refine(false)
    }}/></div>:controls}
  </Modal>,document.body)
}

export function PanelSummary({piece,edit,onOpen}:{piece:Piece;edit?:BackEdit;onOpen?:()=>void}){
  const info=<><ScanLine size={17}/><span>{onOpen||!piece.photo?"Back detail":"Front photo"}</span><small>{edit||piece.rear?.revision?backLabel(piece,edit):onOpen?"Optional":"Estimated back"}</small>{onOpen&&<Pencil size={14}/>}</>
  return onOpen?<button type="button" className="panel-summary" onClick={onOpen}>{info}</button>:<div className="panel-summary">{info}</div>
}
