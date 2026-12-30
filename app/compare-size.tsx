"use client"
import {useEffect,useRef,useState} from "react"
import {KeepTrial,type SaveTrial} from "./keep-trial"
import {trialSave} from "./trial-save"
import {GarmentOptions} from "./compare-cm"
import {measurementPlans} from "./garment-study"
import {ShoeOptions} from "./compare-shoe"
import type {TrialDimensions} from "./try-on"
import {AccessoryOptions} from "./compare-accessory"
import {fabricFor,fabricFamilies,fabricNames,type FabricFamily} from "./cloth-response"
import {FitPair} from "./fit-pair"
import {Check,ChevronDown,RotateCcw} from "lucide-react"
import type {Piece,Section} from "./catalog"
import type {Profile,Styling} from "./closet"
import {fitBasis,letters,sizeLabel,sizeReference} from "./sizing"
import {silhouettes} from "./try-on"
import {PieceImage} from "./ui"

export function SizePanel({save,example,fabric,pieces,visible,favorites,profile,chosen,select,size,dimensions,cut,change,done,edit,outfit,styling,section}:{
  example?:"Side"|"Auto"|"Fabric"|"Cm";fabric?:FabricFamily;pieces:Piece[];visible:Piece[];favorites:string[];profile:Profile;chosen?:Piece;select:(id:string)=>void;size:string;dimensions?:TrialDimensions;cut?:Piece["fit"];change:(v:string|TrialDimensions,fit?:Piece["fit"],family?:FabricFamily)=>void
  save?:SaveTrial;done:()=>void;edit?:()=>void;outfit:Piece[];section:Section;styling?:Styling
}){
  const [reference,choose]=useState(example==="Side"||example==="Auto"?"S":"")
  const [leftFabric,setLeft]=useState<FabricFamily>()
  const [cm,measure]=useState(example==="Cm"&&!!dimensions)
  const panel=useRef<HTMLDivElement>(null)
  // A checkpoint link opens a ready-made pair. Only position this first
  // comparison. Later edits must not move the user's scroll or focus.
  useEffect(()=>{
    if(!example)return
    let frame=requestAnimationFrame(()=>{frame=requestAnimationFrame(()=>{
      const root=panel.current,container=root?.closest<HTMLElement>(".room-panel")
      if(!root||!container)return
      const phone=matchMedia("(max-width:690px)").matches
      const stage=container.previousElementSibling
      const pinned=phone&&stage&&getComputedStyle(stage).position==="sticky"?stage.getBoundingClientRect().height:0
      const available=phone?innerHeight-pinned:container.clientHeight
      const bottom=root.querySelector(".pair-actions")?.getBoundingClientRect().bottom
      if(!bottom)return
      // Align a complete control row. Centering on the images alone can
      // cut the size switcher in half on both laptops and small phones.
      const rows=root.querySelectorAll(".size-pieces,.try-heading,.try-grid,.pair-head label,.pair-head .segments")
      const starts=Array.from(rows,node=>node.getBoundingClientRect().top)
      const fields=example==="Cm"?root.querySelector(".cm-pair")?.getBoundingClientRect().top:undefined
      const top=fields??starts.find(y=>bottom-y+84<=available)??starts.at(-1)
      if(top===undefined)return
      if(phone)window.scrollBy({top:top-pinned-10,behavior:"instant"})
      else container.scrollTop+=top-container.getBoundingClientRect().top-8
    })})
    return ()=>cancelAnimationFrame(frame)
  },[example])
  if(!chosen)return <p>Wear an item to compare sizes.</p>
  const request=save&&trialSave(chosen,dimensions,fabric)
  const plans=measurementPlans(chosen,profile,section,outfit,styling)
  const base=sizeReference(chosen,profile,profile.measurements)
  const label=sizeLabel(chosen.size)
  const fixed=size||(letters.includes(label)?label:base.base)
  const switchCut=()=>{
    if(cut)return
    measure(false)
    choose(chosen.fit)
    change(fixed,chosen.fit==="Oversized"?"Slim":"Oversized")
  }
  const originalFabric=fabricFor(chosen.kind,chosen.fabricFamily)
  const left=leftFabric??originalFabric
  function tryMaterial(){
    if(fabric)return
    measure(false);choose("");setLeft(undefined)
    change("",undefined,originalFabric==="tailored"?"knit":"tailored")
  }
  function fabricPicker(prompt:string,current:FabricFamily,onChange:(value:FabricFamily)=>void){
    return <label className="field">{prompt}
      <span className="select"><select aria-label={prompt+" fabric"} value={current} onChange={e=>onChange(e.currentTarget.value as FabricFamily)}>
        {fabricFamilies.map(v=><option key={v} value={v}>{fabricNames[v]}</option>)}
      </select><ChevronDown size={16}/></span>
    </label>
  }
  const step=letters.indexOf(size)-letters.indexOf(base.base)
  const status=step<0?"Closer cut":step>0?"Roomier cut":"Reference size"
  return <div className="fitting-options" ref={panel}>
    <div className="size-pieces" role="group" aria-label="Piece to try">
      {pieces.map(p=><button key={p.id} aria-label={p.name} title={p.name} aria-pressed={p.id===chosen.id} onClick={()=>{if(p.id!==chosen.id)select(p.id)}}>
        <span aria-hidden="true"><PieceImage p={p}/></span><b>{p.name}</b>
      </button>)}
    </div>
    {chosen.group==="Accessories"?<AccessoryOptions chosen={chosen} profile={profile} outfit={outfit} section={section} styling={styling} trial={dimensions} change={change}/>:chosen.group==="Shoes"?<ShoeOptions chosen={chosen} profile={profile} outfit={outfit} section={section} styling={styling} trial={dimensions} change={change} edit={edit}/>:<>
    <div className="try-heading">
      <div className="segments size-tabs" role="group" aria-label="Compare by">
        <button aria-pressed={!cut&&!cm&&!fabric} onClick={()=>{if(cut||cm||fabric){measure(false);choose("");change(size)}}}>Size</button>
        <button aria-pressed={!!cut} onClick={switchCut}>Cut</button>
        {plans.length>0&&<button aria-pressed={cm} onClick={()=>{
          if(!cm){choose("");measure(true);change({[plans[0].key]:plans[0].example})}
        }}>cm</button>}
        <button type="button" aria-pressed={!!fabric} onClick={tryMaterial}>Fabric</button>
      </div>
      <button className="text" onClick={()=>{measure(false);choose("");change("")}} disabled={!size&&!cm&&!fabric}><RotateCcw size={15}/>Original{label?" · "+label:""}</button>
    </div>
    {fabric?<>
      <div className="material-compare">
        {fabricPicker("Compare with",left,setLeft)}
        {fabricPicker("On avatar",fabric,v=>change("",undefined,v))}
      </div>
      <FitPair chosen={chosen} profile={profile} section={section} outfit={outfit} styling={styling} size="" reference="" choose={()=>{}}
        fromFabric={left} toFabric={fabric} example={section==="Women"&&chosen.group!=="Bottoms"?"Side":"Auto"}/>
      <p className="hint">{chosen.fabricFamily?"Saved fabric":"Estimated fabric"} · {fabricNames[originalFabric]}. Both options use the original measurements and cut. The right option stays temporary until you save it.{chosen.sample?" Samples cannot be changed.":""}</p>
    </>:cm&&plans.length?<GarmentOptions visible={visible} favorites={favorites} chosen={chosen} profile={profile} section={section} outfit={outfit} styling={styling}
      plans={plans} change={change} edit={edit}/>:<>
    {cut?<div className="cut-controls">
      <label>Keep size <select aria-label="Size for both cuts" value={size} onChange={e=>change(e.currentTarget.value,cut)}>{letters.map(s=><option key={s}>{s}</option>)}</select></label>
      <div className="try-grid cut-grid" role="group" aria-label="Preview a cut">
        {silhouettes.map(s=><button key={s} aria-pressed={cut===s} onClick={()=>change(size,s)}>{s}</button>)}
      </div>
    </div>:<div className="try-grid" role="group" aria-label="Preview a size">
      {letters.map(s=><button key={s} aria-pressed={size===s} onClick={()=>change(s)}>{s}</button>)}
    </div>}
    {!size?<button className="btn outline pair-demo" type="button" onClick={()=>{choose("S");change("XXL")}}>Compare S and XXL</button>:
      <FitPair example={example==="Side"||example==="Auto"?example:undefined} chosen={chosen} profile={profile} section={section} outfit={outfit} styling={styling} size={size} cut={cut} reference={reference} choose={choose}/>}
    <div className="try-result" role="status">
      <b>{cut?size+" · "+reference+" vs "+cut:!size?chosen.name:size+" · "+status}</b>
      <p>{cut?"Both cuts use "+size+" on the same avatar. The size reference is "+base.source+".":size?"Compared with "+base.source+". "+(base.assumed?(edit?"Set a usual size in Measurements for a personal reference.":"The sample uses M as its reference."):"The avatar’s body stays the same."):
        fitBasis(chosen,profile,profile.measurements)||"No size recorded. Select a size to preview its shape."}</p>
    </div>
    {edit&&<button className="text" onClick={edit}>Edit usual sizes</button>}
    <p className="hint">Temporary preview. {cut?"Cuts use a standard pattern at the selected size. ":"The cut stays "+chosen.fit+". "}{chosen.garment?"Saved measurements are set aside. ":""} Closing restores the original. Actual fit varies by brand and fabric.</p>
    </>}
    </>}
    {save&&request&&<KeepTrial key={JSON.stringify(request)} save={save} piece={chosen} request={request}/>}
    <button className="btn dark" onClick={done}><Check size={16}/>Done</button>
  </div>
}
