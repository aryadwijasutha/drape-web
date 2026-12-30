import {canTryDemo} from "../../lib/demo-access"
import {Guide} from "../guide-shell"
import {HelpFinder} from "./finder"

export const metadata={title:"Help · Drape"}
export const dynamic="force-dynamic"
export default async function Help(){
  const demo=await canTryDemo()
  return <Guide demo={demo} title="Help" intro={demo?"Find a wardrobe guide or try a temporary sample outfit.":"Find a guide to your wardrobe, outfit planner or profile."}>
    <HelpFinder demo={demo}/>
  </Guide>
}
