"use client"
import {useArt} from "./art"
import {compareFabric,useFabricSource} from "./fabric"
import {PreviewOnAvatar} from "./fit-stage"
import {useContext,useEffect,useMemo,useRef,useState} from "react"
import {PersonStanding,ZoomIn,ZoomOut} from "lucide-react"
import {detailWindow,type DetailWindow} from "./detail-window"
import type {Piece,Section} from "./catalog"
import type {Profile,Styling} from "./closet"
import {skins,hairs} from "./figure"
import {letters,sizeLabel} from "./sizing"
import {shoeLabel} from "./shoe-size"
import {accessoryFit} from "./accessory-size"
import type {TrialDimensions} from "./try-on"
import {difference,silhouettes,tryPiece} from "./try-on"
import {fabricNames,type FabricFamily} from "./cloth-response"
import {bestDrawing,type Angle,type Direction} from "./view-choice"
type Drawing={images:ImageData[];detail?:DetailWindow;area:number}
type Pair={fromFabric?:FabricFamily;toFabric?:FabricFamily;example?:"Side"|"Auto";measured?:{base:TrialDimensions;label:string;a:string;b:string};dimensions?:TrialDimensions;shoeSide?:boolean;chosen:Piece;outfit:Piece[];profile:Profile;section:Section;styling?:Styling;reference:string;size:string;cut?:Piece["fit"];choose:(label:string)=>void}
export function FitPair({fromFabric,toFabric,example,chosen,profile,outfit,styling,section,size,cut,reference,choose,measured,dimensions,shoeSide}:Pair){
  const onAvatar=useContext(PreviewOnAvatar)
  const shoe=chosen.group==="Shoes"
  const detail=chosen.group==="Accessories"?accessoryFit(chosen.kind,chosen.garment):undefined
  const item=useArt(chosen,false)
  const cloth=useFabricSource(shoe||chosen.group==="Accessories"?undefined:item?.src)
  const left=useRef<HTMLCanvasElement>(null),right=useRef<HTMLCanvasElement>(null),overlay=useRef<HTMLCanvasElement>(null)
  const [view,turn]=useState<Direction>(example??(shoeSide?"Side":"Front"))
  useEffect(()=>{if(shoeSide!==undefined)turn(shoeSide?"Side":"Front")},[shoeSide,dimensions])
  const [compare,showDifference]=useState(false)
  const [state,show]=useState<"busy"|"failed"|"ready">("busy")
  const [zoom,focus]=useState(false)
  const [selected,display]=useState<{angle:Angle;drawing:Drawing}>()
  const drawing=selected?.drawing, angle=selected?.angle
  const changed=!!drawing?.detail
  const focused=zoom&&changed
  const [retry,again]=useState(0)
  const baseline=cut?(silhouettes.find(c=>c===reference)??chosen.fit):undefined
  // At most three views of this pair. Never reuse another avatar, garment
  // or fit's comparison. No data is stored when the panel closes.
  const {cache,sample}=useMemo(()=>({cache:new Map<Angle,Drawing>(),sample:cloth?compareFabric(cloth):undefined}),[cloth,dimensions,measured,size,reference,cut,baseline,chosen,outfit,profile,section,styling,retry,fromFabric,toFabric])
  useEffect(()=>{
    let canceled=false
    show("busy")
    const tick=setTimeout(async()=>{
      try{
        const [{study},form]=await Promise.all([import("./size-study"),import("./sculpt").then(m=>m.loadForm()).catch(()=>undefined)])
        if(canceled)return
        const result=await bestDrawing(view,cache,angle=>{
          const back=angle==="Side"?"side":angle==="Back"
          const draw=(label:string|TrialDimensions,style?:Piece["fit"],family?:FabricFamily)=>study(family?{...chosen,fabricFamily:family}:chosen,label,outfit,profile,section,styling??{},back,skins[profile.skin],hairs[profile.hair],form,style,sample)
          const first=draw(measured?.base??(cut?size:reference),baseline,fromFabric),next=draw(dimensions??size,cut,toFabric)
          const delta=difference(first,next)
          const images=[first,next,delta].map(image=>new ImageData(image.data,image.width,image.height))
          return {images,detail:detailWindow(first,next),area:delta.added+delta.removed}
        },()=>canceled,()=>new Promise<void>(done=>setTimeout(done,16)))
        if(!result||canceled)return
        display(result)
        if(!result.drawing.detail)focus(false)
        show("ready")
      }catch{if(!canceled)show("failed")}
    },view==="Auto"&&measured?240:60)
    return ()=>{canceled=true;clearTimeout(tick)}
  },[dimensions,measured,size,reference,cut,baseline,chosen,outfit,profile,section,styling,view,cache,sample,fromFabric,toFabric])
  // Magnification reuses the three finished rasters, including on slow
  // devices. Toggling the view does not build another rig or load textures.
  useEffect(()=>{
    if(state!=="ready"||!drawing)return
    const crop=focused?drawing.detail:undefined
    try{
      const refs=[left,right,overlay]
      drawing.images.forEach((image,i)=>{
        const canvas=refs[i].current,ctx=canvas?.getContext("2d")
        if(!canvas||!ctx)throw Error("No canvas")
        canvas.width=crop?.width??image.width
        canvas.height=crop?.height??image.height
        ctx.putImageData(image,-(crop?.x??0),-(crop?.y??0))
      })
    }catch{show("failed")}
  },[drawing,state,focused])
  const original="Original"+(chosen.size?" · "+sizeLabel(chosen.size):"")
  const a=fromFabric?fabricNames[fromFabric]:measured?measured.a:detail?(detail.cm?detail.cm+" cm":"Original"):shoe?(chosen.garment?shoeLabel(chosen.garment):"Original"):baseline||reference||original
  const b=toFabric?fabricNames[toFabric]:measured?measured.b:detail?dimensions?.[detail.key]+" cm":shoe?shoeLabel({...chosen.garment,...dimensions}):cut||size
  return <div className="fit-pair">
    <div className="pair-head">
      {toFabric?<strong>Fabric comparison</strong>:measured?<strong>{measured.label}</strong>:detail?<strong>{detail.label}</strong>:shoe?<strong>Insole comparison</strong>:<label>Compare with <select aria-label="Compare with" value={reference} onChange={e=>choose(e.currentTarget.value)}>
        {!cut&&<option value="">{original}</option>}{(cut?silhouettes:letters).map(s=><option key={s}>{s}</option>)}
      </select></label>}
      <div className="segments" role="group" aria-label="Comparison view">
        <button type="button" aria-pressed={view==="Front"} onClick={()=>turn("Front")}>Front</button>
        {!detail&&!shoe&&<button type="button" aria-pressed={view==="Side"} onClick={()=>turn("Side")}>Side</button>}
        <button type="button" aria-pressed={view===(shoe?"Side":"Back")} onClick={()=>turn(shoe?"Side":"Back")}>{detail?"Angle":shoe?"Side":"Back"}</button>
        {!detail&&!shoe&&<button type="button" aria-pressed={view==="Auto"} title="Find the view with the biggest visible change" onClick={()=>turn("Auto")}>Auto</button>}
      </div>
    </div>
    {state==="failed"?<p className="warning" role="alert">Couldn’t draw the comparison. Your main preview still works. <button className="text" onClick={()=>{show("busy");again(n=>n+1)}}>Retry</button></p>:<>
      <div className={"pair-images"+(compare?" coverage":"")} aria-busy={state==="busy"}>
        <div hidden={compare}><canvas ref={left} aria-label={chosen.name+" · "+a} role="img"/><b>{a}</b></div>
        <div hidden={compare}><canvas ref={right} aria-label={chosen.name+" · "+b} role="img"/><b>{b}</b></div>
        <div hidden={!compare}><canvas ref={overlay} aria-label={"Visible coverage of "+chosen.name+" · "+a+" versus "+b} role="img"/>
          <b className="delta-key"><span>{a} only</span><span>{b} only</span></b>
        </div>
        {state==="busy"&&<span role="status">{view==="Auto"?"Comparing three views…":"Drawing both options…"}</span>}
      </div>
      <div className="pair-actions">
        <div className="segments" role="group" aria-label="Compare outlines">
          <button aria-pressed={!compare} onClick={()=>showDifference(false)}>Side by side</button>
          <button aria-pressed={compare} onClick={()=>showDifference(true)}>Show changes</button>
        </div>
        <button className="pair-detail" type="button" aria-label="Zoom to changes" title={focused?"Show whole piece":"Zoom to changes"} aria-pressed={focused} disabled={!changed||state!=="ready"}
          onClick={()=>focus(v=>!v)}>{focused?<ZoomOut size={17}/>:<ZoomIn size={17}/>}<span>{focused?"Full view":"Detail"}</span></button>
      </div>
      {onAvatar&&<button className="text pair-live" type="button" disabled={state!=="ready"||!drawing} onClick={e=>{
        if(!drawing)return
        const left=fromFabric?{...chosen,fabricFamily:fromFabric}:tryPiece(chosen,measured?.base??(cut?size:reference),baseline)
        const right=toFabric?{...chosen,fabricFamily:toFabric}:tryPiece(chosen,dimensions??size,cut)
        onAvatar({base:chosen,left,right,labels:[a,b],images:drawing.images,back:e.currentTarget})
      }}><PersonStanding size={19}/>Compare on avatar</button>}
      <p className="hint" role="status">{state==="ready"&&view==="Auto"&&changed?"Auto chose "+angle+" for the largest change in outline. ":""}{focused?"2.5× detail around a visible difference. ":""}{state==="ready"&&!changed?toFabric?"The outlines match. Check the folds side by side. ":view==="Auto"?"The outlines match in all three views. Try a different size or cut. ":"The visible outlines match. Try another option or view. ":compare?"Color shows where only one version covers the avatar. Gray shows shared coverage and the rest of the outfit. ":"Same body and pose. Covering layers are hidden. "}{detail?"":shoe?angle==="Side"?"Compare length from the side.":"Compare width from the front.":angle==="Side"?"Side shows estimated depth.":angle==="Back"?"Back shapes are estimated.":""}</p>
    </>}
  </div>
}
