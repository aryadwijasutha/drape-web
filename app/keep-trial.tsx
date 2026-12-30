"use client"
import {useContext,useState} from "react"
import {ArrowRight,Bookmark} from "lucide-react"
import {Modal,PieceImage} from "./ui"
import {SaveContext} from "./feedback-ui"
import {dimensionsCm} from "./sizing"
import type {Piece} from "./catalog"
import {fabricNames,fabricFor} from "./cloth-response"
import {accessoryFit} from "./accessory-size"
import type {TrialSave} from "./trial-save"

export type SaveTrial=(request:TrialSave)=>Promise<boolean>
export function KeepTrial({piece,request,save}:{piece:Piece;request:TrialSave;save:SaveTrial}){
  const [open,review]=useState(false)
  const {busy}=useContext(SaveContext)
  const fabric=request.changes.some(c=>c.field==="fabricFamily")
  const spec=piece.group==="Accessories"?accessoryFit(piece.kind,piece.garment):undefined
  return <>
    <button className="btn outline trial-keep" type="button" disabled={busy} onClick={()=>review(true)}>
      <Bookmark size={17}/>{fabric?"Review fabric change":"Review measurements"}
    </button>
    {open&&<Modal title="Save to item" close={()=>review(false)}>
      <div className="inset trial-save">
        <h2>Save to item?</h2>
        <div className="trial-identity"><span className="tiny"><PieceImage p={piece}/></span><strong>{piece.name}</strong></div>
        <p>{fabric?"Check that the fabric on the right matches your piece.":"Check the values on the right against your piece. Some previews start with example measurements."}</p>
        <div className="trial-lines">
          {request.changes.map(c=>{
            const label=c.field==="fabricFamily"?"Fabric behavior":c.field===spec?.key?spec.label:dimensionsCm[c.field]
            const before=c.field==="fabricFamily"?(c.from?fabricNames[c.from]:"Auto · "+fabricNames[fabricFor(piece.kind)]):c.from===null?"Not recorded":c.from+" cm"
            const after=c.field==="fabricFamily"?fabricNames[c.to]:c.to+" cm"
            return <div key={c.field}><strong>{label}</strong>
              <span>Saved<b>{before}</b></span><ArrowRight size={17} aria-hidden="true"/><span>New<b>{after}</b></span>
            </div>
          })}
        </div>
        <p>Only these details will change. Saved outfits using this item will show the update.</p>
        <div className="footer">
          <button type="button" className="btn outline" disabled={busy} onClick={()=>review(false)}>Cancel</button>
          <button type="button" className="btn primary" disabled={busy} onClick={async()=>{if(await save(request))review(false)}}>Save to item</button>
        </div>
      </div>
    </Modal>}
  </>
}
