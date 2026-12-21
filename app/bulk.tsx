"use client"
import {useRef,useState,useEffect} from "react"
import {Check,ChevronDown,Images,LoaderCircle,Pencil,X} from "lucide-react"
import {colors,fits,patterns,groupOf,groups,kinds,type Piece,type Section} from "./catalog"
import {processPhoto,type Processed,type Photo} from "./photo"
import {Refine} from "./refine"
import {Modal,SectionSwitch} from "./ui"

type Row={file:File;item:Piece;preview?:Photo;problem?:string;needsReview?:boolean;saved?:boolean}
type Props={files:File[];section:Section;worn:boolean;save:(item:Piece,file:Blob)=>Promise<boolean>;close:()=>void;finish:(count:number,section:Section)=>void}
const fileKey=(f:File)=>[f.name,f.lastModified,f.size].join("/")
const release=(p?:Photo)=>{if(p)URL.revokeObjectURL(p.url)}
const dispose=(p?:Processed)=>{release(p?.original);release(p?.cutout)}
export function BulkAdd({files,section,worn,save,close,finish}:Props){
  const [target,switchTo]=useState(section)
  const [rows,update]=useState<Row[]>([])
  const [working,work]=useState("")
  const [error,warn]=useState("")
  const [refining,refine]=useState<{row:Row;image:Processed}>()
  const [discard,ask]=useState(false)
  const live=useRef(true)
  const urls=useRef(new Set<string>())
  const current=useRef<Processed|undefined>(undefined)
  const input=useRef<HTMLInputElement>(null)
  const lock=useRef(false)
  const completed=rows.filter(r=>r.saved).length
  const unsaved=rows.filter(r=>!r.saved)
  const ready=unsaved.filter(r=>r.item.kind&&r.preview&&!r.needsReview)
  function patch(id:string,values:Partial<Row>){update(list=>list.map(r=>r.item.id===id?{...r,...values}:r))}
  function fields(id:string,changes:Partial<Piece>){update(list=>list.map(r=>!r.saved&&(!id||r.item.id===id)?{...r,item:{...r.item,...changes}}:r))}
  function abandon(){
    if(lock.current)return
    if(refining){dispose(refining.image);refine(undefined);current.current=undefined;return}
    if(unsaved.length&&!discard){ask(true);return}
    if(completed)finish(completed,target)
    else close()
  }
  async function add(incoming:File[]){
    if(lock.current||!incoming.length)return
    const keys=new Set(rows.map(r=>fileKey(r.file)))
    const files=incoming.filter(f=>{if(keys.has(fileKey(f)))return false;keys.add(fileKey(f));return true})
    if(rows.length+files.length>24){warn("Select up to 24 photos per batch. No new files were added.");return}
    warn(files.length<incoming.length?"Duplicate files were skipped.":"")
    lock.current=true
    for(const [i,file] of files.entries()){
      work("Preparing "+(i+1)+" of "+files.length)
      const item:Piece={id:crypto.randomUUID(),section:target,name:"",kind:"",group:"Tops",fit:"Regular",color:"White",pattern:"Solid"}
      const row:Row={file,item}
      try{
        const result=await processPhoto(file)
        if(!live.current){dispose(result);return}
        row.preview=result.cutout??result.original
        if(result.cutout)release(result.original)
        urls.current.add(row.preview.url)
        row.item.color=row.preview.color
        row.needsReview=worn||!result.cutout
      }catch{row.problem="Can’t open this file. Remove it or try a smaller JPG, PNG or WebP."}
      if(!live.current)return
      update(prev=>[...prev,row])
    }
    lock.current=false;work("")
  }
  useEffect(()=>{
    live.current=true
    let cancelled=false
    queueMicrotask(()=>{if(!cancelled)void add(files)})
    return ()=>{cancelled=true;live.current=false;for(const url of urls.current)URL.revokeObjectURL(url);dispose(current.current)}
  },[])
  async function edit(row:Row){
    if(lock.current)return
    lock.current=true;work("Opening original")
    try{
      const image=await processPhoto(row.file)
      if(!live.current){dispose(image);return}
      current.current=image
      refine({row,image})
    }catch{warn("Couldn’t reopen the original file.")}
    finally{work("");lock.current=false}
  }
  async function commit(){
    if(lock.current||!ready.length||ready.length!==unsaved.length)return
    lock.current=true;warn("")
    let added=0
    for(const row of ready){
      if(!live.current)return
      work("Saving "+(added+1)+" of "+ready.length)
      const p=row.item
      const item={...p,section:target,group:groupOf(p.kind),name:p.name.trim()||p.color+" "+p.kind.toLowerCase(),size:p.size?.trim()||undefined,brand:p.brand?.trim()||undefined}
      if(!await save(item,row.preview!.blob)){
        warn("Save stopped at "+row.file.name+". Already saved pieces will be skipped when you retry.")
        break
      }
      patch(p.id,{saved:true});added++
    }
    work("");lock.current=false
    if(added===ready.length)finish(completed+added,target)
  }
  function kindPicker(value:string,label:string,id:string){
    return <span className="select"><select disabled={!!working} aria-label={label} value={value} onChange={e=>fields(id,{kind:e.target.value})}>
      {!value&&<option value="" disabled>{id?"Select type":"Set type for all"}</option>}
      {groups.map(g=><optgroup key={g} label={g}>{Object.keys(kinds[g]).map(k=><option key={k}>{k}</option>)}</optgroup>)}
    </select><ChevronDown size={15}/></span>
  }
  return <Modal wide title="Bulk add" close={abandon}>
    {refining?<Refine image={refining.image} worn={worn||!!refining.row.needsReview} cancel={abandon} done={(_,photo)=>{
      const row=refining.row
      release(row.preview);urls.current.add(photo.url)
      patch(row.item.id,{preview:photo,needsReview:false,item:{...row.item,color:photo.color}})
      abandon()
    }}/>:<div className="inset batch">
      <div className="editor-title"><h2>Bulk add</h2><SectionSwitch section={target} change={switchTo} disabled={!!working||completed>0}/></div>
      <p className="muted">Choose up to 24 photos, one item per photo. Check the suggested color and choose the type for each. You can edit measurements later.</p>
      <input ref={input} type="file" accept="image/*" multiple hidden aria-label="Choose multiple photos" onChange={e=>{void add(Array.from(e.target.files??[]));e.target.value=""}}/>
      <button disabled={!!working} type="button" className="batch-drop" onClick={()=>input.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();void add(Array.from(e.dataTransfer.files))}}><Images size={22}/>{rows.length?"Add more photos":"Choose photos or drop them here"}</button>
      {rows.length>0&&<div className="batch-tools"><b>{completed} saved · {ready.length} ready</b>{kindPicker("","Set type for all","")}</div>}
      <fieldset disabled={!!working}>
      {rows.map((r,i)=>{
        const {item:p}=r
        const select=(key:"color"|"fit"|"pattern",choices:readonly string[])=><span className="select"><select aria-label={"Item "+(i+1)+" "+key} value={p[key]} onChange={e=>fields(p.id,{[key]:e.target.value})}>{choices.map(v=><option key={v}>{v}</option>)}</select><ChevronDown size={14}/></span>
        return <div key={p.id} className="batch-row">
          <div>{r.preview&&<img className="checker" alt={r.file.name} src={r.preview.url}/>}
          {r.preview&&!r.saved&&<button type="button" className="text" onClick={()=>edit(r)}><Pencil size={14}/>{r.needsReview?"Review":"Refine"}</button>}</div>
          {r.saved?<strong><Check size={16}/> Saved · {p.name||p.kind}</strong>:r.problem?<p role="alert">{r.file.name} · {r.problem}</p>:<div className="batch-fields">
            <input maxLength={70} aria-label={"Item "+(i+1)+" name"} placeholder={p.kind?p.color+" "+p.kind.toLowerCase():"Item name (optional)"} value={p.name} onChange={e=>fields(p.id,{name:e.target.value})}/>
            {kindPicker(p.kind,"Item "+(i+1)+" type",p.id)}
            {select("color",colors)}{select("fit",fits)}{select("pattern",patterns)}
            <input maxLength={24} aria-label={"Item "+(i+1)+" size"} value={p.size??""} placeholder="Size" onChange={e=>fields(p.id,{size:e.target.value})}/>
            <input maxLength={50} aria-label={"Item "+(i+1)+" brand"} value={p.brand??""} placeholder="Brand" onChange={e=>fields(p.id,{brand:e.target.value})}/>
            {r.needsReview&&<span className="hint">Review this cutout before saving.</span>}
          </div>}
          {!r.saved&&<button className="icon" aria-label={"Remove "+r.file.name} onClick={()=>{release(r.preview);update(rows.filter(x=>x!==r))}}><X size={16}/></button>}
        </div>
      })}</fieldset>
      {error&&<p className="error" role="alert">{error}</p>}
      <div className="footer">
        {discard?<><span>Discard unsaved items?</span><button className="text" onClick={()=>ask(false)}>Keep editing</button><button className="btn danger" onClick={abandon}>Discard</button></>:<>
          <span role="status">{working||((ready.length!==unsaved.length)?"Choose each type and review flagged photos.":"")}</span>
          <button className="btn outline" disabled={!!working} onClick={abandon}>{completed?"Done":"Cancel"}</button>
          <button className="btn primary" disabled={!!working||!ready.length||ready.length!==unsaved.length} onClick={commit}>{working?<LoaderCircle size={16} className="spin"/>:<Check size={16}/>}Add {ready.length} {ready.length===1?"item":"items"}</button>
        </>}
      </div>
    </div>}
  </Modal>
}
