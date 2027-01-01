"use client"
import {createPortal} from "react-dom"
import {typeMenu,browseIndex,matchesSearch,typeExamples} from "./item-types"
export {matchesSearch} from "./item-types"
import {Images,ListFilter} from "lucide-react"
import {fabricFor,fabricFamilies,fabricNames,type FabricFamily} from "./cloth-response"
import {automaticLay,layShape,type FlatLay} from "./flat-shape"
import {describeCutout,wornHint} from "./lay-raster"
import {FlatControls,useFlatPreview} from "./flat-controls"
import {DraftPreview} from "./draft-preview"
import {availableForMatching} from "./catalog"
import {BackDialog,PanelSummary} from "./panel-editor"
import {supportsBack,type BackEdit} from "./back-panel"
import {reviewEdit,type EditPick} from "./edit-guard"
import {SaveContext,SaveFeedback} from "./feedback-ui"
import {addressProblem,itemHint,photoProblem} from "./messages"
import {useContext,useEffect,useMemo,useRef,useState, type ReactNode} from "react"
import {ChevronDown, CalendarPlus, PersonStanding, Check, X, Sparkles, Heart, Shirt, Glasses, SportShoe, Search, Camera, Pencil, Plus, LoaderCircle, Trash2, ImagePlus, Link2, ScanLine, ArrowRight} from "lucide-react"
import {sections, sectionOf, type Section, groups, palette, colors, fits, patterns, groupOf, picture, type Piece, type Group, type Color} from "./catalog"
import {identify,pictureMatches,type TypeHint} from "./identify"
import {TypeSuggestion,ExampleChoice} from "./type-suggestion"
import {processPhoto,storedPhoto,type Photo,type Processed} from "./photo"
import {useArt,VectorPreview} from "./art"
import {Favorite} from "./favorites"
import {DuplicateReview} from "./duplicate-review"
import {concerns,duplicate} from "./photo-review"
import {Refine} from "./refine"
import {TourButton} from "./section-tour"
import type {Topic} from "./section-guides"
import {SizeEditor} from "./size-ui"
import {parseCm,sizeText,type SizeInput} from "./sizing"
import {defaults,dimensions,type Profile} from "./closet"
import {boundsFor} from "./fit"
import {Tailored,Footwear,Accessory} from "./tailor"
import type {Look} from "./style"

export {Brand} from "./brand"
// The tag belongs only to this garment. It must never write profile preferences.
export function ItemTag({section,change,disabled=false,batch=false}:{section:Section,change:(next:Section)=>void,disabled?:boolean,batch?:boolean}){
  return <label className="item-tag">{batch?"Tag these items":"Item tag"}
    <span className="select"><select disabled={disabled} value={section} onChange={e=>change(e.target.value as Section)}>
      {sections.map(s=><option key={s} value={s}>{s==="Men"?"Menswear":"Womenswear"}</option>)}
    </select><ChevronDown size={16}/></span>
  </label>
}
export function Rays(){
  return <svg aria-hidden className="rays" viewBox="0 0 42 40" width="37" fill="none"><path d="M6 18Q9 10 10 4M16 23Q24 16 30 11M22 34Q30 32 38 32" stroke="currentColor" strokeWidth="4.4" strokeLinecap="round"/></svg>
}
function PieceDrawing({p}:{p:Piece}){
  const section=sectionOf(p),s=dimensions(defaults(section),section==="Women"),all=[p]
  const [x,y,w,h]=boundsFor(p,s,all)
  const margin=Math.max(w,h)*.06
  const Draw=p.group==="Shoes"?Footwear:p.group==="Accessories"?Accessory:Tailored
  return <svg className="piece-drawing" role="img" aria-label={p.name+" illustration"}
    viewBox={[x-w/2-margin,y-h/2-margin,w+margin*2,h+margin*2].join(" ")}>
    <Draw p={p} s={s} all={all} draw/>
  </svg>
}
export function PieceImage({p}:{p:Piece}){
  const result=useArt(p,false)
  const src=result?.src||(result?.problem?picture(p):undefined)
  const [failed,fail]=useState<string>()
  if(!p.photo)return <PieceDrawing p={p}/>
  if(src&&failed===src)return <><PieceDrawing p={{...p,photo:undefined}}/><span className="fallback-art" title="Photo unavailable. Showing an illustration.">Illustration</span></>
  const Icon=p.group==="Shoes"?SportShoe:p.group==="Accessories"?Glasses:Shirt
  if(!src) return <Icon size={70} color="#363636" strokeWidth={1} fill={palette[p.color]}/>
  return <img alt={p.name} loading={p.sample?"lazy":"eager"} decoding="async" src={src} draggable="false" onError={()=>fail(src)}/>
}
export function Flatlay({look}:{look:Look}){
  const {pieces}=look
  return <div className={"flatlay"+(pieces[0].group==="One-pieces"?" onepiece":"")+(sectionOf(pieces[0])==="Women"?" womens":"")+(pieces.some(p=>p.group==="Layers")?" layered":"")+(pieces.some(p=>p.group==="Shoes")?"":" pair")}>
    {pieces.map(p=><div key={p.id} data-type={p.kind} className={"cut "+p.group+(p.sample?"":" personal")}><PieceImage p={p}/></div>)}
  </div>
}
export function Match({score}:{score:number}){
  return <span className="match"><Sparkles size={16} strokeWidth={1.8} fill="currentColor"/>{score}% match</span>
}
export function LookCard({plan,tryOn,compare,note,look,index,liked,onLike,open,showOrigin=false}:{plan?:()=>void;tryOn?:()=>void;compare?:()=>void;note?:string;look:Look,index:number,liked:boolean,onLike:()=>void,open:()=>void,showOrigin?:boolean}){
  const samples=look.pieces.filter(p=>p.sample).length
  const origin=samples===look.pieces.length?"Sample":samples?"Mixed":"Mine"
  return <article className={"look theme"+(index%3)}>
    <button className="look-main" onClick={open} aria-label={"View "+look.title+", "+look.occasion+", "+look.score+"% match"}>
      <div className="board">
        <Flatlay look={look}/>
        <Match score={look.score}/>
      </div>
      <div className="caption">
        <div><h2>{look.title}</h2><p>{look.occasion}<i/> {look.pieces.length} pieces{showOrigin&&<><i/>{origin}</>}</p></div>
        <div className="dots" aria-label="Color palette">
          {[...new Set(look.pieces.map(p=>p.color))].map(c=><span key={c} title={c} style={{backgroundColor:palette[c]}}/>)}
        </div>
      </div>
    </button>
    {compare&&<div className="compare-foot card-shortcuts">
      {plan&&<button className="text" onClick={plan} aria-label={"Plan "+look.title}><CalendarPlus size={16}/>Plan</button>}
      {tryOn&&<button className="text" onClick={tryOn} aria-label={"Try on "+look.title}><PersonStanding size={16}/>Try on</button>}
      <button className="text" onClick={compare}>+ Compare</button>{note&&<small>{note}</small>}</div>}
    <button aria-pressed={liked} aria-label={(liked?"Unsave ":"Save ")+look.title} className={"love icon"+(liked?" liked":"")} onClick={onLike}><Heart size={21} fill={liked?"currentColor":"none"}/></button>
  </article>
}
export function Modal({title,close,children,wide=false,tour}:{title:string,close:()=>void,children:ReactNode,wide?:boolean;tour?:Topic}){
  const ref=useRef<HTMLDialogElement>(null)
  const [confirm,ask]=useState(false)
  const {busy,issue,dismiss}=useContext(SaveContext)
  function exit(){
    if(issue?.owner===ref.current)dismiss()
    close()
  }
  function requestClose(){
    if(busy)return
    if(ref.current?.querySelector("[data-unsaved=true]"))ask(true)
    else exit()
  }
  useEffect(()=>{
    const el=ref.current!
    el.showModal()
    // Keep scrolling tied to the actual open dialogs. An outer modal
    // may unmount before its own discard confirmation.
    return ()=>el.close()
  },[])
  return <dialog aria-label={title} ref={ref} className={wide?"wide":""} onCancel={e=>{e.preventDefault();e.stopPropagation();requestClose()}} onClick={e=>{if(e.target===e.currentTarget)requestClose()}}>
    <SaveFeedback dialog={ref}/>
    <div className="dialog-body">
      <button className="close icon" aria-label="Close" disabled={busy} onClick={requestClose}><X size={20}/></button>
      {tour&&<TourButton topic={tour} place="dialog"/>}
      {children}
      {confirm&&<Modal title="Discard changes?" close={()=>ask(false)}>
        <div className="inset"><h2>Discard changes?</h2><p className="muted">Your changes haven’t been saved. Closing will remove these edits.</p>
          <div className="footer"><button className="btn outline" autoFocus onClick={()=>ask(false)}>Keep editing</button><button className="btn danger" onClick={exit}>Discard</button></div>
        </div>
      </Modal>}
    </div>
  </dialog>
}
export function Menu<T extends string>({label,options,value,onPick,className="",icon}:{label:string,options:readonly T[],value?:T,onPick:(v:T)=>void,className?:string,icon?:ReactNode}){
  const [open,setOpen]=useState(false)
  const wrap=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if(!open)return
    const outside=(e:Event)=>{if(!wrap.current?.contains(e.target as Node))setOpen(false)}
    document.addEventListener("pointerdown",outside)
    return ()=>document.removeEventListener("pointerdown",outside)
  },[open])
  return <div className={"menu "+className} ref={wrap} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false)}} onKeyDown={e=>{if(e.key==="Escape"&&open){e.preventDefault();e.stopPropagation();setOpen(false);wrap.current?.querySelector("button")?.focus()}}}>
    <button type="button" className="trigger" aria-expanded={open} onClick={()=>setOpen(!open)}>{icon}{label}<ChevronDown size={15}/></button>
    {open&&<div className="pop">{options.map(v=><button type="button" key={v} onClick={()=>{onPick(v);setOpen(false)}}>{v}{v===value&&<Check size={16}/>}</button>)}</div>}
  </div>
}
export function ItemTile({piece,click,mini=false,showSample=false,selected}:{selected?:boolean,piece:Piece,click:()=>void,mini?:boolean,showSample?:boolean}){
  return <div className="tile piece-wrap"><button className={"tile"+(!availableForMatching(piece)?" unavailable":"")} onClick={click} aria-pressed={selected} aria-label={piece.name}>
    <div className="thumbnail"><PieceImage p={piece}/>{piece.inLaundry?<span className="tag">In laundry</span>:piece.unavailable?<span className="tag">Paused</span>:showSample&&piece.sample?<span className="tag">Sample</span>:null}</div>
    {!mini&&<div className="tile-label"><span className="color" style={{backgroundColor:palette[piece.color]}}/>{piece.name}</div>}
    {!mini&&sizeText(piece)&&<div className="size-meta">{sizeText(piece)}</div>}
  </button>{!mini&&selected===undefined&&<Favorite p={piece}/>}</div>
}
type PictureSource={photo?:Photo;hint?:TypeHint}
export function TypeFinder({items,value,select,current="All",chooser,disabled,photo,hint}:PictureSource&{chooser?:string;disabled?:boolean;current?:string;items:Piece[];value:string;select:(kind:string,button:HTMLButtonElement)=>void}){
  const [open,show]=useState(false)
  const [term,type]=useState("")
  const trigger=useRef<HTMLButtonElement>(null)
  const [scope,setScope]=useState("")
  const {options,selected,filters,accessorySections}=browseIndex(open?items:[],term,scope,!!chooser)
  const rows=options.flatMap(section=>section.rows)
  const count=rows.length
  const hasPreview=!!(open&&chooser&&photo)
  const closest=hasPreview&&!term.trim()?pictureMatches(photo,hint,rows.map(r=>r.kind),!!selected):[]
  const sections=closest.length?[
    {group:selected?"Suggested in "+selected:"Suggested types",rows:closest.map(k=>rows.find(r=>r.kind===k)!)},
    ...options.map(o=>({...o,rows:o.rows.filter(r=>!closest.includes(r.kind))})).filter(o=>o.rows.length)
  ]:options
  function close(){show(false);type("")}
  function pick(kind:string){
    const button=trigger.current
    close()
    if(button)select(kind,button)
  }
  if(!items.length&&!value)return null
  const heading=chooser?"Choose item type":"Browse by type"
  const dialog=open&&<Modal title={heading} wide close={close}>
      <div className="type-library" onKeyDown={e=>{
        if(chooser&&e.key==="Enter"&&e.target instanceof HTMLInputElement&&!e.nativeEvent.isComposing){
          e.preventDefault()
          if(count===1)pick(options[0].rows[0].kind)
        }
      }}>
        <div className="type-heading">
          {hasPreview&&<img className="type-original" src={photo.url} alt="Item being identified"/>}
          <h2>{heading}</h2>
          <span role="status">{count} {count===1?"type":"types"}{term?" found":selected?" in "+selected:chooser?" · Pick a picture":" in this collection"}</span>
          <div className="type-tools">
            <div className="select">
              <select aria-label="Browse category or accessory group" value={selected} onChange={e=>setScope(e.target.value)}>
                {filters.map(f=><option key={f.group} value={f.group}>{f.group||"All types"} ({f.count})</option>)}
                {accessorySections.length>0&&<optgroup label="Accessory groups">
                  {accessorySections.map(g=><option key={g.group} value={g.group}>{g.group} ({g.rows.length})</option>)}
                </optgroup>}
              </select><ChevronDown size={16}/>
            </div>
            <SearchBox label={chooser?"Search types, e.g. kemeja":"Search types or pieces"} term={term} change={type}/>
          </div>
        </div>
        <div className="type-groups" key={JSON.stringify([selected,term])}>
          {sections.map(({group,rows})=><section key={group}><h3>{group}</h3>
            <div>{rows.map(({kind,example,count})=><button type="button" key={kind} onClick={()=>pick(kind)} aria-label={(chooser?"Choose ":"Show ")+kind} aria-pressed={chooser?kind===value:undefined}>
              <span className="tiny"><PieceImage p={example}/></span><span>{kind}{!chooser&&count>1&&<small> × {count}</small>}</span>
            </button>)}</div>
          </section>)}
          {!options.length&&<p className="no-result">No matching types{selected?" in "+selected:""}. <button type="button" className="text" onClick={()=>{setScope("");type("")}}>Show all types</button></p>}
        </div>
      </div>
    </Modal>
  return <>
    {chooser?<button type="button" className="picture-types" ref={trigger} aria-label={chooser} title={chooser} aria-haspopup="dialog" disabled={disabled}
      onClick={()=>{setScope("");show(true)}}><Images size={18}/><span>By picture</span></button>:
      <button type="button" ref={trigger} className="pill by-kind" onClick={()=>{if(value)pick("");else{setScope(current);show(true)}}} aria-label={value?"Clear type filter, "+value:"Browse by type"} aria-pressed={!!value}>
        {value?<>{value}<X size={14}/></>:<><ListFilter size={16}/>Types</>}
      </button>}
    {dialog&&(chooser?createPortal(dialog,document.body):dialog)}
  </>
}

export function ChooseType({value,label,choose,disabled=false,placeholder="Choose item type",photo,hint}:PictureSource&{value:string;label:string;choose:(kind:string)=>void;disabled?:boolean;placeholder?:string}){
  return <div className="choose-type">
    <span className="select"><select aria-label={label} disabled={disabled} value={value} onChange={e=>choose(e.currentTarget.value)}>
      {!value&&<option value="" disabled>{placeholder}</option>}
      {typeMenu.map(g=><optgroup key={g.group} label={g.group}>{g.types.map(k=><option key={k}>{k}</option>)}</optgroup>)}
    </select><ChevronDown size={16}/></span>
    <TypeFinder items={typeExamples} photo={photo} hint={hint} value={value} disabled={disabled} chooser={label+" by picture"} select={choose}/>
  </div>
}
export function SearchBox({term,change,label="Search items"}:{term:string;change:(text:string)=>void;label?:string}){
  return <div className="search">
    <Search size={18}/><input value={term} placeholder={label} aria-label={label} onChange={e=>change(e.target.value)}
      onKeyDown={e=>{if(e.key==="Escape"&&term){e.preventDefault();e.stopPropagation();change("")}}}/>
    {term&&<button type="button" aria-label="Clear search" className="clear-query" onClick={()=>change("")}><X size={16}/></button>}
  </div>
}
type Manage={remove:(pieces:Piece[])=>void;laundry?:(pieces:Piece[],inLaundry:boolean)=>Promise<boolean>;save:(pieces:Piece[],paused:boolean)=>Promise<boolean>;busy:boolean}
export function Collection({items,choose,mini=false,mixed=false,selected,manage}:{manage?:Manage;selected?:string[];items:Piece[],choose:(p:Piece)=>void,mini?:boolean,mixed?:boolean}){
  const [group,setGroup]=useState<Group|"All">("All")
  const [term,setTerm]=useState("")
  const [status,setStatus]=useState<"All items"|"Available"|"Paused"|"In laundry">("All items")
  const [picking,setPicking]=useState(false)
  const [ids,pick]=useState<string[]>([])
  useEffect(()=>{
    if(!picking||!ids.length)return
    const existing=new Set(items.filter(p=>!p.sample).map(p=>p.id))
    const remaining=ids.filter(id=>existing.has(id))
    if(remaining.length===ids.length)return
    pick(remaining)
    if(!remaining.length)setPicking(false)
  },[items,picking,ids])
  const [kind,selectKind]=useState("")
  const pool=picking?items.filter(p=>!p.sample):items
  const exact=kind&&pool.some(p=>p.kind===kind)?kind:""
  const matches=pool.filter(p=>matchesSearch(p,term)
    &&(status==="All items"||(status==="In laundry"?p.inLaundry:status==="Available"?availableForMatching(p):p.unavailable)))
  const filtered=matches.filter(p=>exact?p.kind===exact:group==="All"||p.group===group)
  const chosen=items.filter(p=>!p.sample&&ids.includes(p.id))
  const every=filtered.length>0&&filtered.every(p=>ids.includes(p.id))
  const hidden=chosen.filter(p=>!filtered.some(f=>f.id===p.id)).length
  function reset(){selectKind("");setTerm("");setGroup("All");setStatus("All items")}
  function toggle(){setPicking(!picking);pick([])}
  function change(p:Piece){pick(ids.includes(p.id)?ids.filter(id=>id!==p.id):[...ids,p.id])}
  async function wash(inLaundry:boolean){
    if(await manage?.laundry?.(chosen.filter(p=>!!p.inLaundry!==inLaundry),inLaundry))toggle()
  }
  async function update(paused:boolean){
    if(await manage?.save(chosen.filter(p=>!!p.unavailable!==paused),paused))toggle()
  }
  return <>
    <div className={"collection-bar"+(mini?" small":" browse-bar")}>
      <div className="pills" role="group" aria-label="Filter by category">
        {!mini&&<TypeFinder current={group} items={pool} value={exact} select={k=>{reset();selectKind(k)}}/>}
        {(["All",...groups.filter(g=>g!=="One-pieces"||items.some(p=>p.group===g))] as const).map(g=><button className="pill" aria-pressed={!exact&&group===g} key={g} onClick={e=>{selectKind("");setGroup(g);e.currentTarget.scrollIntoView({block:"nearest",inline:"nearest"})}}>{g}{!mini&&<small>{g==="All"?matches.length:matches.filter(p=>p.group===g).length}</small>}</button>)}</div>
      <SearchBox term={term} change={setTerm} label={mini?"Search items":"Name, brand, color or size"}/>
    </div>
    <span className="only-read" role="status">{filtered.length>0?filtered.length+(filtered.length===1?" result":" results"):""}</span>
    {manage&&<div className="closet-filter">
      <Menu className="availability" value={status} label={status+" · "+filtered.length} options={manage.laundry?["All items","Available","Paused","In laundry"] as const:["All items","Available","Paused"] as const} onPick={setStatus}/>
      <button className="text" onClick={toggle}>{picking?"Cancel":"Select items"}</button>
    </div>}
    {manage&&picking&&<div className="closet-batch">
      <span>Only your clothes can be selected. Selections stay when you change filters.</span>
      <button className="text" disabled={!filtered.length} onClick={()=>pick(every?ids.filter(id=>!filtered.some(p=>p.id===id)):[...new Set([...ids,...filtered.map(p=>p.id)])])}>{every?"Deselect shown":"Select all shown"} ({filtered.length})</button>
    </div>}
    {filtered.length===0?<div className="no-result" role="status">No items match these filters. <button className="text" onClick={reset}>Clear filters</button></div>:
    <div className={"collection"+(mini?" picker":"")}>

      {filtered.map(p=><ItemTile piece={p} key={p.id} click={()=>picking?change(p):choose(p)} showSample={mixed} selected={picking?ids.includes(p.id):selected?.includes(p.id)}/>)}
    </div>}
    {manage&&picking&&<div className="selection-dock clothes-actions">
      <b role="status">{chosen.length} selected{hidden>0?" ("+hidden+" hidden)":""}</b>
      {chosen.length>0?<button className="text" onClick={()=>pick([])}>Clear selection</button>:<button className="text" onClick={toggle}>Cancel</button>}
      {manage.laundry&&chosen.some(p=>!p.inLaundry)&&<button className="btn outline wash-action" disabled={manage.busy||chosen.length>100} onClick={()=>wash(true)}>Send to laundry</button>}
      {manage.laundry&&chosen.some(p=>p.inLaundry)&&<button className="btn outline wash-action" disabled={manage.busy||chosen.length>100} onClick={()=>wash(false)}>Mark clean</button>}
      {chosen.some(p=>p.unavailable)&&<button className="btn outline" disabled={manage.busy||chosen.length>100} onClick={()=>update(false)}>Resume</button>}
      {chosen.some(p=>!p.unavailable)&&<button className="btn outline" disabled={manage.busy||chosen.length>100} onClick={()=>update(true)}>Pause</button>}
      <button className="btn tools-trash" disabled={manage.busy||!chosen.length} onClick={()=>manage.remove(chosen)}><Trash2 size={16}/>Delete selected</button>
      {chosen.length>100&&<small>Pause, resume and laundry actions are limited to 100 items at a time.</small>}
    </div>}
  </>
}
function Select({label,children,value,change}:{label:string,children:ReactNode,value:string,change:(value:string)=>void}){
  return <label className="field">{label}<span className="select"><select value={value} onChange={e=>change(e.target.value)}>{children}</select><ChevronDown size={16}/></span></label>
}
export function EditItem({section,tagging=true,entry,avatarSection=section,preview3D=true,piece,submit,remove,busy,affected,pieces,profiles,shopping=false,bulk,reload}:{reload?:(next:Piece)=>void;tagging?:boolean;entry?:"link"|"worn";avatarSection?:Section;preview3D?:boolean;bulk?:(files:File[],target:Section,worn:boolean)=>void;shopping?:boolean;pieces:Piece[],profiles:Partial<Record<Section,Profile>>,section:Section,piece?:Piece,submit:(p:Piece,file?:Blob,edit?:BackEdit)=>void,remove:()=>void,busy:boolean,affected:boolean}){
  const [target,setTarget]=useState<Section>(piece?sectionOf(piece):section)
  const [kind,setKind]=useState(piece?.kind||"")
  const [example,markExample]=useState(!!piece?.typeExample)
  const [backEdit,changeBack]=useState<BackEdit>()
  const [backOpen,openBack]=useState(false)
  const [onBody,tryDraft]=useState(false)
  const [newId]=useState(()=>crypto.randomUUID())
  const [suggestion,suggest]=useState<TypeHint>()
  const chosen=useRef(!!piece)
  const [manualType,setManualType]=useState(!!piece)
  const chosenColor=useRef(!!piece)
  function chooseType(type:string){chosen.current=true;setManualType(true);setKind(type)}
  const [lay,setLay]=useState<FlatLay|undefined>(piece?.flatLay)
  const [fromPerson,rememberSource]=useState(!!piece?.flatLay)
  function detect(image:Processed,person=false,keepView=false){
    markExample(false)
    const outline=person&&image.cutout?describeCutout(image.alpha,image.source.width,image.source.height):undefined
    rememberSource(person)
    if(!keepView)setLay(outline?automaticLay():undefined)
    const selected=image.cutout??image.original
    if(!chosenColor.current)setColor(selected.color)
    const hint=wornHint(identify(selected,image.sourceName??"",pieces.filter(p=>p.id!==piece?.id)),outline)
    suggest(hint)
    if(!chosen.current)setKind(hint.kind)
  }
  const [price,setPrice]=useState(piece?.price?.toString()??"")
  const [brand,setBrand]=useState(piece?.brand||"")
  const [size,setSize]=useState(piece?.size||"")
  const [rawCm,setCm]=useState<SizeInput>(()=>Object.fromEntries(Object.entries(piece?.garment??{}).map(([k,v])=>[k,String(v)])))
  const [name,setName]=useState(piece?.name||"")
  const [color,setColor]=useState<Color>(piece?.color||"White")
  const [fabric,setFabric]=useState(piece?.fabricFamily)
  const [fit,setFit]=useState<Piece["fit"]>(piece?.fit||"Regular")
  const [pattern,setPattern]=useState<Piece["pattern"]>(piece?.pattern||"Solid")
  const [photo,setPhoto]=useState<Processed>()
  const [vector,showVector]=useState(false)
  const [refine,editMask]=useState<"brush"|"worn">()
  const [pending,stage]=useState<Processed>()
  const [worn,wear]=useState(entry==="worn")
  const [enterLink,openLink]=useState(entry==="link")
  const [url,typeLink]=useState("")
  const abort=useRef<AbortController|null>(null)
  const mounted=useRef(true)
  useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false;abort.current?.abort()}},[])
  const [changed,dirty]=useState(false)
  const [confirmBulk,askBulk]=useState<File[]>()
  function switchToBulk(files:File[]){
    if(!bulk||working||busy)return
    if(unsaved)askBulk(files)
    else bulk(files,target,worn)
  }
  const [working,setWorking]=useState(false)
  const [error,setError]=useState("")
  const [deleting,setDeleting]=useState(false)
  const [reloadPrompt,promptReload]=useState(false)
  const [picks,pick]=useState<EditPick>({})
  const input=useRef<HTMLInputElement>(null)
  const group=groupOf(kind)
  const canDrape=!!kind&&group!=="Shoes"&&group!=="Accessories"
  const fabricFamily=canDrape?fabric:undefined
  const {garment,errors}=parseCm(rawCm,group,kind)
  const outline=useMemo(()=>photo?.cutout?describeCutout(photo.alpha,photo.source.width,photo.source.height):undefined,[photo])
  const supported=layShape(kind)
  const flatLay=useMemo(()=>{
    if(!lay||!supported||photo&&!outline)return
    if(supported==="short"||(!lay.printAngle&&!lay.printScale))return lay
    return {version:lay.version,axis:lay.axis,width:lay.width}
  },[lay,supported,photo,outline])
  const flat=useFlatPreview(photo?.cutout?.blob,kind,flatLay)
  const useShirt=()=>{
    if(name===color+" "+kind.toLowerCase())setName("")
    chooseType("Dress shirt")
    setLay(lay??automaticLay())
  }
  // Switching the input convention alone doesn't change the saved piece.
  const snapshot=JSON.stringify([target,kind,example,price,brand,size,errors.length?rawCm:garment,name,color,fit,pattern,fabricFamily,flatLay])
  const initial=useRef(snapshot)
  const unsaved=!!backEdit||changed||initial.current!==snapshot||!!pending||!!(enterLink&&url.trim())
  const current=photo?.cutout||photo?.original
  const outlineKey=changed?current?.quality?.key:piece?.imageKey??current?.quality?.key
  const src=flat.url||current?.url||(piece&&picture(piece))
  const warning=changed?concerns(current?.quality,kind,!!photo?.cutout):[]
  const match=changed?duplicate(current?.quality?.key,pieces,piece?.id):undefined
  const raw=photo?.original.url,clean=photo?.cutout?.url,view=flat.url||clean
  useEffect(()=>()=>{if(raw)URL.revokeObjectURL(raw)},[raw])
  useEffect(()=>()=>{if(clean)URL.revokeObjectURL(clean)},[clean])
  const stored=piece&&picture(piece)
  useEffect(()=>{
    if(!stored)return
    let live=true
    setWorking(true)
    storedPhoto(stored).then(file=>processPhoto(file,true)).then(data=>{
      if(live)setPhoto(data)
      else {URL.revokeObjectURL(data.original.url);if(data.cutout)URL.revokeObjectURL(data.cutout.url)}
    }).catch(()=>{if(live)setError("Couldn’t load the photo. Replace it to change the cutout.")})
      .finally(()=>{if(live)setWorking(false)})
    return ()=>{live=false}
  },[stored])
  const candidate=pending||photo
  const transient=useRef<Processed|undefined>(undefined)
  function discard(){
    const data=transient.current
    if(data){URL.revokeObjectURL(data.original.url);if(data.cutout)URL.revokeObjectURL(data.cutout.url)}
    transient.current=undefined
  }
  useEffect(()=>()=>discard(),[])
  async function load(file?:File|string){
    if(working||busy)return
    if(!file){setError("Drop an image file or use a direct HTTPS image link.");return}
    const problem=typeof file==="string"?addressProblem(file):photoProblem(file)
    if(problem){setError(problem);return}
    if(typeof file==="string"&&!navigator.onLine){setError("You’re offline. Reconnect or choose a photo from this device.");return}
    tryDraft(false);setWorking(true);setError("")
    try{
      let blob:Blob
      if(typeof file==="string"){
        abort.current=new AbortController()
        const res=await fetch("/api/import-photo",{method:"POST",headers:{"Content-Type":"text/plain","x-drape":"import-photo"},body:file.trim(),cache:"no-store",signal:AbortSignal.any([abort.current.signal,AbortSignal.timeout(20000)])})
        if(!res.ok){
          const data=await res.json().catch(()=>({}))
          setError(res.status===401?"Sign in again to import a photo.":data.message||"Couldn’t load that link. Try another image.")
          return
        }
        blob=await res.blob()
      }else blob=file
      const result=await processPhoto(blob)
      result.sourceName=typeof file==="string"?new URL(file.trim()).pathname.split("/").at(-1):file.name
      if(!mounted.current||abort.current?.signal.aborted){transient.current=result;discard();return}
      openLink(false);typeLink("");showVector(false)
      if(worn){transient.current=result;stage(result);editMask("worn")}
      else{setPhoto(result);dirty(true);detect(result)}
    }catch(e){
      if(!mounted.current||abort.current?.signal.aborted)return
      setError(e instanceof Error&&e.name==="TimeoutError"?"Import timed out. Retry the link or upload a file.":typeof file==="string"?"Couldn’t open this photo. Some sites block imports. Try another link or upload the file.":"Couldn’t read this photo. Try a JPG, PNG, AVIF or WebP under 30 MB.")
    }finally{abort.current=null;if(mounted.current)setWorking(false)}
  }
  if(refine&&candidate)return <div data-unsaved="true"><Refine image={candidate} worn={refine==="worn"} cancel={()=>{discard();stage(undefined);editMask(undefined)}} done={(alpha,cutout)=>{
    if(pending?.cutout)URL.revokeObjectURL(pending.cutout.url)
    detect({...candidate,alpha,cutout},refine==="worn"||fromPerson,refine==="brush")
    transient.current=undefined;stage(undefined)
    setPhoto({...candidate,alpha,cutout});editMask(undefined);dirty(true);setError("")
  }}/></div>
  if(deleting)return <div className="inset">
    <h2>Move this item to Trash?</h2><p className="muted">{piece?.name} and its photos stay in Trash until you empty it. Linked calendar items{affected?" and saved outfits":""} will be hidden. Restore it in Wardrobe → Manage → Trash.</p>
    <div className="footer"><button className="btn outline" onClick={()=>setDeleting(false)}>Cancel</button><button className="btn danger" disabled={busy} onClick={remove}>Move to Trash</button></div>
  </div>
  const label=kind?color+" "+kind.toLowerCase():"Item name"
  const hint=flat.busy?"Preparing flat lay…":flat.failed?"Choose Cutout or refine the edges.":itemHint(busy,working,enterLink&&!!url.trim(),!shopping&&!src,kind,!!errors.length)
  const eligible=!!kind&&supportsBack(group)&&!shopping
  const panelPiece:Piece={...piece,flatLay,id:piece?.id??newId,name:name.trim()||label,kind,group,pattern,color,fit,fabricFamily,section:target,size:size.trim(),brand:brand.trim(),garment}
  const previewable=!shopping&&!!src&&!!kind&&!working&&!enterLink
  const showDraft=previewable&&onBody
  const draft:Piece={flatLay,id:piece?.id||newId,imageKey:changed||example?outlineKey:piece?.imageKey,typeExample:!shopping&&example||undefined,section:target,price:price?Number(price):undefined,brand:brand.trim()||undefined,size:size.trim()||undefined,garment,name:name.trim()||label,kind,group,color,pattern,fit,fabricFamily,fitNote:piece?.kind===kind&&(piece.size??"")===size.trim()&&(piece.brand??"")===brand.trim()?piece?.fitNote:undefined,photo:piece?.photo,unavailable:piece?.unavailable}
  const latest=piece&&!shopping?pieces.find(p=>p.id===piece.id):undefined
  const guard=piece&&!shopping?reviewEdit(piece,latest,draft,picks):undefined
  const blocked=guard&&(!("ready" in guard)||!guard.ready)
  const review=guard&&guard.status!=="same"
  return <>
  {!shopping&&<TourButton topic={piece?"edit":"add"} place="dialog"/>}
  {reloadPrompt&&latest&&reload&&<Modal title="Load saved item?" close={()=>promptReload(false)}>
    <div className="inset"><h2>Load saved item?</h2>
      <p className="muted">This discards the edits and any new photos in this form. The saved item stays in your wardrobe.</p>
      <div className="footer"><button className="btn outline" autoFocus onClick={()=>promptReload(false)}>Keep editing</button>
        <button className="btn danger" disabled={busy} onClick={()=>reload(latest)}>Discard edits and load</button></div>
    </div></Modal>}
  {backOpen&&eligible&&<BackDialog piece={panelPiece} initial={backEdit} close={()=>openBack(false)}
    apply={next=>{changeBack(next);openBack(false)}}/>}
  {confirmBulk&&bulk&&<Modal title="Switch to bulk add?" close={()=>askBulk(undefined)}>
    <div className="inset"><h2>Switch to bulk add?</h2><p className="muted">Switching will discard the unsaved item in this editor.</p>
      <div className="footer"><button autoFocus className="btn outline" onClick={()=>askBulk(undefined)}>Keep editing</button>
        <button className="btn danger" onClick={()=>bulk(confirmBulk,target,worn)}>Discard and switch</button></div>
    </div>
  </Modal>}<form data-unsaved={unsaved} className="inset item-editor" onSubmit={e=>{e.preventDefault()
    if(working||busy||flat.busy||flat.failed)return
    if(enterLink&&url.trim()){void load(url);return}
    if(!shopping&&!src){setError("Add a photo to get started.");return}
    if(!kind){setError("Choose an item type first.");return}
    if(errors.length)return
    if(guard&&(!("ready" in guard)||!guard.ready))return
    submit(guard?.piece??draft,changed?current?.blob:undefined,eligible?backEdit:undefined)
  }}>
    <div className="editor-title"><h2>{shopping?"What are you considering?":piece?"Edit item":"Add an item"}</h2></div>
    <p className="muted">{shopping?"Choose the item type, color and fit. Photo and price are optional. Checking an item keeps it out of your wardrobe.":piece?"Update this piece in your wardrobe.":"Upload a photo or paste a link, then check the suggested type and color. For clothing on a person, choose Worn photo first."}</p>
    <div className="editor with-size">
      <section className="photo-field">
        <div className="segments source-kind" role="group" aria-label="Photo type">
          <button type="button" disabled={working} aria-pressed={!worn} onClick={()=>wear(false)}><Shirt size={16}/>Single item</button>
          <button type="button" disabled={working} aria-pressed={worn} onClick={()=>{wear(true);if(photo)editMask("worn")}}><ScanLine size={16}/>Worn photo</button>
        </div>
        <input type="file" multiple={!!bulk} accept="image/*" aria-label="Choose a photo" hidden ref={input} onChange={e=>{
          const files=Array.from(e.target.files??[])
          if(bulk&&files.length>1)switchToBulk(files)
          else if(files[0])load(files[0])
          e.target.value=""
        }}/>
        {previewable&&<div className="segments draft-tabs" role="group" aria-label="Item preview">
          <button type="button" aria-pressed={!showDraft} onClick={()=>tryDraft(false)}>Photo</button>
          <button type="button" aria-pressed={showDraft} onClick={()=>tryDraft(true)}><PersonStanding size={16}/>Preview on avatar</button>
        </div>}
        {showDraft?<DraftPreview piece={panelPiece} cutout={view} avatar={avatarSection} profile={profiles[avatarSection]} rear={eligible?backEdit:undefined} start3D={preview3D} invalid={!!errors.length} returnToPhoto={()=>tryDraft(false)}/>:
        <button type="button" disabled={working||busy} className={"upload"+(src?" loaded checker":"")} onClick={()=>input.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(working||busy)return;if(!e.dataTransfer.files.length&&!e.dataTransfer.getData("text/uri-list")){setError("Drop an image file here or paste a direct photo link.");return}if(bulk&&e.dataTransfer.files.length>1){switchToBulk(Array.from(e.dataTransfer.files));return}load(e.dataTransfer.files[0]||e.dataTransfer.getData("text/uri-list")?.split("\n").find(line=>line.startsWith("https://")))}}>
          {working?<LoaderCircle className="spin"/>:src?<>{vector&&view?<VectorPreview src={view}/>:<img alt="Preview" src={src}/>}<span className="replace"><Pencil size={15}/>Change photo</span></>:<><span className="camera"><ImagePlus size={29}/></span><strong>Upload photo</strong><small>{worn?"Mark the garment after upload":"Choose or drop a photo up to 30 MB"}</small></>}
        </button>}
        {error&&!enterLink&&<p role="alert" className="error upload-error">{error}</p>}
        {!showDraft&&!working&&clean&&outline&&supported&&<FlatControls print={supported==="short"} value={flatLay} change={setLay} busy={flat.busy} failed={flat.failed} download={flat.url}
          shirt={outline.collared&&supported!=="long"} correct={useShirt}/>}
        {!showDraft&&!working&&fromPerson&&clean&&(!outline||!supported)&&<p className="hint" role="status">
          {!outline?"The selection needs a clearer outline for a flat lay. You can still save the cutout.":!kind?"Choose a top, layer or bottom to see a flat lay.":"Flat lay is available for tops, layers and bottoms. This type keeps the cutout."}
        </p>}
        {bulk&&!showDraft&&<button type="button" disabled={working||busy} className="image-link" onClick={()=>switchToBulk([])}><Plus size={16}/>Bulk add photos</button>}
        {!showDraft&&<button type="button" disabled={working} onClick={()=>{openLink(!enterLink);setError("")}} aria-expanded={enterLink} className="image-link"><Link2 size={17}/>{enterLink?"Close image link":"Paste image link"}</button>}
        {enterLink&&<div className="link-form">
          <label className="field">Image address
            <span><input inputMode="url" autoFocus aria-label="Image address" autoComplete="off" value={url} maxLength={4096} disabled={working} onChange={e=>{setError("");typeLink(e.target.value)}} aria-invalid={!!error} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();if(url.trim())void load(url)}}} placeholder="https://…/shirt.webp"/>
            <button type="button" aria-label="Import photo" disabled={working||!url.trim()} onClick={()=>load(url)}><ArrowRight size={19}/></button></span>
          </label>
          {error&&<p role="alert" className="error upload-error">{error}</p>}
          <p className="hint">Use Copy image address. Public HTTPS images up to 4 MB. JPG, PNG, WebP or AVIF.</p>
        </div>}
        {photo&&!working&&!showDraft&&<>
          {match&&<p className="review-warning" role="status">Possible duplicate of <b>{match.name}</b>. Save to keep both.</p>}
          {match&&current&&<DuplicateReview current={current.url} name={match.name} source="In wardrobe" other={picture(match)}/>}
          {clean&&warning.length>0&&<p className="review-warning">{warning.join(" ")}</p>}
          {!clean&&<p className="art-warning">We couldn’t isolate this piece. Refine the edges to get an SVG. Try-on uses a basic shape until then.</p>}
          <div className="art-tools">
            {clean&&<div className="segments">
              <button type="button" aria-pressed={!vector} onClick={()=>showVector(false)}>{outline&&supported?"Image":"Cutout"}</button>
              <button type="button" aria-pressed={vector} onClick={()=>showVector(true)}>SVG</button>
            </div>}
            <button className="text" type="button" onClick={()=>editMask("brush")}><Pencil size={15}/>Refine cutout</button>
          </div>
        </>}
        {working&&abort.current&&<button type="button" className="text" onClick={()=>abort.current?.abort()}>Cancel import</button>}
        {eligible&&!working&&<PanelSummary piece={panelPiece} edit={backEdit} onOpen={()=>openBack(true)}/>}
        {!eligible&&(piece?.rear?.image||backEdit?.file)&&<p role="status" className="review-warning">This category has no torso panel. Saving it will remove the back photo.</p>}
      </section>
      <section className="fields">
        <div className="field">Item type<ChooseType value={kind} label="Item type" choose={chooseType} photo={current} hint={suggestion}/></div>
        <TypeSuggestion key={current?.url} quality={current?.quality} hint={suggestion} kind={kind} manual={manualType} confirm pick={chooseType}/>
        {!shopping&&<ExampleChoice kind={kind} imageKey={outlineKey} value={example} change={markExample}/>}
        <div className="field"><div>Color <span className="color-name">{color}</span></div>
          <div className="swatches">{colors.map(c=><button type="button" key={c} className="swatch" style={{background:palette[c]}} onClick={()=>{chosenColor.current=true;setColor(c)}} aria-pressed={c===color} aria-label={c} title={c}/>)}</div>
        </div>
        <div className="split">
          <Select label="Pattern" value={pattern} change={v=>setPattern(v as Piece["pattern"])}>{patterns.map(v=><option key={v}>{v}</option>)}</Select>
          {group!=="Shoes"&&group!=="Accessories"&&<Select label="Fit" value={fit} change={v=>setFit(v as Piece["fit"])}>{fits.map(v=><option key={v}>{v}</option>)}</Select>}
        </div>
        {canDrape&&<Select label="Fabric behavior" value={fabricFamily??""} change={v=>setFabric(v?v as FabricFamily:undefined)}>
          <option value="">Auto · {fabricNames[fabricFor(kind)]}</option>
          {fabricFamilies.map(v=><option key={v} value={v}>{fabricNames[v]}</option>)}
        </Select>}
        <div className="split">
          <label className="field">Name (optional)<input maxLength={70} value={name} placeholder={label} onChange={e=>setName(e.target.value)}/></label>
          <label className="field">Price (Rp)<input inputMode="numeric" placeholder="Optional" value={price?Number(price).toLocaleString("id-ID"):""} onChange={e=>setPrice(e.target.value.replace(/[^0-9]/g,"").slice(0,12))}/></label>
        </div>
        {!shopping&&(tagging||piece)&&<ItemTag section={target} change={setTarget} disabled={busy}/>}
        <SizeEditor item={{section:target,brand,size,kind,group}} pieces={pieces} body={profiles[avatarSection]?.measurements} usual={profiles[avatarSection]}
          brand={setBrand} size={setSize} raw={rawCm} change={setCm}/>
      </section>
    </div>
    {piece&&(target!==sectionOf(piece)||piece.group!==group||piece.kind!==kind)&&<p className="hint">If a calendar outfit can no longer include this piece, it will lose the piece and its wear record.</p>}

    {affected&&piece?.group!==group&&<p className="error">Changing category will remove saved outfits containing this piece.</p>}
    {review&&<section className="edit-review" aria-label="Newer wardrobe changes">
      <b role="status">{guard.status==="removed"?"This piece is no longer in your wardrobe.":"This piece changed while you were editing."}</b>
      {guard.status==="removed"?<p>Your draft is still here. Check Trash before adding the piece again.</p>:
        guard.status==="conflict"?<p>Updated fields include {guard.fields.join(", ")}. Check your draft before loading the saved version. Saving is paused to protect the newer details.</p>:
        <>
          {guard.matching&&<p>Matching will stay {latest?.unavailable?"paused":"on"} for this item.</p>}
          {guard.fields.map(f=>f.both?<fieldset key={f.field}><legend>Choose a {f.label.toLowerCase()}</legend>
            {(["saved","mine"] as const).map(side=><label key={side}>
              <input type="radio" name={"choose-"+f.field} checked={side===f.side} onChange={()=>pick(old=>({...old,[f.field]:{side,key:f.key}}))}/>
              <span>{side==="saved"?"Saved":"My edit"} · <strong>{f[side]}</strong></span>
            </label>)}
          </fieldset>:<p key={f.field}>Keeping the updated {f.label.toLowerCase()} · <strong>{f.saved}</strong></p>)}
        </>}
      {latest&&reload&&<button type="button" disabled={busy||working} className="text" onClick={()=>promptReload(true)}>Load saved version</button>}
    </section>}
    <div className="footer editor-actions">
      <span role="status" id="item-hint">{blocked?"Review the changes above.":hint}</span>
      {piece&&!shopping&&<button type="button" className="text delete" disabled={review||busy} onClick={()=>setDeleting(true)}><Trash2 size={17}/>Delete</button>}
      <button disabled={!!hint||blocked} aria-describedby="item-hint" type="submit" className="btn primary">{busy?<LoaderCircle className="spin" size={19}/>:piece?<Check size={19}/>:<Plus size={19}/>}{shopping?"Check my wardrobe":review?"Save reviewed changes":piece?target===section?"Save changes":"Move to "+target:"Add to wardrobe"}</button>
    </div>
  </form></>
}
