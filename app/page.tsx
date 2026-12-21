import {identity} from "../lib/server"
import {Landing} from "./landing"
import Drape from "./drape"

export const dynamic = "force-dynamic"
export const metadata={title:"Drape — turn your clothes into outfits",robots:{index:false,follow:false}}

export default async function Home(){
  let signedIn=false
  try{signedIn=(await identity())!==null}catch{signedIn=false}
  if(signedIn)return <Drape/>
  return <Landing/>
}
