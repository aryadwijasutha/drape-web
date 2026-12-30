import type {ReactNode} from "react"
import {Brand} from "./brand"
export function Guide({title,intro,children,demo=false}:{demo?:boolean;title:string;intro:string;children:ReactNode}){
  return <div className="front">
    <div className="front-bar front-width"><a href="/" aria-label="Drape home"><Brand/></a>
    <a className="btn dark" href="/wardrobe">My wardrobe</a></div>
    <main className="guide-page">
      <h1>{title}</h1><p>{intro}</p>
      {children}
      {demo&&<div className="join-row"><a className="btn primary" href="/demo">Try dressing room</a><a className="btn outline" href="/demo?view=planner">Try planner</a></div>}
    </main>
    <footer className="front-width"><a href="/">Drape home</a><a href="/how-it-works">How it works</a><a href="/help">Help</a><a href="/privacy">Privacy</a><a href="/feedback">Feedback</a></footer>
  </div>
}
