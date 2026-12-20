"use client"
import {useEffect,useRef,useState, type ReactNode} from "react"
import {ChevronDown, Check, X, Sparkles, Heart, Shirt, Glasses, SportShoe, Search, Camera, Pencil, Plus, LoaderCircle, Trash2, ImagePlus} from "lucide-react"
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

export function Brand(){
  return <span className="brand">
    <svg viewBox="0 0 50 44" width="44" fill="none" aria-hidden="true">
      <path d="M18.4 12.1a6.3 6.3 0 1 1 9.8 5.2c-3 1.7-3.5 2.4-3.5 5.6L4.9 34.1c-2.7 1.6-1.4 5 1.1 5h38c2.6 0 3.8-3.4 1.1-5L24.7 22.9" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M40.5 3.4q.85 6.4 6.8 7.15-5.95.95-6.8 7.3-.9-6.35-6.8-7.3 5.9-.75 6.8-7.15" fill="currentColor"/>
    </svg>Drape</span>
}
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
  if(!src&&p.sample&&!p.photo)return <PieceDrawing p={p}/>
  const Icon=p.group==="Shoes"?SportShoe:p.group==="Accessories"?Glasses:Shirt
  if(!src) return <Icon size={70} color="#363636" strokeWidth={1} fill={palette[p.color]}/>
  return <img alt={p.name} src={src} draggable="false"/>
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
export function LookCard({compare,note,look,index,liked,onLike,open,showOrigin=false}:{compare?:()=>void;note?:string;look:Look,index:number,liked:boolean,onLike:()=>void,open:()=>void,showOrigin?:boolean}){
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
    {compare&&<div className="compare-foot"><button className="text" onClick={compare}>+ Compare</button>{note&&<small>{note}</small>}</div>}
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
export function Collection({items,choose,mini=false,mixed=false,add,selected}:{selected?:string[];items:Piece[],choose:(p:Piece)=>void,mini?:boolean,mixed?:boolean,add?:()=>void}){
  const [group,setGroup]=useState<Group|"All">("All")
  const [term,setTerm]=useState("")
  const filtered=items.filter(p=>(group==="All"||p.group===group)&&[p.name,p.color,p.kind,p.pattern,p.brand,p.size].join(" ").toLowerCase().includes(term.trim().toLowerCase()))
  return <>
    <div className={"collection-bar"+(mini?" small":"")}>
      <div className="pills">{(["All",...groups.filter(g=>g!=="One-pieces"||items.some(p=>p.group===g))] as const).map(g=><button className="pill" aria-pressed={group===g} key={g} onClick={()=>setGroup(g)}>{g}</button>)}</div>
      <label className="search"><Search size={18}/><input value={term} placeholder="Search items" aria-label="Search items" onChange={e=>setTerm(e.target.value)}/></label>
    </div>
    {filtered.length===0?<div className="no-result">No matching items. <button className="text" onClick={()=>{setTerm("");setGroup("All")}}>Clear filters</button></div>:
    <div className={"collection"+(mini?" picker":"")}>
      {add&&<button className="new-tile" onClick={add}><span><Plus/>Add item</span></button>}
      {filtered.map(p=><ItemTile piece={p} key={p.id} click={()=>choose(p)} showSample={mixed} selected={selected?.includes(p.id)}/>)}
    </div>}
  </>
}
function Select({label,children,value,change}:{label:string,children:ReactNode,value:string,change:(value:string)=>void}){
  return <label className="field">{label}<span className="select"><select value={value} onChange={e=>change(e.target.value)}>{children}</select><ChevronDown size={16}/></span></label>
}
export function EditItem({section,piece,submit,remove,busy,affected,pieces,profiles,shopping=false}:{shopping?:boolean;pieces:Piece[],profiles:Partial<Record<Section,Profile>>,section:Section,piece?:Piece,submit:(p:Piece,file?:Blob)=>void,remove:()=>void,busy:boolean,affected:boolean}){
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
  const [refine,editMask]=useState(false)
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
  async function load(file?:File){
    if(!file||working)return
    setWorking(true);setError("")
    try{
      const result=await processPhoto(file)
      setPhoto(result);showVector(false);dirty(true)
      setColor((result.cutout||result.original).color)
    }catch{setError("Please choose a JPG, PNG or WebP photo under 30 MB.")}
    finally{setWorking(false)}
  }
  if(refine&&photo)return <Refine image={photo} cancel={()=>editMask(false)} done={(alpha,cutout)=>{
    setPhoto({...photo,alpha,cutout});editMask(false);dirty(true);setError("")
  }}/>
  if(deleting)return <div className="inset">
    <h2>Delete this item?</h2><p className="muted">{piece?.name} and its photo will be removed, including this piece’s calendar history.{affected?" This will also remove outfits saved with this item.":""}</p>
    <div className="footer"><button className="btn outline" onClick={()=>setDeleting(false)}>Cancel</button><button className="btn danger" disabled={busy} onClick={remove}>Delete item</button></div>
  </div>
  const label=color+" "+kind.toLowerCase()
  return <form className="inset" onSubmit={e=>{e.preventDefault()
    if(!shopping&&!src){setError("Add a photo to get started.");return}
    if(errors.length)return
    submit({id:piece?.id||crypto.randomUUID(),section:target,price:price?Number(price):undefined,brand:brand.trim()||undefined,size:size.trim()||undefined,garment,name:name.trim()||label,kind,group,color,pattern,fit,fitNote:piece?.kind===kind&&(piece.size??"")===size.trim()&&(piece.brand??"")===brand.trim()?piece?.fitNote:undefined,photo:piece?.photo,unavailable:piece?.unavailable},changed?current?.blob:undefined)
  }}>
    <div className="editor-title"><h2>{shopping?"What are you considering?":piece?"Edit item":"Add an item"}</h2>{!shopping&&<SectionSwitch section={target} change={setTarget} disabled={busy}/>}</div>
    <p className="muted">{shopping?"Choose the item type, color and fit. Photo and price are optional. Checking an item keeps it out of your wardrobe.":piece?"Update this piece in your wardrobe.":"Use a front view of one piece. We’ll remove the background and trace an SVG."}</p>
    <div className="editor with-size">
      <section className="photo-field">
        <input type="file" accept="image/*" aria-label="Choose a photo" hidden ref={input} onChange={e=>{load(e.target.files?.[0]);e.target.value=""}}/>
        <button type="button" disabled={working} className={"upload"+(src?" loaded checker":"")} onClick={()=>input.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();load(e.dataTransfer.files[0])}}>
          {working?<LoaderCircle className="spin"/>:src?<>{vector&&clean?<VectorPreview src={clean}/>:<img alt="Preview" src={src}/>}<span className="replace"><Pencil size={15}/>Change photo</span></>:<><span className="camera"><ImagePlus size={29}/></span><strong>Upload photo</strong><small>Choose a file or drop it here</small></>}
        </button>
        {photo&&!working&&<>
          {!clean&&<p className="art-warning">We couldn’t isolate this piece. Refine the edges to get an SVG. Try-on uses a basic shape until then.</p>}
          <div className="art-tools">
            {clean&&<div className="segments">
              <button type="button" aria-pressed={!vector} onClick={()=>showVector(false)}>Cutout</button>
              <button type="button" aria-pressed={vector} onClick={()=>showVector(true)}>SVG</button>
            </div>}
            <button className="text" type="button" onClick={()=>editMask(true)}><Pencil size={15}/>Refine cutout</button>
          </div>
        </>}
        {error&&<p className="error">{error}</p>}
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
      <button disabled={busy||working||errors.length>0} type="submit" className="btn primary">{busy?<LoaderCircle className="spin" size={19}/>:piece?<Check size={19}/>:<Plus size={19}/>}{shopping?"Check my wardrobe":piece?target===section?"Save changes":"Move to "+target:"Add to wardrobe"}</button>
    </div>
  </form>
}
