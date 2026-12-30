"use client"
import {useEffect,useMemo,useRef,useState} from "react"
import {previewCopy,type Piece,type Section} from "./catalog"
import {defaults,dimensions,type Profile} from "./closet"
import {backLabel,supportsBack,type BackEdit} from "./back-panel"
import {Figure} from "./figure"
import {clothing} from "./fit"
import {fabricFor,fabricNames} from "./cloth-response"
import {releaseDraft} from "./fabric"
import {fitBasis,clothingSize} from "./sizing"
import {Turntable} from "./turntable"

export function DraftPreview({piece,profile,avatar,cutout,rear,start3D,invalid,returnToPhoto}:{
  piece:Piece;avatar:Section;profile?:Profile;cutout?:string;rear?:BackEdit;start3D:boolean;invalid:boolean;returnToPhoto:()=>void
}){
  const body=useMemo(()=>profile??defaults(avatar),[avatar,profile])
  const items=useMemo(()=>[previewCopy(piece,cutout)],[piece,cutout])
  const panel=useRef<HTMLDivElement>(null)
  const sized=clothingSize(piece)
  const pattern=clothing(piece,dimensions(body,avatar==="Women"),items)
  const template=!sized?piece.kind:pattern.bottom?pattern.pants?"Trouser legs":"Skirt":
    (pattern.collar?"Collared bodice":"Knit bodice")+(pattern.cuff?" and sleeves":"")+(pattern.one?(pattern.pants?" with trousers":" with skirt"):"")
  const basis=fitBasis(piece,body,body.measurements)
  const [mapped,status]=useState<"loading"|"ready"|"failed">("loading")
  useEffect(()=>{if(cutout)return ()=>releaseDraft(cutout)},[cutout])
  useEffect(()=>{
    if(!panel.current||!cutout||!sized)return
    const el=panel.current
    status("loading")
    const observer=new MutationObserver(check)
    const timer=setTimeout(()=>{if(!check())status("failed")},5500)
    function check(){
      if(!el.querySelector("g[data-fabric]"))return false
      status("ready");clearTimeout(timer);observer.disconnect()
      return true
    }
    observer.observe(el,{attributes:true,childList:true,subtree:true})
    check()
    return ()=>{clearTimeout(timer);observer.disconnect()}
  },[cutout,sized,piece.kind,piece.size,piece.fit,piece.fabricFamily,piece.color,piece.brand,JSON.stringify(piece.garment)])
  return <div className="draft-preview">
    <div className="studio" ref={panel}>
      <Turntable draft={{back:rear}} enabled profile={body} section={avatar} items={items} start3D={start3D} idleMotion={false}>
        <Figure profile={body} section={avatar} items={items} mode="Item photos"/>
      </Turntable>
    </div>
    <div className="draft-caption">
      <strong>{piece.kind}{sized?" · "+piece.fit+" · "+fabricNames[fabricFor(piece.kind,piece.fabricFamily)]:""}{piece.size?" · "+piece.size:""}</strong>
      <p className="hint" role="status">{invalid?"Check the measurement fields before using this preview.":sized?(basis||"Set a size or add measurements to refine the fit."):basis?basis:"This piece follows the avatar. Its size label is for reference."}</p>
      {!cutout||sized&&mapped==="failed"?<p className="review-warning" role="status">Basic shape only. <button type="button" className="text" onClick={returnToPhoto}>Check the cutout</button></p>:
        sized&&mapped==="loading"?<p role="status" className="hint">Fitting your cutout…</p>:null}
      <details>
        <summary>How this preview works</summary>
        <p><b>{template}.</b> {sized?"Your item type selects the pattern. Fit and sizing change its shape around your avatar.":piece.group==="Shoes"?"Insole length and width adjust the 3D pattern while the ankle stays in place.":"The item follows its mounting point on your avatar. A labeled dimension can change the 3D pattern."}</p>
        <p>{sized?"The cutout supplies front colors and prints. A different item type changes the shape.":"Some details are simplified."} {supportsBack(piece.group)?backLabel(piece,rear)+" · Use Back detail for a rear image.":"Side and rear details are estimated."}</p>
        <p>Blender made the reusable shapes. Your browser builds this preview from them. A photo can’t tell us how the fabric stretches or feels.</p>
      </details>
    </div>
  </div>
}
