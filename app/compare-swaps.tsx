"use client"
import {useMemo,useState} from "react"
import {ArrowLeftRight,Check,Columns2} from "lucide-react"
import type {Piece,Section} from "./catalog"
import type {MatchOption} from "./complete"
import type {Profile,Styling,View} from "./closet"
import {swapPreviews} from "./swap"
import {Figure} from "./figure"
import {Turntable} from "./turntable"
import {Modal,PieceImage} from "./ui"

type Props={
  original:Piece[];replace:string;options:MatchOption[];profile:Profile;section:Section
  styling?:Styling;mode:View;three?:boolean;disabled:boolean;apply:(index:number)=>void
}

// Render a single stage for every option, preserving the camera between
// switches. This local selection never writes to the outfit or undo history.
export function CompareSwaps({original,replace,options,profile,section,styling,mode,three,disabled,apply}:Props){
  const [index,inspect]=useState<number>()
  const views=useMemo(()=>swapPreviews(original,replace,options,styling),[original,replace,options,styling])
  const current=index===undefined?undefined:views[index]
  if(views.length<2)return null
  return <>
    <button className="swap-compare" type="button" aria-haspopup="dialog"
      onClick={()=>inspect(1)} disabled={disabled}><Columns2 size={17}/>Compare on avatar</button>
    {current&&<Modal wide title="Compare replacements" close={()=>inspect(undefined)}>
      <div className="swap-studio">
        <h2>Compare replacements</h2>
        <div className="draft-preview">
          <div className="studio">
            <Turntable enabled draft={{}} start3D={three} idleMotion={false}
              profile={profile} section={section} items={current.pieces} styling={current.styling}>
              <Figure section={section} profile={profile} items={current.pieces} mode={mode} styling={current.styling}/>
            </Turntable>
          </div>
        </div>
        <div className="swap-side">
          <div className="swap-picker" role="group" aria-label="Compare pieces">
            {views.map(({item,choice},i)=><button type="button" key={item.id}
              aria-label={choice===-1?"Original, "+item.name:"Preview "+item.name}
              aria-pressed={index===i} onClick={()=>inspect(i)}>
              <span><PieceImage p={item}/>{index===i&&<Check size={16}/>}</span>
              <b>{choice===-1?"Original":item.name}</b>
            </button>)}
          </div>
          <div className="swap-caption" role="status" aria-live="polite" aria-atomic="true">
            <strong>{current.item.name}</strong>
            <p>{current.choice===-1?"Your original outfit. Select another piece to compare it from this angle.":options[current.choice].reason}</p>
          </div>
          <div className="swap-decision">
            <button className="btn outline" type="button" onClick={()=>inspect(undefined)}>Keep original</button>
            <button className="btn primary" type="button" disabled={disabled||current.choice===-1}
              onClick={()=>{inspect(undefined);apply(current.choice)}}><ArrowLeftRight size={16}/>Use this piece</button>
          </div>
        </div>
      </div>
    </Modal>}
  </>
}
