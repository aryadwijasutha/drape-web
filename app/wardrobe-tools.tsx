"use client"
import {useMemo,useRef,useState} from "react"
import {ArrowLeft,Check,ChevronRight,Eye,EyeOff,RotateCcw,Shirt,ScanLine,Trash2,TriangleAlert} from "lucide-react"
import {type Piece,sectionOf} from "./catalog"
import {markedExample,usableExample} from "./personal-types"
import {OutlineCheck} from "./outline-report"
import {ExampleGuide,TypeList} from "./example-guide"
import {trainingOverview} from "./example-review"
import {TypeCheck} from "./check-photos"
import {browseIndex} from "./item-types"
import type {SignedIn} from "./cloud"
import {Modal,PieceImage,SearchBox,matchesSearch} from "./ui"
import "./wardrobe-tools.css"

export type Cleanup={
  op:"trash";ids:string[];prior:string|null;all:boolean
}|{op:"restore";ids:string[];prior:string}
 |{op:"emptyTrash";ids:string[];prior:string;confirm:"DELETE"}
 |{op:"retryPhotos"}
type Page="examples"|"manage"|"review"|"bin"|"empty"
type Props={edit:(p:Piece)=>void;mark:(p:Piece,on:boolean)=>Promise<boolean>;data:SignedIn["wardrobe"];busy:boolean;start:Page;testing?:boolean;selection?:Piece[];close:()=>void;changeSamples:()=>void;commit:(request:Cleanup)=>void}
const count=(n:number)=>n+(n===1?" item":" items")
const idsOf=(pieces:Piece[])=>pieces.map(p=>p.id)
function Item({piece:p}:{piece:Piece}){
  return <><span className="tiny"><PieceImage p={p}/></span>
    <span><b>{p.name}</b><small>{[sectionOf(p),p.group,p.size,p.unavailable?"Paused":"",p.inLaundry?"In laundry":""].filter(Boolean).join(" · ")}</small></span></>
}

function Examples({items,busy,edit,mark,startTest}:{items:Piece[];startTest?:boolean}&Pick<Props,"busy"|"edit"|"mark">){
  const [testing,showTest]=useState(!!startTest)
  const [kind,chooseKind]=useState("")
  const [term,search]=useState("")
  const [only,filter]=useState(false)
  const [status,report]=useState("")
  const [saving,save]=useState("")
  const selectBox=useRef<HTMLSelectElement>(null)
  const [byType,showTypes]=useState(false)
  const table=useMemo(()=>trainingOverview(items),[items])
  function selectType(next:string){
    showTypes(false);showTest(false);chooseKind(next);filter(false);search("");report("")
    requestAnimationFrame(()=>{
      selectBox.current?.focus({preventScroll:true})
      selectBox.current?.scrollIntoView({block:"nearest"})
    })
  }
  const selected=items.filter(markedExample)
  const shown=(only?selected:items).filter(p=>(!kind||p.kind===kind)&&matchesSearch(p,term))
  const counts=new Map(table.rows.filter(r=>r.chosen).map(r=>[r.kind,r.chosen]))
  async function toggle(p:Piece,on:boolean){
    if(saving||busy)return
    save(p.id)
    report("")
    try{
      if(await mark(p,on))report(on?p.name+" added to "+p.kind+" examples.":p.name+" removed from examples.")
      else report("Couldn’t confirm the change. Check your connection and try again.")
    }finally{save("")}
  }
  return <section className="example-manager">
    <div role="group" aria-label="Type examples" className="segments examples-tabs">
      <button type="button" aria-pressed={!testing} disabled={busy} onClick={()=>{showTypes(false);showTest(false)}}>My examples</button>
      <button type="button" aria-pressed={testing} disabled={busy} onClick={()=>showTest(true)}>Test photos</button>
    </div>
    {testing?<TypeCheck items={items} initial={kind} review={selectType}/>:<>
    <p>Choose clear cutouts to help Drape recognize similar shapes. Tap again to stop using an example.</p>
    {!!items.length?<><button type="button" className="example-summary" aria-expanded={byType} disabled={busy} onClick={()=>showTypes(!byType)}>
      <span><b>{selected.length} selected</b><small>{counts.size} of {table.rows.length} wardrobe types</small></span>
      <span>{byType?"Back to items":"Review types"}<ChevronRight size={16}/></span>
    </button>
    {byType?<>{!!selected.length&&<OutlineCheck items={items} select={selectType}/>}<TypeList table={table} select={selectType}/></>:<>
      <SearchBox term={term} change={search} label="Search clothes or types"/>
      <div className="example-filters">
        <span className="select"><select ref={selectBox} aria-label="Filter by item type" value={kind} onChange={e=>chooseKind(e.target.value)}>
          <option value="">All types</option>
          {browseIndex(items).options.map(g=><optgroup key={g.group} label={g.group}>{g.rows.map(r=><option key={r.kind} value={r.kind}>{r.kind} · {counts.get(r.kind)??0}/{r.count}</option>)}</optgroup>)}
        </select><ChevronRight size={16}/></span>
        <button className="btn outline" aria-pressed={only} onClick={()=>filter(!only)}><Check size={15}/>Selected</button>
      </div>
      {!!kind&&!term.trim()&&!only&&<ExampleGuide key={kind} kind={kind} items={items} saving={!!saving||busy} toggle={toggle} next={table.missing.find(r=>r.kind!==kind)?.kind} select={selectType}/>}
      {shown.length?<div className="tools-list selectable" aria-label="Personal type examples">
        {shown.map(p=>{
          const active=markedExample(p),valid=!!p.photo&&usableExample(p.imageKey)
          return <button key={p.id} type="button" aria-pressed={valid?active:undefined} disabled={!!saving||busy} onClick={()=>valid?toggle(p,!active):edit(p)}>
            <span className="tiny"><PieceImage p={p}/></span><span><b>{p.name}</b>
            <small>{p.kind} · {saving===p.id?"Saving…":valid?sectionOf(p):"Edit cutout first"}</small></span>
            {valid?<span className="tools-check">{active&&<Check size={15}/>}</span>:<ChevronRight size={16}/>}
          </button>
        })}
      </div>:<p>{only?"No selected examples here.":"No matching clothes."} <button className="text" onClick={()=>{filter(false);search("");chooseKind("")}}>Show all</button></p>}
      <small role="status">{status||"Only your account uses these examples. Pieces in Trash are excluded."}</small>
    </>}</>:<p>Add a photo and choose its type to get started.</p>}
    </>}
  </section>
}

export function WardrobeTools({data,busy,start,testing,selection,close,changeSamples,commit,mark,edit}:Props){
  const [page,go]=useState(start)
  // Freeze the list on entry. Live refreshes must never expand an existing confirmation.
  const [snapshot]=useState(data)
  const [term,search]=useState("")
  const [checked,choose]=useState<string[]>([])
  const [word,type]=useState("")
  const [confirmed,confirm]=useState(false)
  const owned=snapshot.pieces
  const trash=snapshot.trash??[]
  const prior=snapshot.trashVersion
  const review=selection??owned
  const undo=trash.filter(p=>checked.includes(p.id))
  const filtered=trash.filter(p=>matchesSearch(p,term))
  const restoring=undo.length?undo:filtered
  const visible=filtered.every(p=>checked.includes(p.id))
  const hidden=!!data.settings?.samplesHidden
  const target=new Set(idsOf(review))
  const linked=(look:{ids:string[]})=>look.ids.some(key=>target.has(key))
  const looks=[...snapshot.saved,...snapshot.designs].filter(linked).length
  const entries=snapshot.calendar.filter(linked).length
  const men=owned.filter(p=>sectionOf(p)==="Men").length
  const existing=new Set(idsOf(owned))
  const changed=prior!==data.trashVersion||owned.length!==data.pieces.length||data.pieces.some(p=>!existing.has(p.id))
  const examples=data.pieces.filter(markedExample)
  const title=page==="examples"?"Type examples":page==="manage"?"Manage wardrobe":page==="bin"?"Trash":page==="empty"?"Empty Trash permanently?":selection?"Move "+count(review.length)+" to Trash?":"Delete all my clothes?"
  const toggle=(items:Piece[],drop:boolean)=>choose(drop?checked.filter(key=>!items.some(p=>p.id===key)):[...new Set([...checked,...idsOf(items)])])
  const pending=data.cleanupPending
  return <Modal title={title} tour={page==="manage"||page==="examples"||page==="bin"?page:undefined} close={close} key={page}>
    <div className="inset wardrobe-tools">
      {((page==="examples"||page==="bin"||page==="review"&&!selection)&&start==="manage"||page==="empty")&&<button className="text back-tools" disabled={busy} onClick={()=>{go(page==="empty"?"bin":"manage");search("");type("");confirm(false)}}><ArrowLeft size={16}/>{page==="empty"?"Trash":"Manage wardrobe"}</button>}
      <h2>{title}</h2>
      {changed?<div role="alert"><p>Your wardrobe changed on another device. Reopen this window to review the latest items.</p><button className="btn outline" onClick={close}>Close</button></div>:<>
      {page==="manage"&&<>
        <div className="tools-count"><Shirt size={21}/><div><b>{count(owned.length)} of your own</b><small>Men {men} · Women {owned.length-men} · All collections</small></div></div>
        <button className="tools-choice" disabled={busy} onClick={changeSamples}>
          {hidden?<Eye/>:<EyeOff/>}<span><b>{hidden?"Show samples":"Hide samples"}</b><small>{hidden?"Browse sample clothes alongside yours again.":"Use your clothes for browsing and new suggestions. Saved plans and looks stay intact."}</small></span><ChevronRight/>
        </button>
        <button className="tools-choice" disabled={busy} onClick={()=>go("examples")}><ScanLine/><span><b>Type examples · {examples.length}</b><small>Choose clothes to help recognize your next upload.</small></span><ChevronRight/></button>
        <button className="tools-choice" disabled={busy} onClick={()=>go("bin")}><RotateCcw/><span><b>Trash · {trash.length}</b><small>{pending?"Some photos still need to be deleted.":"Restore clothes or empty Trash permanently."}</small></span><ChevronRight/></button>
        <button className="tools-choice caution" disabled={busy||!owned.length} onClick={()=>go("review")}><Trash2/><span><b>Delete all my clothes</b><small>Review everything you own before moving it to Trash.</small></span><ChevronRight/></button>
        <p>To remove just a few pieces, choose <strong>Select items</strong> above your wardrobe grid.</p>
      </>}
      {page==="examples"&&<Examples startTest={testing} items={data.pieces} busy={busy} mark={mark} edit={edit}/>}
      {page==="review"&&<>
        {!selection&&<p className="tools-warning"><TriangleAlert size={19}/><span>All {count(owned.length)} in both collections, including paused clothes and laundry. Your search and filters don’t apply here.</span></p>}
        <div className="tools-list" aria-label="Items to delete">{review.map(p=><div key={p.id}><Item piece={p}/></div>)}</div>
        {(looks>0||entries>0)&&<p className="tools-impact">{[looks?looks+(looks===1?" saved look":" saved looks"):"",entries?entries+(entries===1?" calendar entry":" calendar entries"):""].filter(Boolean).join(" and ")} affected. Linked looks stay hidden until all their pieces return. Other clothes stay on the calendar.</p>}
        <p>Clothes and photos stay in Trash until you empty it. Restore them under <strong>Wardrobe → Manage → Trash</strong>. Samples, wish list, trips and avatar settings stay intact.</p>
        {!selection&&<label className="tools-agree"><input type="checkbox" checked={confirmed} onChange={e=>confirm(e.target.checked)}/>Include all {count(owned.length)} across my account</label>}
        <div className="footer"><button className="btn outline" disabled={busy} onClick={close}>Cancel</button>
          <button className="btn danger" disabled={busy||!review.length||!selection&&!confirmed} onClick={()=>commit({op:"trash",ids:idsOf(review),prior:prior??null,all:!selection})}><Trash2 size={16}/>{busy?"Moving…":"Move to Trash"}</button></div>
      </>}
      {page==="bin"&&<>
        {pending&&<p className="tools-warning" role="alert"><span>Some photos couldn’t be deleted. <button disabled={busy} className="text" onClick={()=>commit({op:"retryPhotos"})}>Retry photo deletion</button></span></p>}
        {trash.length?<><p>{count(trash.length)} kept until you empty Trash. Restore pieces to bring back their photos and linked looks. Later edits to calendar entries are kept.</p>
          {trash.length>5&&<SearchBox label="Search Trash" term={term} change={search}/>}
          <div className="tools-select"><b role="status">{checked.length} selected{term&&undo.some(p=>!filtered.includes(p))?" · "+undo.filter(p=>!filtered.includes(p)).length+" hidden":""}</b>
            <button className="text" disabled={!filtered.length} onClick={()=>toggle(filtered,visible)}>{visible&&filtered.length?"Deselect":"Select"} {term?"shown":"all"}</button></div>
          <div className="tools-list selectable">{filtered.length?filtered.map(p=><button key={p.id} onClick={()=>toggle([p],checked.includes(p.id))} aria-pressed={checked.includes(p.id)}>
            <Item piece={p}/><span className="tools-check">{checked.includes(p.id)&&<Check size={15}/>}</span>
          </button>):<p>No items match this search.</p>}</div>
          <div className="footer"><button className="text" disabled={busy} onClick={()=>go("empty")}>Empty Trash</button>
          <button className="btn primary" disabled={busy||!prior||!restoring.length} onClick={()=>prior&&commit({op:"restore",ids:idsOf(restoring),prior})}><RotateCcw size={16}/>{busy?"Restoring…":undo.length||term?"Restore "+restoring.length:"Restore all"}</button></div>
        </>:<div className="tools-clear"><Trash2/><b>Trash is empty</b><p>Clothes you delete will appear here.</p><button className="btn outline" onClick={close}>Back to wardrobe</button></div>}
      </>}
      {page==="empty"&&<>
        <p className="tools-warning"><TriangleAlert size={18}/><span>This permanently deletes all {count(trash.length)} in Trash, including their front and back photos. The selection and search don’t apply. This can’t be undone.</span></p>
        <p>Linked outfits will be deleted. Calendar entries keep only their remaining pieces. Trip history stays, with missing clothes marked unavailable.</p>
        <label className="tools-confirm">Type DELETE to confirm<input value={word} autoComplete="off" autoCapitalize="characters" spellCheck={false} onChange={e=>type(e.target.value)}/></label>
        <div className="footer"><button className="btn outline" disabled={busy} onClick={()=>{go("bin");type("")}}>Cancel</button>
          <button className="btn danger" disabled={!prior||busy||word!=="DELETE"} onClick={()=>prior&&commit({op:"emptyTrash",ids:idsOf(trash),prior,confirm:"DELETE"})}>{busy?"Deleting…":"Delete forever"}</button></div>
      </>}
      </>}
    </div>
  </Modal>
}
