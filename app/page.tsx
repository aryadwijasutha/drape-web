import {identity} from "../lib/server"
import {Brand} from "./brand"
import {DemoHero} from "./showcase"
import Drape from "./drape"

export const dynamic = "force-dynamic"
export const metadata={title:"Drape — turn your clothes into outfits",robots:{index:false,follow:false}}

export default async function Home(){
  let signedIn=false
  try{signedIn=(await identity())!==null}catch{signedIn=false}
  if(signedIn)return <Drape/>
  return (
    <div className="front">
      <div className="front-bar front-width">
        <a href="/" aria-label="Drape home"><Brand/></a>
        <span className="front-links">
          <a href="/privacy">Privacy and support</a>
          <a className="btn primary" href="/login">Sign in</a>
        </span>
      </div>
      <DemoHero/>
    </div>
  )
}
