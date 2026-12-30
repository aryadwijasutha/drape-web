import {Brand} from "../../brand"
import {Changelog} from "./changelog"
import "./changelog.css"

export const dynamic="force-dynamic"
export const metadata={title:"Admin changelog · Drape",robots:{index:false,follow:false}}
export default function Page(){
  return <main className="release-page">
    <div className="release-nav"><Brand/><a href="/admin">Admin dashboard</a></div>
    <Changelog/>
  </main>
}
