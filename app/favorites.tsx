"use client"
import {createContext,useContext} from "react"
import {Heart} from "lucide-react"
import type {Piece} from "./catalog"
export const Stars=createContext<{ids:string[];toggle:(p:Piece)=>void;busy:boolean}>({ids:[],toggle:()=>{},busy:false})
export function Favorite({p,full=false}:{p:Piece;full?:boolean}){
  const {ids,toggle,busy}=useContext(Stars)
  const yes=ids.includes(p.id)
  return <button className={full?"item-star":"star"} type="button" aria-label={yes?"Unfavorite "+p.name:"Favorite "+p.name} aria-pressed={yes} disabled={busy} onClick={()=>toggle(p)}>
    <Heart size={full?18:16} fill={yes?"currentColor":"none"}/>{full&&(yes?"Favorited":"Favorite")}
  </button>
}
