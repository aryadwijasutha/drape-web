import {cookies} from "next/headers"
import {redirect} from "next/navigation"
import {canTryDemo,openDemo} from "../lib/demo-access"
import {identity,registration} from "../lib/server"
import {Landing} from "./landing"

export const dynamic="force-dynamic"
export const metadata={title:"Drape — turn your clothes into outfits",robots:{index:false,follow:false}}
export default async function Home({searchParams}:{searchParams:Promise<{home?:string}>}){
  const jar=await cookies()
  const hasSession=jar.getAll().some(c=>/^drape-auth(\.\d+)?$/.test(c.name)&&c.value)
  const returning=hasSession&&!!(await identity().catch(()=>null))
  if(returning&&(await searchParams).home!=="1")redirect("/wardrobe")
  const demo=openDemo()||(returning&&await canTryDemo())
  return <Landing returning={returning} demo={demo} mode={await registration()}/>
}
