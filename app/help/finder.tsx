"use client"

import {useEffect,useRef,useState} from "react"
import {BookOpen,Camera,ChevronDown,ChevronRight,LifeBuoy,PersonStanding,Ruler,Search,Shirt,CalendarDays,UserRound,X} from "lucide-react"
import {helpSearch,sections,topics,type HelpSection,type Topic} from "./topics"
import {answers} from "./answers"
import "./guide.css"

const icons=[PersonStanding,Ruler,Camera,Shirt,CalendarDays,UserRound]
const cues=["Avatar, camera, mobile","Sizes, shoes, fabric","Cutouts, uploads, types","Find, restore, laundry","Matching, trips, calendar","Access, profile, settings"]
const frequent=["swap","cutout","paste","mobile","restore","trip"]
function detail(slug:Topic["slug"],demo:boolean){
  const answer=answers[slug]
  if(demo&&slug==="compare")return <>{answer} <a href="/demo?look=1&view=compare">Compare three sample outfits</a></>
  if(demo&&slug==="swap")return <>{answer} <a href="/demo?look=0&view=swap">Try a sample swap</a></>
  if(slug==="types"){
    if(!demo)return "Choose Types above the clothing grid to look for a garment. You can search by name or try kemeja, rok or kerudung."
    const [a,b]=answer.split("sample dressing room")
    return <>{a}<a href="/demo">sample dressing room</a>{b}</>
  }
  if(slug==="feedback")return <><a href="/feedback">Prepare feedback</a>{answer.slice("Prepare feedback".length)}</>
  return answer
}
export function HelpFinder({demo}:{demo:boolean}){
  const [query,search]=useState("")
  const [group,filter]=useState<HelpSection>()
  const [active,select]=useState("")
  const field=useRef<HTMLInputElement>(null)
  const panel=useRef<HTMLDivElement>(null)
  const term=query.trim()
  const browsing=!term&&!group
  const results=browsing?frequent.map(slug=>topics.find(t=>t.slug===slug)!):helpSearch(term,group,answers)
  useEffect(()=>{
    function open(){
      const topic=topics.find(t=>t.slug===location.hash.slice(1))
      if(!topic)return
      search("");filter(topic.group);select(topic.slug)
      requestAnimationFrame(()=>document.getElementById("guide-"+topic.slug)?.focus({preventScroll:false}))
    }
    open()
    window.addEventListener("hashchange",open)
    return ()=>window.removeEventListener("hashchange",open)
  },[])
  function update(slug=""){
    select(slug)
    if(location.hash||slug)window.history.replaceState(window.history.state,"",location.pathname+location.search+(slug?"#"+slug:""))
  }
  function choose(next?:HelpSection){
    filter(next);update()
    requestAnimationFrame(()=>panel.current?.focus({preventScroll:false}))
  }
  return <div className="guides">
    <div className="guide-find" role="search">
      <Search size={21}/><input ref={field} type="search" maxLength={120} aria-label="Search help"
        value={query} placeholder="Search help or a feature" onChange={e=>{search(e.target.value);update()}}
        onKeyDown={e=>{
          if(e.key==="Enter"&&term&&!e.nativeEvent.isComposing&&results.length){
            e.preventDefault();update(results[0].slug)
            document.getElementById("guide-"+results[0].slug)?.focus()
          }
        }}/>
      {query&&<button type="button" aria-label="Clear search" onClick={e=>{e.preventDefault();search("");update();field.current?.focus()}}><X size={18}/></button>}
    </div>
    {browsing&&<div className="guide-groups" role="group" aria-label="Browse by topic">
      {sections.map((name,i)=>{
        const Icon=icons[i]
        return <button className="guide-tile" key={name} onClick={()=>choose(name)}>
          <Icon size={22}/><span><b>{name}</b><small>{cues[i]}</small></span><ChevronRight size={16}/>
        </button>
      })}
    </div>}
    <div className="guide-list" ref={panel} tabIndex={-1}>
      <div className="guide-title">
        <h2>{group??(browsing?"Quick answers":"Search results")}</h2>
        {group&&<button className="text" type="button" onClick={()=>choose()}>All topics</button>}
      </div>
      {term&&<span className="guide-count" role="status">{results.length} {results.length===1?"answer":"answers"}{group?" in this topic":""}</span>}
      {!results.length&&<div className="guide-empty"><BookOpen size={24}/><p>{group?"Try your search across all topics.":"Try a shorter phrase like “hair”, “shoe size” or “hapus baju”."}</p>
        <button className="text" onClick={()=>{if(!group)search("");choose()}}>{group?"Search all topics":"Browse topics"}</button></div>}
      {results.map(t=>{
        const shown=active===t.slug
        return <div key={t.slug} className="guide-answer">
          <h3><button type="button" id={"guide-"+t.slug} aria-expanded={shown} aria-controls={"answer-"+t.slug} onClick={()=>update(shown?"":t.slug)}>
            <span>{t.title}</span><ChevronDown size={19}/></button></h3>
          <div id={"answer-"+t.slug} hidden={!shown}><p>{detail(t.slug,demo)}</p></div>
        </div>
      })}
    </div>
    <a className="guide-contact" href="/feedback"><LifeBuoy size={19}/>Still stuck? Prepare feedback<ChevronRight size={17}/></a>
  </div>
}
