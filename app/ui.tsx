"use client"
import {useEffect,useRef,useState, type ReactNode} from "react"
import {ChevronDown, CalendarPlus, PersonStanding, Check, X, Sparkles, Heart, Shirt, Glasses, SportShoe, Search, Camera, Pencil, Plus, LoaderCircle, Trash2, ImagePlus, Link2, ScanLine, ArrowRight} from "lucide-react"
import {sections, sectionOf, type Section, groups, kinds, palette, colors, fits, patterns, groupOf, picture, type Piece, type Group, type Color} from "./catalog"
import {processPhoto,storedPhoto,type Processed} from "./photo"
import {useArt,VectorPreview} from "./art"
import {Favorite} from "./favorites"
import {Refine} from "./refine"
import {SizeEditor} from "./size-ui"
import {parseCm,sizeText,type SizeInput} from "./sizing"
import {defaults,dimensions,type Profile} from "./closet"
import {boundsFor} from "./fit"
import {Tailored,Footwear,Accessory} from "./tailor"
import type {Look} from "./style"

export {Brand} from "./brand"
export function SectionSwitch({section,change,disabled=false}:{section:Section,change:(next:Section)=>void,disabled?:boolean}){
  return <div className="sections" role="group" aria-label="Wardrobe section">
    {sections.map(s=><button type="button" key={s} disabled={disabled} aria-pressed={section===s} onClick={()=>{if(s!==section)change(s)}}>{s}</button>)}
  </div>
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
  if(!p.photo||src&&failed===src)return <PieceDrawing p={{...p,photo:undefined}}/>
  const Icon=p.group==="Shoes"?SportShoe:p.group==="Accessories"?Glasses:Shirt
  if(!src) return <Icon size={70} color="#363636" strokeWidth={1} fill={palette[p.color]}/>
  return <img alt={p.name} src={src} draggable="false" onError={()=>fail(src)}/>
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
export function Modal({title,close,children,wide=false}:{title:string,close:()=>void,children:ReactNode,wide?:boolean}){
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const el=ref.current!
    el.showModal()
    document.body.style.overflow="hidden"
    return ()=>{el.close();document.body.style.overflow=""}
  },[])
  return <dialog aria-label={title} ref={ref} className={wide?"wide":""} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget)close()}}>
    <div className="dialog-body">
      <button className="close icon" aria-label="Close" onClick={close}><X size={20}/></button>
      {children}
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
  return <div className={"menu "+className} ref={wrap} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false)}} onKeyDown={e=>{if(e.key==="Escape")setOpen(false)}}>
    <button type="button" className="trigger" aria-expanded={open} onClick={()=>setOpen(!open)}>{icon}{label}<ChevronDown size={15}/></button>
    {open&&<div className="pop">{options.map(v=><button type="button" key={v} onClick={()=>{onPick(v);setOpen(false)}}>{v}{v===value&&<Check size={16}/>}</button>)}</div>}
  </div>
}
export function ItemTile({piece,click,mini=false,showSample=false,selected}:{selected?:boolean,piece:Piece,click:()=>void,mini?:boolean,showSample?:boolean}){
  return <div className="tile piece-wrap"><button className={"tile"+(piece.unavailable?" unavailable":"")} onClick={click} aria-pressed={selected} aria-label={piece.name}>
    <div className="thumbnail"><PieceImage p={piece}/>{piece.unavailable?<span className="tag">Paused</span>:showSample&&piece.sample?<span className="tag">Sample</span>:null}</div>
    {!mini&&<div className="tile-label"><span className="color" style={{backgroundColor:palette[piece.color]}}/>{piece.name}</div>}
    {!mini&&sizeText(piece)&&<div className="size-meta">{sizeText(piece)}</div>}
  </button>{!mini&&selected===undefined&&<Favorite p={piece}/>}</div>
}
export function matchesSearch(p:Piece,term:string){
  const values=[p.name,p.color,p.kind,p.pattern,p.brand,p.size,p.fit,p.group].join(" ").toLowerCase()
  return term.toLowerCase().trim().split(/\s+/).every(word=>values.includes(word))
}
export function SearchBox({term,change,label="Search items"}:{term:string;change:(text:string)=>void;label?:string}){
  return <div className="search">
    <Search size={18}/><input value={term} placeholder={label} aria-label={label} onChange={e=>change(e.target.value)}
      onKeyDown={e=>{if(e.key==="Escape"&&term){e.preventDefault();e.stopPropagation();change("")}}}/>
    {term&&<button type="button" aria-label="Clear search" className="clear-query" onClick={()=>change("")}><X size={16}/></button>}
  </div>
}
type Manage={save:(pieces:Piece[],paused:boolean)=>Promise<boolean>;busy:boolean}
export function Collection({items,choose,mini=false,mixed=false,add,selected,manage}:{manage?:Manage;selected?:string[];items:Piece[],choose:(p:Piece)=>void,mini?:boolean,mixed?:boolean,add?:()=>void}){
  const [group,setGroup]=useState<Group|"All">("All")
  const [term,setTerm]=useState("")
  const [status,setStatus]=useState<"All items"|"Available"|"Paused">("All items")
  const [picking,setPicking]=useState(false)
  const [ids,pick]=useState<string[]>([])
  const filtered=items.filter(p=>(group==="All"||p.group===group)&&matchesSearch(p,term)
    &&(status==="All items"||!!p.unavailable===(status==="Paused"))&&(!picking||!p.sample))
  const chosen=items.filter(p=>!p.sample&&ids.includes(p.id))
  const every=filtered.length>0&&filtered.every(p=>ids.includes(p.id))
  const hidden=chosen.filter(p=>!filtered.some(f=>f.id===p.id)).length
  function reset(){setTerm("");setGroup("All");setStatus("All items")}
  function toggle(){setPicking(!picking);pick([])}
  function change(p:Piece){pick(ids.includes(p.id)?ids.filter(id=>id!==p.id):[...ids,p.id])}
  async function update(paused:boolean){
    if(await manage?.save(chosen.filter(p=>!!p.unavailable!==paused),paused))toggle()
  }
  return <>
    <div className={"collection-bar"+(mini?" small":"")}>
      <div className="pills">{(["All",...groups.filter(g=>g!=="One-pieces"||items.some(p=>p.group===g))] as const).map(g=><button className="pill" aria-pressed={group===g} key={g} onClick={()=>setGroup(g)}>{g}</button>)}</div>
      <SearchBox term={term} change={setTerm}/>
    </div>
    {manage&&<div className="closet-filter">
      <Menu className="availability" value={status} label={status+" · "+filtered.length} options={["All items","Available","Paused"] as const} onPick={setStatus}/>
      <button className="text" onClick={toggle}>{picking?"Cancel":"Select items"}</button>
    </div>}
    {manage&&picking&&<div className="closet-batch">
      <span>Pause matching to keep clothes out of suggestions. Only your own pieces can be selected.</span>
      <button className="text" disabled={!filtered.length} onClick={()=>pick(every?ids.filter(id=>!filtered.some(p=>p.id===id)):[...new Set([...ids,...filtered.map(p=>p.id)])])}>{every?"Deselect shown":"Select shown"}</button>
    </div>}
    {filtered.length===0?<div className="no-result">No matching items. <button className="text" onClick={reset}>Clear filters</button></div>:
    <div className={"collection"+(mini?" picker":"")}>
      {add&&!picking&&<button className="new-tile" onClick={add}><span><Plus/>Add item</span></button>}
      {filtered.map(p=><ItemTile piece={p} key={p.id} click={()=>picking?change(p):choose(p)} showSample={mixed} selected={picking?ids.includes(p.id):selected?.includes(p.id)}/>)}
    </div>}
    {manage&&picking&&<div className="selection-dock">
      <b role="status">{chosen.length} selected{hidden>0?" ("+hidden+" hidden)":""}</b>
      <button className="text" onClick={toggle}>Cancel</button>
      <button className="btn outline" disabled={manage.busy||chosen.length>100||!chosen.some(p=>p.unavailable)} onClick={()=>update(false)}>Resume</button>
      <button className="btn primary" disabled={manage.busy||chosen.length>100||!chosen.some(p=>!p.unavailable)} onClick={()=>update(true)}>Pause</button>
      {chosen.length>100&&<small>Select up to 100 pieces at once.</small>}
    </div>}
  </>
}
function Select({label,children,value,change}:{label:string,children:ReactNode,value:string,change:(value:string)=>void}){
  return <label className="field">{label}<span className="select"><select value={value} onChange={e=>change(e.target.value)}>{children}</select><ChevronDown size={16}/></span></label>
}
export function EditItem({section,piece,submit,remove,busy,affected,pieces,profiles,shopping=false,bulk}:{bulk?:(files:File[],target:Section,worn:boolean)=>void;shopping?:boolean;pieces:Piece[],profiles:Partial<Record<Section,Profile>>,section:Section,piece?:Piece,submit:(p:Piece,file?:Blob)=>void,remove:()=>void,busy:boolean,affected:boolean}){
  const [target,setTarget]=useState<Section>(piece?sectionOf(piece):section)
  const [kind,setKind]=useState(piece?.kind||"T-shirt")
  const [price,setPrice]=useState(piece?.price?.toString()??"")
  const [brand,setBrand]=useState(piece?.brand||"")
  const [size,setSize]=useState(piece?.size||"")
  const [rawCm,setCm]=useState<SizeInput>(()=>Object.fromEntries(Object.entries(piece?.garment??{}).map(([k,v])=>[k,String(v)])))
  const [name,setName]=useState(piece?.name||"")
  const [color,setColor]=useState<Color>(piece?.color||"White")
  const [fit,setFit]=useState<Piece["fit"]>(piece?.fit||"Regular")
  const [pattern,setPattern]=useState<Piece["pattern"]>(piece?.pattern||"Solid")
  const [photo,setPhoto]=useState<Processed>()
  const [vector,showVector]=useState(false)
  const [refine,editMask]=useState<"brush"|"worn">()
  const [pending,stage]=useState<Processed>()
  const [worn,wear]=useState(false)
  const [enterLink,openLink]=useState(false)
  const [url,typeLink]=useState("")
  const abort=useRef<AbortController|null>(null)
  const mounted=useRef(true)
  useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false;abort.current?.abort()}},[])
  const [changed,dirty]=useState(false)
  const [working,setWorking]=useState(false)
  const [error,setError]=useState("")
  const [deleting,setDeleting]=useState(false)
  const input=useRef<HTMLInputElement>(null)
  const current=photo?.cutout||photo?.original
  const src=current?.url||(piece&&picture(piece))
  const group=groupOf(kind)
  const {garment,errors}=parseCm(rawCm,group,kind)
  const raw=photo?.original.url,clean=photo?.cutout?.url
  useEffect(()=>()=>{if(raw)URL.revokeObjectURL(raw)},[raw])
  useEffect(()=>()=>{if(clean)URL.revokeObjectURL(clean)},[clean])
  const stored=piece&&picture(piece)
  useEffect(()=>{
    if(!stored)return
    let live=true
    setWorking(true)
    storedPhoto(stored).then(processPhoto).then(data=>{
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
    if(!file||working||busy)return
    setWorking(true);setError("")
    try{
      let blob:Blob
      if(typeof file==="string"){
        abort.current=new AbortController()
        const res=await fetch("/api/import-photo",{method:"POST",headers:{"Content-Type":"text/plain","x-drape":"import-photo"},body:file.trim(),cache:"no-store",signal:abort.current.signal})
        if(!res.ok){
          const data=await res.json().catch(()=>({}))
          setError(res.status===401?"Sign in again to import a photo.":data.message||"Couldn’t load that link. Try another image.")
          return
        }
        blob=await res.blob()
      }else blob=file
      const result=await processPhoto(blob)
      if(!mounted.current){transient.current=result;discard();return}
      openLink(false);typeLink("");showVector(false)
      if(worn){transient.current=result;stage(result);editMask("worn")}
      else{setPhoto(result);dirty(true);setColor((result.cutout||result.original).color)}
    }catch{if(mounted.current)setError(typeof file==="string"?"Couldn’t open this photo. Some sites block direct imports. Try another link or upload the file.":"Please choose a JPG, PNG, AVIF or WebP photo under 30 MB.")}
    finally{if(mounted.current)setWorking(false)}
  }
  if(refine&&candidate)return <Refine image={candidate} worn={refine==="worn"} cancel={()=>{discard();stage(undefined);editMask(undefined)}} done={(alpha,cutout)=>{
    if(pending?.cutout)URL.revokeObjectURL(pending.cutout.url)
    if(pending||refine==="worn"||!piece)setColor(cutout.color)
    transient.current=undefined;stage(undefined)
    setPhoto({...candidate,alpha,cutout});editMask(undefined);dirty(true);setError("")
  }}/>
  if(deleting)return <div className="inset">
    <h2>Delete this item?</h2><p className="muted">{piece?.name} and its photo will be removed, including this piece’s calendar history.{affected?" This will also remove outfits saved with this item.":""}</p>
    <div className="footer"><button className="btn outline" onClick={()=>setDeleting(false)}>Cancel</button><button className="btn danger" disabled={busy} onClick={remove}>Delete item</button></div>
  </div>
  const label=color+" "+kind.toLowerCase()
  return <form className="inset" onSubmit={e=>{e.preventDefault()
    if(working||busy)return
    if(enterLink&&url.trim()){void load(url);return}
    if(!shopping&&!src){setError("Add a photo to get started.");return}
    if(errors.length)return
    submit({id:piece?.id||crypto.randomUUID(),section:target,price:price?Number(price):undefined,brand:brand.trim()||undefined,size:size.trim()||undefined,garment,name:name.trim()||label,kind,group,color,pattern,fit,fitNote:piece?.kind===kind&&(piece.size??"")===size.trim()&&(piece.brand??"")===brand.trim()?piece?.fitNote:undefined,photo:piece?.photo,unavailable:piece?.unavailable},changed?current?.blob:undefined)
  }}>
    <div className="editor-title"><h2>{shopping?"What are you considering?":piece?"Edit item":"Add an item"}</h2>{!shopping&&<SectionSwitch section={target} change={setTarget} disabled={busy}/>}</div>
    <p className="muted">{shopping?"Choose the item type, color and fit. Photo and price are optional. Checking an item keeps it out of your wardrobe.":piece?"Update this piece in your wardrobe.":"Choose a photo or paste an image link. For a piece on a person, select Worn photo first."}</p>
    <div className="editor with-size">
      <section className="photo-field">
        <div className="segments source-kind" role="group" aria-label="Photo type">
          <button type="button" disabled={working} aria-pressed={!worn} onClick={()=>wear(false)}><Shirt size={16}/>Single item</button>
          <button type="button" disabled={working} aria-pressed={worn} onClick={()=>{wear(true);if(photo)editMask("worn")}}><ScanLine size={16}/>Worn photo</button>
        </div>
        <input type="file" multiple={!!bulk} accept="image/*" aria-label="Choose a photo" hidden ref={input} onChange={e=>{
          const files=Array.from(e.target.files??[])
          if(bulk&&files.length>1)bulk(files,target,worn)
          else load(files[0])
          e.target.value=""
        }}/>
        <button type="button" disabled={working} className={"upload"+(src?" loaded checker":"")} onClick={()=>input.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(bulk&&e.dataTransfer.files.length>1){bulk(Array.from(e.dataTransfer.files),target,worn);return}load(e.dataTransfer.files[0]||e.dataTransfer.getData("text/uri-list")?.split("\n").find(line=>line.startsWith("https://")))}}>
          {working?<LoaderCircle className="spin"/>:src?<>{vector&&clean?<VectorPreview src={clean}/>:<img alt="Preview" src={src}/>}<span className="replace"><Pencil size={15}/>Change photo</span></>:<><span className="camera"><ImagePlus size={29}/></span><strong>Upload photo</strong><small>{worn?"Mark the garment after upload":"Choose a file or drop it here"}</small></>}
        </button>
        {bulk&&<button type="button" disabled={working} className="image-link" onClick={()=>bulk([],target,worn)}><Plus size={16}/>Bulk add photos</button>}
        <button type="button" disabled={working} onClick={()=>{openLink(!enterLink);setError("")}} aria-expanded={enterLink} className="image-link"><Link2 size={17}/>{enterLink?"Close image link":"Paste image link"}</button>
        {enterLink&&<div className="link-form">
          <label className="field">Image address
            <span><input inputMode="url" autoFocus aria-label="Image address" autoComplete="off" value={url} maxLength={4096} disabled={working} onChange={e=>typeLink(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();if(url.trim())void load(url)}}} placeholder="https://…/shirt.webp"/>
            <button type="button" aria-label="Import photo" disabled={working||!url.trim()} onClick={()=>load(url)}><ArrowRight size={19}/></button></span>
          </label>
          <p className="hint">Use Copy image address. Public HTTPS images up to 4 MB. JPG, PNG, WebP or AVIF.</p>
        </div>}
        {photo&&!working&&<>
          {!clean&&<p className="art-warning">We couldn’t isolate this piece. Refine the edges to get an SVG. Try-on uses a basic shape until then.</p>}
          <div className="art-tools">
            {clean&&<div className="segments">
              <button type="button" aria-pressed={!vector} onClick={()=>showVector(false)}>Cutout</button>
              <button type="button" aria-pressed={vector} onClick={()=>showVector(true)}>SVG</button>
            </div>}
            <button className="text" type="button" onClick={()=>editMask("brush")}><Pencil size={15}/>Refine cutout</button>
          </div>
        </>}
        {error&&<p role="alert" className="error">{error}</p>}
      </section>
      <section className="fields">
        <Select label="Item type" value={kind} change={setKind}>{groups.map(g=><optgroup label={g} key={g}>{Object.keys(kinds[g]).map(k=><option key={k}>{k}</option>)}</optgroup>)}</Select>
        <div className="field"><div>Color <span className="color-name">{color}</span></div>
          <div className="swatches">{colors.map(c=><button type="button" key={c} className="swatch" style={{background:palette[c]}} onClick={()=>setColor(c)} aria-pressed={c===color} aria-label={c} title={c}/>)}</div>
        </div>
        <div className="split">
          <Select label="Pattern" value={pattern} change={v=>setPattern(v as Piece["pattern"])}>{patterns.map(v=><option key={v}>{v}</option>)}</Select>
          {group!=="Shoes"&&group!=="Accessories"&&<Select label="Fit" value={fit} change={v=>setFit(v as Piece["fit"])}>{fits.map(v=><option key={v}>{v}</option>)}</Select>}
        </div>
        <div className="split">
          <label className="field">Name (optional)<input maxLength={70} value={name} placeholder={label} onChange={e=>setName(e.target.value)}/></label>
          <label className="field">Price (Rp)<input inputMode="numeric" placeholder="Optional" value={price?Number(price).toLocaleString("id-ID"):""} onChange={e=>setPrice(e.target.value.replace(/[^0-9]/g,"").slice(0,12))}/></label>
        </div>
        <SizeEditor item={{section:target,brand,size,kind,group}} pieces={pieces} body={profiles[target]?.measurements}
          brand={setBrand} size={setSize} raw={rawCm} change={setCm}/>
      </section>
    </div>
    {piece&&(target!==sectionOf(piece)||piece.group!==group||piece.kind!==kind)&&<p className="hint">If a calendar outfit can no longer include this piece, it will lose the piece and its wear record.</p>}
    {affected&&piece&&piece.group===group&&target!==sectionOf(piece)&&<p className="error">Saved looks with this item will be hidden until all their pieces are in the same section.</p>}
    {affected&&piece?.group!==group&&<p className="error">Changing category will remove saved outfits containing this piece.</p>}
    <div className="footer">
      {piece&&!shopping&&<button type="button" className="text delete" onClick={()=>setDeleting(true)}><Trash2 size={17}/>Delete</button>}
      <button disabled={busy||working||errors.length>0||(enterLink&&!!url.trim())} type="submit" className="btn primary">{busy?<LoaderCircle className="spin" size={19}/>:piece?<Check size={19}/>:<Plus size={19}/>}{shopping?"Check my wardrobe":piece?target===section?"Save changes":"Move to "+target:"Add to wardrobe"}</button>
    </div>
  </form>
}
