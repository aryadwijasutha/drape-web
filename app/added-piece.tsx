import {Check,Sparkles,X} from "lucide-react"
import {PieceImage} from "./ui"
import {afterAdd} from "./after-add"
import type {Piece} from "./catalog"

export function RecentlyAdded({piece,owned,samples,find,dismiss,busy}:{
  piece:Piece;owned:Piece[];samples:Piece[];find:(mix:boolean)=>void;dismiss:()=>void;busy:boolean
}){
  const action=afterAdd(piece,owned,samples)
  if(!action)return null
  return <aside className="new-piece" aria-label="New wardrobe item">
    <span className="tiny"><PieceImage p={piece}/></span>
    <div className="new-piece-copy" role="status"><small><Check size={14} aria-hidden/> Added to wardrobe</small><strong title={piece.name}>{piece.name}</strong></div>
    <div className="new-piece-actions">
      {action.missing?<><span className="next-garment">Add {action.missing} to complete this look.</span>
        {action.canMix&&<button type="button" disabled={busy} className="btn primary" onClick={()=>find(true)}>Style with samples</button>}</>:
        <button type="button" disabled={busy} className="btn primary" onClick={()=>find(false)}><Sparkles size={16}/>Find looks</button>}
    </div>
    <button type="button" className="icon" onClick={dismiss} aria-label="Dismiss new item"><X size={18}/></button>
  </aside>
}
