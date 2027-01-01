"use client"
import {elapsed} from "./sync-metrics"
import {assetTotals,directTrial,startReading,startupText,type Startup} from "./first-draw"
import {TestHistory} from "./test-history"
import {comparison,recentRuns,type Run,verdict} from "./test-summary"
import type {Update} from "./frame-test"
import {LayoutPicker,type useStageLayout} from "./phone-stage"
import {Modal} from "./ui"
import {SlidersHorizontal,ChevronRight,Rotate3d,ScanFace} from "lucide-react"
import type {View} from "./closet"
import {Gauge} from "lucide-react"
import {ShapeHandles,type SculptControl} from "./shape-handles"
import {SaveContext} from "./feedback-ui"
import {useContext,useEffect,useMemo,useRef,useState,type ReactNode} from "react"
import type {Form} from "./sculpt"
import {poses,type Pose} from "./walk"
import {outerPiece,expectedSource,settingsFor,type BackEdit} from "./back-panel"
import {BackDialog,useBackMap,type SaveBack} from "./panel-editor"
import {animate,levels,modes,graphicsEvent,saveGraphics,storedMode,tierFor,type Mode} from "./graphics"
import {Settings2,Check,MonitorSmartphone,Zap,Sparkles,X,Box,Pause,Play,PersonStanding,ZoomIn,ZoomOut,RotateCcw,RotateCw} from "lucide-react"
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
async function texture(group:Element,width:number,sewn:boolean){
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
  if(sewn)clone.querySelectorAll("[data-flat-neck]").forEach(n=>n.remove())
  svg.appendChild(clone)
  // Image references within a standalone SVG must be self-contained.
  for(const node of Array.from(svg.querySelectorAll("image"))){
    const href=node.getAttribute("href")??""
    if(href.startsWith("data:image/"))continue
    if(!href.startsWith("/pieces/")&&!href.startsWith("blob:"+location.origin+"/")){node.remove();continue}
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
    canvas.width=width;canvas.height=width*11/5
    const ctx=canvas.getContext("2d")!
    ctx.drawImage(image,0,0,canvas.width,canvas.height)
    const result:Texture=ctx.getImageData(0,0,canvas.width,canvas.height)
    const tone=group.querySelector("[data-fabric]")?.getAttribute("data-fabric")
    if(tone&&/^#[a-f0-9]{6}$/i.test(tone))result.fabric=tone
    return result
  }finally{URL.revokeObjectURL(url)}
}
function GraphicsPanel({sheet,close,children}:{sheet:boolean;close:()=>void;children:ReactNode}){
  if(!sheet)return children
  return <Modal title="Graphics settings" close={close}>
    <div className="phone-sheet graphics-sheet">
      <h2>Graphics</h2>
      {children}
    </div>
  </Modal>
}
export function Turntable({rotationEntry=false,mobileView,reviewBody=false,grooming=false,draft,shape,start3D=true,idleMotion=true,saveBack,children,profile,section,items,styling,enabled,editingFace=false,demo=false}:{
  rotationEntry?:boolean;mobileView?:{split:ReturnType<typeof useStageLayout>;mode:View;change:(mode:View)=>void};reviewBody?:boolean;grooming?:boolean;draft?:{back?:BackEdit};shape?:SculptControl;start3D?:boolean;idleMotion?:boolean;saveBack?:SaveBack;children:ReactNode;profile:Profile;section:Section;items:Piece[];styling?:Styling;enabled:boolean;editingFace?:boolean;demo?:boolean
}){
  const {busy}=useContext(SaveContext)
  const [rotation,setAngle]=useState(0)
  const [viewOpen,showView]=useState(false)
  const viewTrigger=useRef<HTMLButtonElement>(null)
  useEffect(()=>{if(!mobileView)showView(false)},[!!mobileView])
  function pickView(apply:()=>void){
    showView(false)
    apply()
  }
  const [textures,apply]=useState<{map:Map<string,Texture>;ids:Set<string>;body:ReturnType<typeof mannequin>;pixels:number}>()
  const cache=useRef(new Map<string,{stamp:string;image:Promise<Texture>}>())
  const node=useRef<HTMLDivElement>(null)
  const canvas=useRef<HTMLCanvasElement>(null)
  const drag=useRef<{x:number;angle:number;id:number}|null>(null)
  const [focus,zoom]=useState(false)
  const [head,bind]=useState<{key:string;map:ImageData}>()
  const [retry,retryScene]=useState(0)
  const portrait=profile.portrait
  const material=portrait&&head?.key===portrait.map?head.map:undefined
  useEffect(()=>{
    let live=true
    if(!portrait){bind(undefined);zoom(false);return}
    void faceMaterial(portrait).then(map=>{if(live)bind({key:portrait.map,map})}).catch(()=>{if(live){bind(undefined);fail(true)}})
    return ()=>{live=false}
  },[portrait,retry])
  useEffect(()=>{zoom(!!portrait&&editingFace);setAngle(0)},[!!portrait,editingFace])
  const close=!shape&&focus&&!!material&&enabled
  const [three,useThree]=useState(start3D)
  useEffect(()=>{useThree(start3D)},[start3D])
  const [broken,fail]=useState(false)
  const [motion,play]=useState<boolean>()
  const [lastPose,setPose]=useState<Pose>("Relaxed")
  const pose=shape||grooming||reviewBody?"Straight":lastPose
  const [cropped,enlarge]=useState(false)
  const [hairZoom,frameHair]=useState(true)
  useEffect(()=>{if(grooming){frameHair(true);setAngle(0);settings(false)}},[grooming])
  const [bodyZoom,focusBody]=useState(false)
  useEffect(()=>{if(!reviewBody)focusBody(false)},[reviewBody])
  const detail=!shape&&(grooming?hairZoom:reviewBody?bodyZoom:cropped)
  const [zoomArea,lookAt]=useState("Tops")
  const zone=reviewBody?"Tops":zoomArea
  const headshot=grooming?hairZoom:detail&&zone==="Head"
  const inspection=!grooming&&detail&&(zone==="Waist"||zone==="Left cuff"||zone==="Right cuff")?zone:undefined
  const lower=zone==="Legs"||zone==="Shoes"
  const [options,settings]=useState(false)
  const [previews,preview]=useState<Record<string,BackEdit>>({})
  const [backAttempt,retryBack]=useState(0)
  const [reduced,reduce]=useState(false)
  useEffect(()=>{
    const media=window.matchMedia("(prefers-reduced-motion: reduce)")
    const update=()=>reduce(media.matches)
    update();media.addEventListener("change",update)
    return ()=>media.removeEventListener("change",update)
  },[])
  const garment=outerPiece(items)
  const edit=draft?draft.back:garment?.sample?previews[garment.id]:undefined
  const {mode:backMode}=settingsFor(garment,edit)
  const {back:backPanel,loading:backLoading,failed:backFailed}=useBackMap(enabled?garment:undefined,edit,backAttempt)
  const continuous=backMode==="fabric"||backMode==="photo"&&!backPanel
  const plain=continuous?undefined:garment?.id
  const real=three&&!broken&&enabled&&!close&&!editingFace
  const angle=shape||!enabled||close?0:real?rotation:rotation===180?180:0
  const source=expectedSource(angle,garment,!!backPanel,edit)
  useEffect(()=>{settings(false)},[garment?.id])
  const [mode,setMode]=useState<Mode>("Auto")
  const [rest,settle]=useState(false)
  const [economy,limit]=useState(false)
  const [slow,lag]=useState(false)
  const [fromTestLink]=useState(demo&&rotationEntry)
  const [graphics,configure]=useState(fromTestLink)
  const [sheet,setSheet]=useState(false)
  useEffect(()=>{
    const query=window.matchMedia("(max-width:690px)")
    const sync=()=>setSheet(query.matches)
    sync()
    query.addEventListener("change",sync)
    return ()=>query.removeEventListener("change",sync)
  },[])
  const [sample,tell]=useState<Update>()
  const [runs,remember]=useState<Run[]>([])
  const measuring=!!sample&&"remaining" in sample
  const score=sample&&"result" in sample?sample.result:undefined
  const [display,connect]=useState<ReturnType<typeof import("./renderer").studio>>()
  const toggle=useRef<HTMLButtonElement>(null)
  const popup=useRef<HTMLDivElement>(null)
  const tier=tierFor(mode,slow||economy,!!display?.software)
  const pixels=levels[tier].tex
  const moving=!shape&&!reviewBody&&animate(mode,tier,reduced||!idleMotion,pose==="Walk"?false:rest,motion)
  useEffect(()=>play(undefined),[idleMotion])
  const outfit=items.map(p=>p.id).join("/")
  const [pendingTest,prepareTest]=useState<symbol>()
  function measure(){
    if(!display||!readyToTest)return
    configure(false)
    // Switch to the running layout before starting the clock. Closing
    // the modal can restore a scrollbar and resize the stage.
    tell({remaining:30})
    prepareTest(scene)
  }
  function cancelTest(){
    prepareTest(undefined)
    display?.cancelTest()
    tell(undefined)
    configure(true)
  }
  useEffect(()=>{
    if(!real){prepareTest(undefined);tell(undefined);return}
    if(!measuring)return
    if(sheet)requestAnimationFrame(()=>node.current?.querySelector<HTMLButtonElement>(".rotation-test button")?.focus({preventScroll:true}))
    function cancel(e:KeyboardEvent){
      if(e.key==="Escape"){e.preventDefault();e.stopPropagation();cancelTest()}
    }
    document.addEventListener("keydown",cancel,true)
    return ()=>document.removeEventListener("keydown",cancel,true)
  },[real,measuring,display,sheet])
  useEffect(()=>{
    const device=navigator as Navigator&{deviceMemory?:number;connection?:{saveData?:boolean}}
    limit(!!device.connection?.saveData||(device.deviceMemory??8)<=4||(device.hardwareConcurrency||8)<=4)
    function refresh(){setMode(storedMode());play(undefined);lag(false)}
    refresh()
    window.addEventListener(graphicsEvent,refresh)
    return ()=>window.removeEventListener(graphicsEvent,refresh)
  },[])
  function dismiss(){
    configure(false)
    const trigger=viewTrigger.current?.offsetWidth?viewTrigger:toggle
    if(sheet)requestAnimationFrame(()=>trigger.current?.focus({preventScroll:true}))
    else trigger.current?.focus({preventScroll:true})
  }
  function choose(value:Mode){
    if(value!==mode){
      setMode(value)
      play(undefined)
      if(value==="Auto")lag(false)
      saveGraphics(value)
    }
    dismiss()
  }
  useEffect(()=>{
    if(!real){configure(false);return}
    if(mode!=="Auto"||tier==="performance"||reduced||motion!==undefined)return
    settle(false)
    const timer=setTimeout(()=>settle(true),4500)
    return ()=>clearTimeout(timer)
  },[mode,real,tier,pose,outfit,motion,reduced])
  useEffect(()=>{
    if(!graphics||sheet)return
    popup.current?.querySelector<HTMLButtonElement>(sample||fromTestLink?'button[aria-label="Close graphics"]':'[aria-pressed="true"]')?.focus({preventScroll:true})
    function outside(e:Event){
      if(!popup.current?.contains(e.target as Node)&&!toggle.current?.contains(e.target as Node))configure(false)
    }
    function key(e:KeyboardEvent){
      if(e.key==="Escape"){e.stopPropagation();dismiss()}
    }
    document.addEventListener("keydown",key,true)
    document.addEventListener("pointerdown",outside)
    document.addEventListener("focusin",outside)
    return ()=>{
      document.removeEventListener("keydown",key,true)
      document.removeEventListener("pointerdown",outside)
      document.removeEventListener("focusin",outside)
    }
  },[graphics,sheet])
  const active=!shape&&!real&&enabled&&(angle!==0||!!material)
  const turn=(n:number)=>setAngle(((Math.round(n)%360)+360)%360)
  function finishDrag(){
    if(!drag.current)return
    if(!real||shape){drag.current=null;return}
    drag.current=null
    setAngle(value=>settled(value)%360)
  }
  const [form,setFormMesh]=useState<Form>()
  const [sculpted,selectModel]=useState(true)
  const [retryForm,repeat]=useState(0)
  const [assetFailed,failAsset]=useState(false)
  useEffect(()=>{
    if(!real||form)return
    let mounted=true
    import("./sculpt").then(a=>a.loadForm()).then(v=>{if(mounted)setFormMesh(v)})
      .catch(()=>{if(mounted)failAsset(true)})
    return ()=>{mounted=false}
  },[real,form,retryForm])
  const detailMesh=real&&sculpted&&!!form
  const body=useMemo(()=>mannequin(profile,section,items,styling??{},skins[profile.skin],hairs[profile.hair],skins[portrait?.skin??profile.skin],detailMesh),[profile,section,items,styling,detailMesh])
  const scene=useMemo(()=>Symbol(),[body,angle,pose,detail,zone,headshot,backPanel,continuous])
  const readyToTest=display&&textures?.body===body&&textures.pixels===pixels&&(!sculpted||!!form||assetFailed)&&!backLoading
  useEffect(()=>{
    if(!pendingTest||!display||!real)return
    if(scene!==pendingTest||!readyToTest){
      prepareTest(undefined)
      tell({interrupted:"The preview changed. Start again when ready."})
      configure(true)
      return
    }
    let frame=requestAnimationFrame(()=>{
      if(sheet)node.current?.closest(".studio")?.scrollIntoView({block:"nearest",behavior:"instant"})
      frame=requestAnimationFrame(()=>{
        prepareTest(undefined)
        display.testRotation(event=>{
          if("result" in event)remember(history=>recentRuns(history,{mode,scene,pieces:items.length,moving,snapshot:event.result}))
          tell(event)
          if(!("remaining" in event))configure(true)
        })
      })
    })
    return ()=>cancelAnimationFrame(frame)
  },[pendingTest,display,real,scene,readyToTest,sheet,mode,moving,items.length])
  useEffect(()=>{if(!enabled){setAngle(0);drag.current=null}},[enabled])
  useEffect(()=>{
    if(!real||shape)drag.current=null
    if(!real)setAngle(a=>a===180?180:0)
  },[real,!!shape])
  useEffect(()=>{
    const svg=node.current?.querySelector("svg.figure")
    // Warm the textures in the front view. Keep them across turns and wait
    // for a complete first frame before covering the illustrated preview.
    if(!enabled||!svg){cache.current.clear();apply(undefined);return}
    let job=0,timer:ReturnType<typeof setTimeout>
    function refresh(){
      clearTimeout(timer)
      const own=++job
      timer=setTimeout(async()=>{
        const map=new Map<string,Texture>()
        const groups=Array.from(svg!.querySelectorAll("[data-surface]"))
        const ids=new Set(groups.map(g=>g.getAttribute("data-surface")!))
        for(const key of cache.current.keys())if(!ids.has(key)||portrait&&key==="face")cache.current.delete(key)
        await Promise.all(groups.map(async group=>{
          const id=group.getAttribute("data-surface")!
          if(portrait&&id==="face")return
          const defs=id==="face"?group.parentElement?.querySelector(":scope > defs")?.outerHTML??"":""
          const stamp=String(detailMesh)+pixels+defs+group.outerHTML
          let entry=cache.current.get(id)
          if(!entry||entry.stamp!==stamp){
            entry={stamp,image:texture(group,pixels,detailMesh)}
            cache.current.set(id,entry)
          }
          try{map.set(id,await entry.image)}
          catch{if(cache.current.get(id)===entry)cache.current.delete(id)}
        }))
        if(job===own)apply(prev=>prev&&prev.body===body&&prev.pixels===pixels&&prev.map.size===map.size&&
          [...map].every(([key,img])=>prev.map.get(key)===img)&&prev.ids.size===ids.size&&[...ids].every(id=>prev.ids.has(id))
          ?prev:{map,ids,body,pixels})
      },16)
    }
    const observer=new MutationObserver(refresh)
    observer.observe(svg,{subtree:true,childList:true,attributes:true})
    refresh()
    return ()=>{job++;clearTimeout(timer);observer.disconnect()}
  },[enabled,portrait,pixels,body])
  const surface=useRef<HTMLCanvasElement>(null)
  const [startup,showStartup]=useState<Startup>()
  const activated=useRef(false)
  useEffect(()=>{
    if(!real)return
    let alive=true,stage:typeof display
    const start=performance.now()
    let page=false
    try{
      page=fromTestLink&&!activated.current&&directTrial(performance.getEntriesByType("navigation")[0]?.name,location.href)
    }catch{}
    showStartup(undefined)
    const take=startReading(start,page)
    function drew(detailed:boolean,software:boolean){
      if(!alive)return
      const end=performance.now()
      const reading=take(end,detailed,software,()=>assetTotals(
        performance.getEntriesByType("resource") as PerformanceResourceTiming[],location.origin,page?0:start,end))
      if(reading){activated.current=true;showStartup(reading)}
    }
    const fallback=()=>{if(alive)fail(true)}
    import("./renderer").then(({studio})=>{
      if(!alive||!surface.current)return
      stage=studio(surface.current,fallback,()=>{if(alive)lag(true)},drew);connect(stage)
    }).catch(fallback)
    return ()=>{alive=false;stage?.dispose();connect(undefined)}
  },[real])
  useEffect(()=>{
    if(!real||!display||!textures||textures.body!==body||textures.pixels!==pixels||items.some(p=>!textures.ids.has(p.id))||portrait&&!material)return
    const maps=new Map(textures.map)
    if(material)maps.set("portrait",material)
    try{display.outfit(body,maps,continuous,backPanel,tier,form)}catch{fail(true)}
  },[body,display,real,textures,items,portrait,material,continuous,backPanel,tier,pixels,form])
  useEffect(()=>{
    if(real)display?.update({inspection,auto:mode==="Auto",angle,pose,playing:moving,zoom:detail,lower:lower&&!grooming,feet:zone==="Shoes"&&!grooming,headshot,reduced:!!shape||reduced})
  },[real,display,mode,angle,pose,moving,detail,lower,zone,inspection,reduced,!!shape,headshot,grooming])
  const width=close?960:600,height=close?1024:1320
  const buffer=useRef<{image:ImageData;z:Float32Array}|undefined>(undefined)
  useEffect(()=>{
    if(!active||!textures||textures.body!==body||items.some(p=>!textures.ids.has(p.id)))return
    const tick=requestAnimationFrame(()=>{
      const ctx=canvas.current?.getContext("2d")
      if(!ctx)return
      if(buffer.current?.image.width!==width)buffer.current={image:ctx.createImageData(width,height),z:new Float32Array(width*height)}
      const {image,z}=buffer.current
      const maps=new Map(textures.map)
      if(material)maps.set("portrait",material)
      renderTurn(body,angle,maps,image,z,close?171:660,backPanel,plain)
      ctx.putImageData(image,0,0)
      ctx.canvas.dataset.ready="true"
    })
    return ()=>cancelAnimationFrame(tick)
  },[body,angle,textures,active,material,close,width,height,items,backPanel,plain])
  const label=angle===0?"Front":angle===180?"Back":angle===90||angle===270?"Side":angle+"°"
  return <div className={"scene"+(real&&!shape?" rotatable":"")+(active||real?" turned":"")+(real?" in-3d":"")+(close||real&&detail?" close-up":"")+(real&&detail&&lower&&!grooming?zone==="Shoes"?" legs-view shoe-view":" legs-view":"")+(grooming?" in-grooming":"")} ref={node}>
    <div className="turn-area" onPointerDown={e=>{
      if(shape||!real||measuring||!e.isPrimary||e.button!==0)return
      e.currentTarget.setPointerCapture(e.pointerId)
      drag.current={x:e.clientX,angle,id:e.pointerId}
    }} onPointerMove={e=>{
      const f=drag.current
      if(real&&!shape&&f&&f.id===e.pointerId){
        const delta=e.clientX-f.x
        turn(Math.abs(delta)<3?f.angle:f.angle+delta*360/Math.max(200,e.currentTarget.clientWidth))
      }
    }} onPointerUp={finishDrag} onPointerCancel={finishDrag} onLostPointerCapture={finishDrag}>
      {children}
      {real&&<canvas ref={surface} className="turn-body" role="img" aria-label={(measuring?"Testing rotation":label)+(headshot?grooming?" · Hair and face":" · Head":detail?(inspection?" · "+inspection:zone==="Shoes"?" · Shoes":lower?" · Lower body":" · Upper body"):"")+" · "+pose+" 3D view of "+items.map(p=>p.name).join(", ")}/>}
      {active&&<canvas className="turn-body" width={width} height={height} ref={canvas} role="img" aria-label={label+" view of "+items.map(p=>p.name).join(", ")}/>}
    </div>
    {enabled&&shape&&<ShapeHandles control={shape} profile={profile} woman={section==="Women"} three={real}/>}
    {measuring&&sample&&"remaining" in sample&&<div className="rotation-test">
      <span><Gauge size={16}/> {sample.remaining}s</span>
      <progress value={30-sample.remaining} max={30} aria-label="Testing 3D rotation"/>
      <button type="button" autoFocus onClick={cancelTest}>Stop test</button>
    </div>}
    {enabled&&!shape&&!measuring&&<>
      {mobileView&&<>
        <button className="phone-view stage-chip" type="button" ref={viewTrigger} aria-haspopup="dialog" aria-expanded={viewOpen} aria-label="View options" onClick={()=>{configure(false);showView(true)}}><SlidersHorizontal size={16}/>{real?"3D":"2D"} view</button>
        {!close&&<button type="button" className="phone-turn stage-chip" aria-label={angle?"Turn to front":"Turn to back"} onClick={()=>turn(angle?0:180)}><RotateCw size={16}/>{angle?"Front":"Back"}</button>}
        {viewOpen&&<Modal title="View options" close={()=>showView(false)}>
          <div className="phone-sheet">
            <h2>View options</h2>
            {real&&<p>Drag the avatar to turn it.</p>}
            <div className="option-grid" role="group" aria-label="Model and clothes">
              <div className="sheet-switch">{[true,false].map(d=><button key={String(d)} aria-pressed={real===d} onClick={()=>pickView(()=>{
                if(d&&broken){fail(false);retryScene(n=>n+1)}
                zoom(false);useThree(d);enlarge(false);turn(0);settings(false)
              })}>{d?"3D":"2D"}</button>)}</div>
              <div className="sheet-switch">{(["Illustrated","Item photos"] as const).map(mode=><button key={mode} aria-pressed={mobileView.mode===mode} onClick={()=>pickView(()=>mobileView.change(mode))}>{mode}</button>)}</div>
            </div>
            <LayoutPicker {...mobileView.split} choose={layout=>pickView(()=>mobileView.split.choose(layout))}/>
            {real&&<>
              <h3>Zoom</h3>
              <div className="sheet-switch zoom-zones">{["Full","Head","Tops","Waist","Legs","Shoes","Left cuff","Right cuff"].map(z=><button key={z} aria-pressed={detail?zone===z:z==="Full"} onClick={()=>pickView(()=>{lookAt(z==="Full"?"Tops":z);enlarge(z!=="Full")})}>{z}</button>)}</div>
              <h3>Angle</h3>
              <div className="sheet-switch">{[0,90,180,270].map((n,i)=><button key={n} aria-pressed={angle===n} onClick={()=>pickView(()=>turn(n))}>{["Front","Side","Back","Other side"][i]}</button>)}</div>
              <label className="sheet-line"><PersonStanding/>Pose<select aria-label="Choose pose" value={pose} onChange={e=>pickView(()=>setPose(e.target.value as Pose))}>
                {poses.map(p=><option key={p}>{p}</option>)}
              </select></label>
              {pose==="Walk"&&!moving&&<p className="hint">Walk is paused. Choose Play motion to start.</p>}
              <button className="sheet-line" onClick={()=>pickView(()=>play(!moving))}>{moving?<Pause/>:<Play/>}{moving?"Pause motion":"Play motion"}</button>
            </>}
            {!real&&material&&<button className="sheet-line" onClick={()=>pickView(()=>{turn(0);zoom(!close)})}><ScanFace/>{close?"Full body":"Face"}</button>}
            {garment&&!close&&<button className="sheet-line" onClick={()=>{showView(false);turn(180);requestAnimationFrame(()=>settings(true))}}><Rotate3d/>Back detail<ChevronRight/></button>}
            {real&&<button className="sheet-line" onClick={()=>{showView(false);requestAnimationFrame(()=>configure(true))}}><Settings2/>Graphics settings<ChevronRight/></button>}
          </div>
        </Modal>}
      </>}
      {!close&&!editingFace&&<div className="rig-toggle">
        {broken?<div role="status" className="rig-failure"><span>3D unavailable · 2D on</span><button type="button" onClick={()=>{retryScene(n=>n+1);fail(false);useThree(true);configure(false);turn(0)}}>Retry 3D</button></div>:
        <button type="button" aria-pressed={real} onClick={()=>{useThree(!three);settings(false);turn(0)}} title="Switch between the 3D model and classic view"><Box size={16}/>{real?"3D":"2D"}</button>}
        {real&&<button type="button" className="quality-trigger" ref={toggle} aria-label="Graphics settings" aria-expanded={graphics} title={"Graphics · "+mode} onClick={()=>{settings(false);configure(!graphics)}}><Settings2 size={17}/></button>}
      </div>}
      {real&&<>
        {graphics&&<GraphicsPanel sheet={sheet} close={dismiss}><div ref={popup} className="quality-panel" role="group" aria-label="Graphics quality">
          {!sheet&&<div className="graphics-title"><strong>Graphics</strong><button type="button" aria-label="Close graphics" onClick={dismiss}><X size={17}/></button></div>}
          {fromTestLink&&!sample&&<p className="trial-entry">Compare the same outfit in Auto and Performance. Results stay in this tab.</p>}
          {sample&&"interrupted" in sample&&<p role="status">Test stopped. {sample.interrupted}</p>}
          {score&&<section className="rotation-score" role="status">
            <small>Last test · {runs[0]?.mode} · {runs[0]?.pieces} pieces</small>
            <strong>{score.median} FPS median</strong>
            <p>{score.average} average · 95% of frame intervals within {score.p95} ms</p>
            <p>{verdict(score)}</p>
            <details className="rotation-stats">
            <summary>Frame details</summary>
            <p>{score.frames} frames in {(score.elapsed/1000).toFixed(1)}s · {score.width} × {score.height} · {score.software?"Software":"WebGL"} · {score.tier}</p>
            {!!score.adaptiveFrames&&<p>Auto used the smaller render size shown above for {score.adaptiveFrames} frames. The still view is back at full detail.</p>}
            {score.meanWork!==undefined&&<p>{score.meanWork} ms per draw on average</p>}
            </details>
            {runs.length>1&&<p className="trial-change">{comparison(runs)}</p>}
            {score.median<30&&<button type="button" className="fallback-flat" onClick={()=>{settings(false);configure(false);useThree(false);turn(0)}}>Switch to 2D</button>}
          </section>}
          {startup&&!draft&&!reviewBody&&!grooming&&<details className="test-history load-measurement">
            <summary>First 3D draw · {elapsed(startup.first)}</summary>
            <p>{startupText(startup)}</p>
            <p>Time ends when the renderer submits the frame. Asset totals cover same-site scripts, styles, fonts, images and models. Your browser may reuse files or omit some sizes.</p>
            {startup.page!==undefined&&<p>For a fresh test at 15 Mbps, aim for a first draw within 5 seconds of opening the page and up to 5 MB of initial assets. This test does not set your connection speed.</p>}
          </details>}
          <TestHistory startup={startup} runs={runs} clear={()=>{remember([]);tell(undefined)}}/>
          {!draft&&!grooming&&!reviewBody&&<button type="button" className="measure-action" onClick={measure} disabled={!readyToTest} aria-label="Test rotation for 30 seconds">
            <Gauge size={18}/><span>Test {display?.software?"rotation":mode} · 30s<small>{readyToTest?"One automatic turn. Keep this tab open.":"Preparing the avatar…"}</small></span>
          </button>}
          {modes.map(value=>{
            const Icon=value==="Auto"?MonitorSmartphone:value==="Performance"?Zap:Sparkles
            const sub=value==="Auto"?(tierFor("Auto",economy||slow,!!display?.software)==="balanced"?"Balanced · rests when idle":"Lighter on this device"):
              value==="Performance"?"Less detail · motion off":display?.software?"Requires WebGL":"Sharper textures and folds"
            return <button type="button" key={value} aria-label={value} aria-pressed={(display?.software&&mode==="High quality"?"Performance":mode)===value} disabled={value==="High quality"&&display?.software} onClick={()=>choose(value)}>
              <Icon size={18}/><span>{value}<small>{sub}</small></span>{mode===value&&<Check size={17}/>}
            </button>
          })}
          {mode==="Auto"&&!display?.software&&<p>Auto can lower resolution during a slow turn. Stop to see full detail.</p>}
          {form&&<button type="button" aria-pressed={sculpted} onClick={()=>{selectModel(v=>!v);dismiss()}}>
            <PersonStanding size={18}/><span>Detailed avatar<small>{sculpted?"Switch to the basic model":"Use sculpted details"}</small></span>{sculpted&&<Check size={17}/>}
          </button>}
          {display?.software&&<p>Software mode. Turns use a smaller image. {mode==="Auto"&&"Auto can reduce it further if rotation slows down. "}Full detail returns when you stop.</p>}
        </div></GraphicsPanel>}
        <div className="rig-buttons">
          {!reviewBody&&<button type="button" title={moving?"Pause motion":"Play motion"} aria-label={moving?"Pause motion":pose==="Walk"?"Play walk":"Play motion"} onClick={()=>play(!moving)}>{moving?<Pause size={17}/>:<Play size={17}/>}</button>}
          <button type="button" title={detail?"Full body":"Closer view"} aria-label={detail?"Full body":"Closer view"} onClick={()=>{if(grooming)frameHair(!hairZoom);else if(reviewBody)focusBody(!bodyZoom);else{lookAt("Tops");enlarge(!detail)}}}>{detail?<ZoomOut size={18}/>:<ZoomIn size={18}/>}</button>
          {detail&&!grooming&&!reviewBody&&<select className="fit-zoom" value={zone} onChange={e=>lookAt(e.target.value)} aria-label="Zoom area" title="Choose a close-up">
            <option>Head</option><option>Tops</option><option>Waist</option><option>Legs</option><option>Shoes</option><option>Left cuff</option><option>Right cuff</option>
          </select>}
        </div>
        {reviewBody?null:!grooming?<div className="rig-options">
          <button type="button" aria-label={"Change pose. Current pose "+pose} title="Change pose" onClick={()=>setPose(poses[(poses.indexOf(pose)+1)%poses.length])}><PersonStanding size={16}/>{pose}</button>
          {!draft&&garment&&!(detail&&zone==="Shoes")&&<button type="button" aria-label="Back detail" onClick={()=>{turn(180);settings(true)}}>Back detail</button>}
        </div>:<div className="rig-options"><button type="button" onClick={()=>turn(180)} aria-pressed={angle===180}>Back</button></div>}
      </>}
      {source&&!grooming&&!reviewBody&&!close&&<span className="view-source" role="status">{backLoading&&angle>=135&&angle<=225?"Loading back…":source}</span>}
      {!reviewBody&&!grooming&&!draft&&!real&&garment&&!close&&!editingFace&&<div className="rig-options"><button type="button" onClick={()=>{turn(180);settings(true)}}>Back detail</button></div>}
      {real&&assetFailed&&!form&&<button type="button" className="panel-retry" onClick={()=>{failAsset(false);repeat(n=>n+1)}}>Basic model · Retry detail</button>}
      {backFailed&&!close&&<button type="button" className="panel-retry" onClick={()=>retryBack(n=>n+1)}>Back unavailable · Retry</button>}
      {options&&garment&&<BackDialog key={garment.id} room busy={busy} demo={demo} initial={edit} piece={garment} body={body} maps={textures?.map}
        close={()=>settings(false)} apply={async next=>{
          if(garment.sample)preview(before=>({...before,[garment.id]:next}))
          else if(!saveBack||!await saveBack(garment,next))return
          settings(false);turn(180)
        }}/>}
      {real&&reviewBody?<div className="view-turn body-angles" role="group" aria-label="Avatar view">
        <button type="button" aria-pressed={angle===0} onClick={()=>turn(0)}>Front</button>
        <button type="button" aria-pressed={angle===90||angle===270} onClick={()=>turn(angle===270?270:90)}>Side</button>
        <button type="button" aria-pressed={angle===180} onClick={()=>turn(180)}>Back</button>
      </div>:real?<><button type="button" className="turn-step prev" title="Turn left 45°" aria-label="Rotate avatar left" onClick={()=>turn(angle-45)}><RotateCcw size={18}/></button>
      <button type="button" className="turn-step next" title="Turn right 45°" aria-label="Rotate avatar right" onClick={()=>turn(angle+45)}><RotateCw size={18}/></button>
      <div className="view-turn">
        <button type="button" onClick={()=>{turn(angle?0:90);settings(false)}} title={angle?"Return to front":"See side view"}>{angle?"Front":"360°"}</button>
        {angle!==0&&<>{!grooming&&<button type="button" onClick={()=>turn(180)} aria-pressed={angle===180}>Back</button>}<output>{angle}°</output></>}
      </div></>:!close&&<div className="view-turn flat-views" role="group" aria-label="2D views">
        <button type="button" onClick={()=>{turn(0);settings(false)}} aria-pressed={angle===0}>Front</button>
        <button type="button" onClick={()=>turn(180)} aria-pressed={angle===180}>Back</button>
      </div>}
      {!grooming&&!real&&material?<button type="button" className="portrait-zoom" aria-pressed={close} onClick={()=>{turn(0);zoom(!close)}}>{close?"Full body":"Face"}</button>:null}
    </>}
  </div>
}
