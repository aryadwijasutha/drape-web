"use client"
import {useRef,useState,useEffect} from "react"
import {Check,ChevronDown,Images,LoaderCircle,Pencil,X,RotateCcw,TriangleAlert} from "lucide-react"
import {colors,fits,patterns,groupOf,type Piece,type Section} from "./catalog"
import {photoProblem} from "./messages"
import {processPhoto,type Processed,type Photo} from "./photo"
import {identify} from "./identify"
import {automaticLay,layShape} from "./flat-shape"
import {describeCutout,wornHint} from "./lay-raster"
import {useFlatPreview,FlatControls} from "./flat-controls"
import {TypeSuggestion,ExampleChoice} from "./type-suggestion"
import {Refine} from "./refine"
import {BackDialog,PanelSummary} from "./panel-editor"
import {supportsBack,type BackEdit} from "./back-panel"
import {Modal,ItemTag,ChooseType} from "./ui"

import {BatchTypes} from "./batch-select"
import {setBatchType,undoBatchType,typeCandidates,canUndoType,type TypeChange} from "./batch-types"
import {DuplicateReview} from "./duplicate-review"
import {reviewQueue,saveQueue,skipUpload,type Row} from "./import-queue"
import {MeasurementPaste} from "./measurement-paste"
import {WidthMode,Around} from "./width-mode"
import {isGirth,widthName,dimensionsCm,measuresFor} from "./sizing"
type Props={tagging?:boolean;owned:Piece[];files:File[];section:Section;worn:boolean;save:(item:Piece,file:Blob,edit?:BackEdit)=>Promise<boolean>;close:()=>void;finish:(count:number,section:Section)=>void}

function BatchPhoto({photo,item,alt}:{photo?:Photo;item:Piece;alt:string}){
  const view=useFlatPreview(photo?.blob,item.kind,item.flatLay)
  return <img className="checker" src={view.url||photo?.url} alt={alt} aria-busy={view.busy}/>
}

const release=(p?:Photo)=>{if(p)URL.revokeObjectURL(p.url)}
const dispose=(p?:Processed)=>{release(p?.original);release(p?.cutout)}
export function BulkAdd({tagging=true,owned,files,section,worn,save,close,finish}:Props){
  const [target,switchTo]=useState(section)
  const [rearId,openRear]=useState("")
  const [rows,update]=useState<Row[]>([])
  const [working,work]=useState("")
  const [filter,show]=useState<"All"|"Review"|"Ready">("All")
  const [selecting,selectTypes]=useState(false)
  const [lastType,rememberType]=useState<TypeChange>()
  const [preview,confirm]=useState(false)
  const [error,warn]=useState("")
  const [refining,refine]=useState<{row:Row;image:Processed}>()
  const [discard,ask]=useState(false)
  const live=useRef(true)
  const urls=useRef(new Set<string>())
  const current=useRef<Processed|undefined>(undefined)
  const input=useRef<HTMLInputElement>(null)
  const lock=useRef(false)
  const completed=rows.filter(r=>r.saved).length
  const unsaved=rows.filter(r=>!r.saved&&!r.skipped)
  const skipped=rows.filter(r=>r.skipped)
  const queue=reviewQueue(rows,owned,target)
  const activeRear=queue.find(q=>q.item.id===rearId)
  const ready=queue.filter(r=>r.ready)
  const attention=queue.filter(r=>!r.ready&&!r.row.saved&&!r.row.skipped)
  const visible=filter==="Ready"?ready:filter==="Review"?attention:queue.filter(r=>!r.row.skipped)
  const shown=new Set(visible.map(q=>q.item.id))
  const candidates=typeCandidates(rows,shown)
  const remaining=lastType?rows.filter(r=>canUndoType(r,lastType)).length:0
  function applyTypes(selected:Set<string>,kind:string){
    if(lock.current)return
    const next=setBatchType(rows,shown,selected,kind)
    if(next.change.before.size){update(next.rows);rememberType(next.change)}
    selectTypes(false)
  }
  function patch(id:string,values:Partial<Row>){
    const clear="preview" in values||"accepted" in values||"problem" in values
    update(list=>list.map(r=>r.item.id===id?{...r,...values,typeBatch:clear?undefined:r.typeBatch}:r))
  }
  function fields(id:string,changes:Partial<Piece>){
    const clear="kind" in changes||"typeExample" in changes
    update(list=>list.map(r=>!r.saved&&r.item.id===id?
      {...r,typeBatch:clear?undefined:r.typeBatch,chosen:r.chosen||!!changes.kind,colorChosen:r.colorChosen||!!changes.color,item:{...r.item,...changes}}:r))
  }
  function prepared(row:Row,preview:Photo,manual:boolean,outline?:ReturnType<typeof describeCutout>):Partial<Row>{
    const hint=manual?undefined:wornHint(identify(preview,row.file.name,owned),outline)
    const flatLay=outline?(row.mask?row.item.flatLay:automaticLay()):undefined
    return {preview,manual,hint,canFlatten:!!outline,item:{...row.item,flatLay,typeExample:undefined,kind:row.chosen?row.item.kind:hint?.kind??"",
      color:row.colorChosen?row.item.color:preview.color}}
  }
  function abandon(){
    if(lock.current)return
    if(refining){dispose(refining.image);refine(undefined);current.current=undefined;return}
    if(preview){confirm(false);return}
    if(unsaved.length&&!discard){ask(true);return}
    if(completed)finish(completed,target)
    else close()
  }
  async function add(incoming:File[]){
    if(lock.current||!incoming.length)return
    const files=incoming
    show("All");ask(false)
    if(rows.length+files.length>24){warn("Select up to 24 photos per batch. No new files were added.");return}
    warn("")
    lock.current=true
    for(const [i,file] of files.entries()){
      work("Preparing "+(i+1)+" of "+files.length)
      const item:Piece={id:crypto.randomUUID(),section:target,name:"",kind:"",group:"Tops",fit:"Regular",color:"White",pattern:"Solid"}
      const row:Row={file,item}
      try{
        if(photoProblem(file))throw Error()
        const result=await processPhoto(file)
        if(!live.current){dispose(result);return}
        row.preview=result.cutout??result.original
        if(result.cutout)release(result.original)
        urls.current.add(row.preview.url)
        Object.assign(row,prepared(row,row.preview,worn||!result.cutout))
      }catch{row.problem=photoProblem(file)||"Can’t open this file. Remove it or try a smaller JPG, PNG or WebP."}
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
  async function retry(row:Row){
    if(lock.current)return
    lock.current=true;work("Retrying photo")
    try{
      const result=await processPhoto(row.file)
      if(!live.current){dispose(result);return}
      const preview=result.cutout??result.original
      if(result.cutout)release(result.original)
      urls.current.add(preview.url)
      patch(row.item.id,{...prepared(row,preview,worn||!result.cutout),problem:undefined})
    }catch{patch(row.item.id,{problem:"Still unable to read this image. Remove it and choose a new photo."})}
    finally{work("");lock.current=false}
  }
  async function edit(row:Row){
    if(lock.current)return
    lock.current=true;work("Opening original")
    try{
      const image=await processPhoto(row.file)
      if(!live.current){dispose(image);return}
      if(row.mask)image.alpha=row.mask.slice()
      current.current=image
      refine({row,image})
    }catch{warn("Couldn’t reopen the original file.")}
    finally{work("");lock.current=false}
  }
  async function commit(){
    if(lock.current||!ready.length)return
    lock.current=true;warn("")
    const result=await saveQueue(ready,(item,file,rear)=>live.current?save(item,file,rear):Promise.resolve(false),(id,i,ok)=>{
      if(ok)patch(id,{saved:true,saveError:false})
      else work("Saving "+(i+1)+" of "+ready.length)
    })
    lock.current=false
    if(!live.current)return
    work("");confirm(false)
    if(result.failed){
      patch(result.failed,{saveError:true})
      warn("Save interrupted. Check the highlighted item and retry. Saved items will be skipped.")
      show("All")
    }else if(result.saved===unsaved.length)finish(completed+result.saved,target)
    else show("Review")
  }
  function kindPicker(value:string,label:string,id:string,source:Row){
    return <ChooseType value={value} label={label} choose={kind=>fields(id,{kind})} disabled={!!working} placeholder="Select type" photo={source.manual?undefined:source.preview} hint={source.hint}/>
  }
  return <Modal wide tour={refining?undefined:"bulk"} title="Bulk add" close={abandon}>
    {selecting&&<BatchTypes candidates={candidates} filter={filter} apply={applyTypes} close={()=>selectTypes(false)}/>}
    {activeRear&&<BackDialog piece={activeRear.item} initial={activeRear.row.rear} close={()=>openRear("")} apply={next=>{patch(rearId,{rear:next});openRear("")}}/>}
    {refining?<Refine image={refining.image} worn={!!refining.row.manual} cancel={abandon} done={(mask,photo)=>{
      const row=refining.row
      release(row.preview);urls.current.add(photo.url)
      const {width,height}=refining.image.source
      patch(row.item.id,{...prepared(row,photo,false,worn?describeCutout(mask,width,height):undefined),mask,accepted:undefined})
      abandon()
    }}/>:preview?<div className="inset batch">
      <h2>Review before saving</h2>
      <p className="muted">{target==="Men"?"Menswear":"Womenswear"} · {ready.length} ready{attention.length?" · "+attention.length+" will stay in review":""}</p>
      <div className="save-grid">{ready.map(({item,row})=><article key={item.id}>
        <BatchPhoto photo={row.preview} item={item} alt={item.name}/>
        <strong>{item.name}</strong><small>{[item.kind,item.brand,item.size,item.fit,item.pattern].filter(Boolean).join(" · ")}</small>
        {item.typeExample&&<small>Type example</small>}
        {!!item.garment&&<small>{measuresFor(item.group,item.kind).filter(k=>item.garment?.[k]).map(k=>dimensionsCm[k]+" "+item.garment![k]+" cm").join(" · ")}</small>}
      </article>)}</div>
      <div className="footer"><span role="status">{working}</span>
        <button className="btn outline" disabled={!!working} onClick={()=>confirm(false)}>Back to edit</button>
        <button className="btn primary" disabled={!!working||!ready.length} onClick={commit}><Check size={17}/>Save {ready.length} {ready.length===1?"item":"items"}</button>
      </div>
    </div>:<div className="inset batch">
      <div className="editor-title"><h2>Bulk add</h2></div>
      {tagging&&<ItemTag batch section={target} change={switchTo} disabled={!!working||completed>0}/>}
      <p className="muted">Choose up to 24 photos, one piece per photo. Check the suggested types and colors. Save the ready items while the rest stay here.</p>
      <input ref={input} type="file" accept="image/*" multiple hidden aria-label="Choose multiple photos" onChange={e=>{void add(Array.from(e.target.files??[]));e.target.value=""}}/>
      <button disabled={!!working} type="button" className="batch-drop" onClick={()=>input.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();void add(Array.from(e.dataTransfer.files))}}><Images size={22}/>{rows.length?"Add more photos":"Choose photos or drop them here"}</button>
      {rows.length>0&&<div className="batch-tools"><div className="import-meter"><b>{completed} saved · {ready.length} ready · {attention.length} to review</b><progress aria-label="Items ready, saved or skipped" value={completed+ready.length+skipped.length} max={rows.length}/></div>{candidates.length>0&&<button type="button" className="text batch-together" disabled={!!working} onClick={()=>selectTypes(true)}><Images size={17}/>Set types together</button>}</div>}
      {skipped.length>0&&<div className="skipped-files">
        <b role="status">{skipped.length} skipped · excluded from saving</b>
        {skipped.map(row=><div key={row.item.id}>
          <span>Item {rows.indexOf(row)+1} · {row.item.name||row.file.name}</span>
          <button type="button" className="text" aria-label={"Undo skip for item "+(rows.indexOf(row)+1)} disabled={!!working} onClick={()=>{
            update(list=>skipUpload(list,row.item.id,false));show("All")
          }}>Undo</button>
        </div>)}
      </div>}
      {lastType&&remaining>0&&<div className="batch-revert">
        <span role="status">{lastType.kind} applied · {remaining} {remaining===1?"item":"items"} can be restored</span>
        <button type="button" className="text" disabled={!!working} onClick={()=>{update(undoBatchType(rows,lastType));rememberType(undefined)}}>Undo</button>
      </div>}
      {!!rows.length&&<div className="segments queue-tabs" role="group" aria-label="Filter import queue">
        {(["All","Review","Ready"] as const).map((name,i)=><button key={name} aria-pressed={name===filter} disabled={!!working} onClick={()=>show(name)}>{name} · {[rows.length-skipped.length,attention.length,ready.length][i]}</button>)}
      </div>}
      <fieldset disabled={!!working}>
      {filter!=="All"&&!!rows.length&&!visible.length&&<p className="muted">{filter==="Review"?"All checks done.":"No ready pieces yet."} <button className="text" onClick={()=>show("All")}>Show all</button></p>}
      {visible.map(({row:r,index:i,pending,flags,token,errors,checkType,reference})=>{
        const {item:p}=r
        const select=(key:"color"|"fit"|"pattern",choices:readonly string[])=><span className="select"><select aria-label={"Item "+(i+1)+" "+key} value={p[key]} onChange={e=>fields(p.id,{[key]:e.target.value})}>{choices.map(v=><option key={v}>{v}</option>)}</select><ChevronDown size={14}/></span>
        return <div key={p.id} className="batch-row">
          <div><small className="queue-number">Item {i+1}</small>{r.preview&&<BatchPhoto photo={r.preview} item={p} alt={r.file.name}/>}
          {r.preview&&!r.saved&&<button type="button" className="text" onClick={()=>edit(r)}><Pencil size={14}/>{r.manual?"Select":"Refine"}</button>}</div>
          {r.saved?<strong><Check size={16}/> Saved · {p.name||p.kind}</strong>:r.problem?<div role="alert">{r.file.name} · {r.problem}<button className="text" onClick={()=>retry(r)}><RotateCcw size={15}/> Retry</button></div>:<div className="batch-fields">
            <input maxLength={70} aria-label={"Item "+(i+1)+" name"} placeholder={p.kind?p.color+" "+p.kind.toLowerCase():"Item name (optional)"} value={p.name} onChange={e=>fields(p.id,{name:e.target.value})}/>
            {kindPicker(p.kind,"Item "+(i+1)+" type",p.id,r)}
            {select("color",colors)}{select("fit",fits)}{select("pattern",patterns)}
            <input maxLength={24} aria-label={"Item "+(i+1)+" size"} value={p.size??""} placeholder="Size" onChange={e=>fields(p.id,{size:e.target.value})}/>
            <input maxLength={50} aria-label={"Item "+(i+1)+" brand"} value={p.brand??""} placeholder="Brand" onChange={e=>fields(p.id,{brand:e.target.value})}/>
            <TypeSuggestion key={r.preview?.url} quality={r.preview?.quality} hint={r.hint} kind={p.kind} manual={!!r.chosen} pick={kind=>fields(p.id,{kind})}/>
            {r.canFlatten&&layShape(p.kind)&&<FlatControls compact value={p.flatLay} change={flatLay=>fields(p.id,{flatLay})} busy={false} failed={false}/>}
            {!r.manual&&<ExampleChoice kind={p.kind} imageKey={r.preview?.quality?.key} value={p.typeExample} change={on=>fields(p.id,{typeExample:on||undefined})}/>}
            {p.kind&&supportsBack(groupOf(p.kind))&&<PanelSummary piece={p} edit={r.rear} onOpen={()=>openRear(p.id)}/>}
            {p.kind&&!supportsBack(groupOf(p.kind))&&r.rear?.file&&<span className="hint error">The back photo won’t be used for this category.</span>}
            {p.kind&&<details className="batch-cm"><summary>Measurements (cm)</summary>
              {measuresFor(groupOf(p.kind),p.kind).some(isGirth)&&<WidthMode raw={r.cm??{}} change={cm=>patch(p.id,{cm})}/>}
              <MeasurementPaste key={p.kind} item={{group:groupOf(p.kind),kind:p.kind}} raw={r.cm??{}} change={cm=>patch(p.id,{cm})}/>
              <div>
              {measuresFor(groupOf(p.kind),p.kind).map(k=><label key={k}>{widthName(k,r.cm?.flatWidths)}<input inputMode="decimal" maxLength={7} aria-invalid={errors.includes(k)} value={r.cm?.[k]??""} onChange={e=>patch(p.id,{cm:{...r.cm,[k]:e.target.value}})}/><Around raw={r.cm??{}} field={k}/></label>)}
            </div></details>}
            {!!errors.length&&<span className="hint error">Use a positive number with up to two decimals. Flat widths go up to 200 cm, other measurements up to 400 cm.</span>}
            {r.saveError&&<b className="hint error">Unsaved. Preview again to retry.</b>}
            {reference&&r.preview&&<DuplicateReview key={r.preview.url} current={r.preview.url} {...reference}
              skip={r.saveError?undefined:()=>update(list=>skipUpload(list,p.id,true))}/>}
            {pending?<div className="review-warning"><TriangleAlert size={16}/><div>{flags.join(" ")}
              <div>{(!checkType||flags.length>1)&&<button className="text" onClick={()=>edit(r)}>{r.manual?"Select garment":"Edit cutout"}</button>}
              {checkType&&<button className="text" onClick={()=>fields(p.id,{kind:p.kind})}>Confirm {p.kind.toLowerCase()}</button>}
              {!r.manual&&!checkType&&<button className="text" onClick={()=>patch(p.id,{accepted:token})}>{reference&&flags.length===1?"Keep both":"Keep as is"}</button>}</div>
            </div></div>:!p.kind?<span className="hint">Choose an item type.</span>:!errors.length&&<span className="hint queue-ok">Ready to save</span>}

          </div>}
          {!r.saved&&<button className="icon" aria-label={"Remove "+r.file.name} onClick={()=>{release(r.preview);update(rows.filter(x=>x!==r))}}><X size={16}/></button>}
        </div>
      })}</fieldset>
      {error&&<p className="error" role="alert">{error}</p>}
      <div className="footer">
        {discard?<><span>Discard unsaved items?</span><button className="text" onClick={()=>ask(false)}>Keep editing</button><button className="btn danger" onClick={abandon}>Discard</button></>:<>
          <span role="status">{working||(!rows.length?"Choose photos to get started.":skipped.length===rows.length?"All photos skipped. Undo or choose more.":attention.length&&!ready.length?"Open Review to finish the flagged items.":attention.length?attention.length+" will stay in Review.":"")}</span>
          <button className="btn outline" disabled={!!working} onClick={abandon}>{completed?"Done":"Cancel"}</button>
          <button className="btn primary" disabled={!!working||!ready.length} onClick={()=>{confirm(true);warn("")}}>{working?<LoaderCircle size={16} className="spin"/>:<Check size={16}/>}Preview {ready.length} {ready.length===1?"item":"items"}</button>
        </>}
      </div>
    </div>}
  </Modal>
}
