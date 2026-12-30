"use client"
import {useEffect,useRef,useState} from "react"
import {ArrowRight,Check,Images,RotateCcw} from "lucide-react"
import {type Piece} from "./catalog"
import {ExampleImpact} from "./example-impact"
import {ChooseType} from "./ui"
import {photoProblem} from "./messages"
import {processPhoto} from "./photo"
import {compareTest,scoreTrials,addTrials,sessionReport,type ScoredPhoto,type Comparison,type Trial} from "./type-check"

type Result={key?:string;url?:string;error?:string;comparison?:Comparison}
const sizeLimit=12
export function TypeCheck({items,initial,review}:{items:Piece[];initial:string;review?:(kind:string)=>void}){
  const [session,setSession]=useState<ScoredPhoto[]>([])
  const [kind,choose]=useState(initial)
  const [progress,report]=useState("")
  const [error,warn]=useState("")
  const [results,setResults]=useState<Result[]>([])
  const input=useRef<HTMLInputElement>(null)
  const revision=useRef(0)
  const urls=useRef(new Set<string>())
  function release(){
    revision.current++
    for(const url of urls.current)URL.revokeObjectURL(url)
    urls.current.clear()
  }
  useEffect(()=>()=>release(),[])
  function clear(){release();warn("");report("");setResults([])}
  async function run(files:File[]){
    if(!files.length||!kind)return
    if(files.length>sizeLimit){warn("Choose up to 12 photos at once. Your previous results are unchanged.");return}
    clear()
    const ticket=revision.current
    const earlier:Trial[]=[],keys=session.map(p=>p.key)
    for(const [index,file] of files.entries()){
      if(revision.current!==ticket)return
      report("Checking photo "+(index+1)+" of "+files.length+"…")
      let result:Result={}
      const problem=photoProblem(file)
      if(problem)result.error=problem
      else try{
        const image=await processPhoto(file)
        const photo=image.cutout
        const preview=photo??image.original
        if(photo)URL.revokeObjectURL(image.original.url)
        if(revision.current!==ticket){URL.revokeObjectURL(preview.url);return}
        result.url=preview.url
        urls.current.add(preview.url)
        if(!photo?.quality?.key)result.error="No clear outline. Try a plain background."
        else{
          const trial={quality:photo.quality,color:photo.color}
          result.key=photo.quality.key
          result.comparison=compareTest(trial,items,earlier,keys)
          earlier.push(trial)
        }
      }catch{result.error="Couldn’t read this photo. Try a JPG, PNG or WebP."}
      if(revision.current!==ticket)return
      setResults(list=>[...list,result])
    }
    if(revision.current===ticket)report("")
  }
  const tested=results.flatMap(r=>r.comparison?[r.comparison]:[])
  const stats=scoreTrials(tested,kind)
  function keepBatch(){
    const next=results.flatMap(r=>r.key&&r.comparison?[{key:r.key,comparison:r.comparison,expected:kind}]:[])
    setSession(old=>addTrials(old,next))
    clear()
    choose("")
  }
  const selected=items.filter(p=>p.typeExample&&p.kind===kind).length
  return <section className="check-types">
    <p>Check a new photo with and without your examples. File names are ignored. Photos stay on this device and clear when you leave.</p>
    <div className="field">{session.length?"Next type to test":"What type will you test?"}
      <ChooseType value={kind} label={session.length?"Next type to test":"What type will you test?"} disabled={!!progress}
        placeholder="Choose one type" choose={next=>{if(next!==kind){clear();choose(next)}}}/>
    </div>
    {kind&&<small>{selected?selected+(selected===1?" personal example":" personal examples"):"No personal examples"} for {kind}</small>}
    <input hidden type="file" multiple accept="image/*" ref={input} aria-label="Test photos" onChange={e=>{void run(Array.from(e.target.files??[]));e.target.value=""}}/>
    <div className="check-actions">
      {progress?<><span role="status">{progress}</span><button type="button" className="text" onClick={clear}>Cancel</button></>:
        <><button type="button" className="btn primary" disabled={!kind} onClick={()=>input.current?.click()}><Images size={17}/>{results.length?"New test":"Choose photos"}</button>
        {results.length>0&&<button type="button" className="text" onClick={clear}><RotateCcw size={15}/>Clear</button>}</>}
    </div>
    {error&&<p role="alert" className="tools-warning">{error}</p>}
    {results.length===0?!progress&&<small>Choose up to 12 photos of the same type. Use one garment per photo on a plain background. Avoid catalog samples and pictures already in your wardrobe.</small>:<>
      {!progress&&<div role="status">
        {stats.total?<><div className="trial-scores">
          <span>Catalog only<b>{stats.catalog} / {stats.total}</b></span>
          <span>With examples<b>{stats.personal} / {stats.total}</b></span>
        </div><small>Correct first choices on this test. {stats.offered} included {kind} among up to three suggestions.</small>
          <ExampleImpact rows={tested.map(comparison=>({comparison,expected:kind}))} review={review}/></>:<p>Try different photos for a comparison.</p>}
        {results.length>stats.total&&<small>{results.length-stats.total} skipped. Check the details below.</small>}
      </div>}
      {!progress&&stats.total>0&&<button type="button" className="text keep-trials" onClick={keepBatch}>Add {kind} to results &amp; test another type <ArrowRight size={15}/></button>}
      {!progress&&review&&items.some(p=>p.kind===kind)&&<button type="button" className="text test-review" onClick={()=>{clear();review(kind)}}>Clear &amp; review {kind} examples <ArrowRight size={15}/></button>}
      <ol className="trial-results">{results.map(({comparison:c,error,url},i)=>{
        const skip=error||(c?.known?"Already in your wardrobe":c?.repeated?"Repeated in this test session":"")
        return <li key={i}>
          {url?<img src={url} alt={"Photo "+(i+1)}/>:<span>{i+1}</span>}
          <div>{skip?<><b>Skipped</b><small>{skip}</small></>:c&&<>
            <b><span className="trial-only">Catalog only </span>{c.catalog.kind||"Review"} <ArrowRight size={14}/><span className="trial-only">With examples </span>{c.personal.kind||"Review"} {c.personal.kind===kind&&<Check size={17}/>}</b>
            <small>{c.personal.kind===kind?(c.catalog.kind!==kind?"Examples helped":"Correct first choice"):c.catalog.kind===kind?"Only the catalog got this right":c.personal.alternates.includes(kind)?"In the other suggestions":"Try another example for this cut"}{c.personal.review?" · Confirm on import":""}</small>
          </>}</div>
        </li>
      })}</ol>
    </>}
    {!progress&&!results.length&&<SessionReport rows={session} review={review} remove={name=>{clear();setSession(old=>name?old.filter(p=>p.expected!==name):[])}}/>}
  </section>
}
type SessionProps={review?:(kind:string)=>void;rows:ScoredPhoto[];remove:(kind:string)=>void}
function SessionReport({rows,remove,review}:SessionProps){
  const stats=sessionReport(rows)
  if(!stats.total)return null
  return <section className="session-report" aria-label="Test session">
    <div className="session-title"><h3>Results by type</h3><button type="button" className="text" onClick={()=>remove("")}>Clear session</button></div>
    <div className="trial-scores" role="status">
      <span>Catalog only<b>{stats.catalog} / {stats.total}</b></span>
      <span>With examples<b>{stats.personal} / {stats.total}</b></span>
    </div>
    <small>Correct first choices. With examples, {stats.wrong} had a different first choice and {stats.review} had no first choice. The correct type appeared in {stats.offered} shortlists.</small>
    <ExampleImpact rows={rows} review={review}/>
    {stats.groups.map(row=><div className="session-type" key={row.expected}>
      <div><b>{row.expected}</b><small>Catalog {row.catalog}/{row.total} · With examples {row.personal}/{row.total}</small>
      {row.wrong>0&&<small>Suggested {row.errors.map(([k,n])=>k+" × "+n).join(", ")}</small>}
      {row.review>0&&<small>{row.review} with no first choice</small>}
      </div><button type="button" className="text" onClick={()=>remove(row.expected)} aria-label={"Remove "+row.expected+" from test results"}>Remove</button>
    </div>)}
    <small>Only this test session. Closing Test photos clears the scores and the image fingerprints used to skip repeats.</small>
  </section>
}
