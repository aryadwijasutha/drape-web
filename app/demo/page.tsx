import {cookies} from "next/headers"
import {notFound} from "next/navigation"
import {canTryDemo} from "../../lib/demo-access"
import {Demo} from "./demo"
export const dynamic="force-dynamic"
export const metadata={title:"Try a sample wardrobe · Drape",robots:{index:false,follow:false}}
export default async function DemoPage(){
  if(!await canTryDemo())notFound()
  const signedIn=(await cookies()).getAll().some(c=>/^drape-auth(\.\d+)?$/.test(c.name)&&c.value)
  return <Demo signedIn={signedIn}/>
}
