"use client"
import {useRef,useState,useEffect,type ReactNode} from "react"
import {FitNote} from "./insights"
import {fitReport} from "./personal"
import {CalendarPlus,Plus,Check,Undo2,RotateCcw,ImagePlus,UserRoundPen,Move,PenLine,SlidersHorizontal,X,Shirt,Camera,PersonStanding,Trash2,ChevronLeft,Bookmark,LoaderCircle} from "lucide-react"
import {type Section, type Piece, type Group, groups} from "./catalog"
import {type Profile,type Styling,type CustomLook,type Position,type Draft,defaults,wear,resolve,original,validSelection,transformKey} from "./closet"
import {PieceImage,Modal,Rays} from "./ui"
import {Figure,skins,hairs,styles} from "./figure"
import {styleOptions} from "./fit"
import {sizeText} from "./sizing"
import {MeasurementFields,initialValues,readValues} from "./measurements"

type Props={compare:(d:Draft)=>void;comparison:ReactNode;plan:(d:Draft)=>void;section:Section;items:Piece[];available:Piece[];draft:Draft;change:(d:Draft)=>void;profile:Profile;source:ReactNode;
  busy:boolean;add:()=>void;notify:(v:string)=>void;commit:(body:object)=>Promise<boolean>;count:number}
function Range({label,value,min,max,change,unit=""}:{label:string;value:number;min:number;max:number;change:(value:number)=>void;unit?:string}){
  return <label className="track"><span>{label}<output>{value}{unit}</output></span>
    <input aria-label={label} type="range" min={min} max={max} step={label==="Height"?.1:1} value={value} onChange={e=>change(Number(e.currentTarget.value))}/>
  </label>
}
function Colors({label,value,list,set}:{label:string;value:number;list:string[];set:(n:number)=>void}){
  return <div className="room-field"><h3>{label}</h3>
    <div className="color-row">{list.map((c,i)=><button key={i} className="swatch" type="button" aria-label={label+" "+(i+1)} aria-pressed={i===value} onClick={()=>set(i)} style={{background:c}}/>)}</div>
  </div>
}
function AvatarEditor({p,set,save,section,busy}:{p:Profile;set:(v:Profile)=>void;save:()=>void;section:Section;busy:boolean}){
  const [tab,select]=useState<"Body"|"Measurements"|"Hair">("Measurements")
  const [raw,change]=useState(()=>initialValues(p))
  const invalid=readValues(raw).invalid
  return <div className="avatar-options">
    <div className="segments">{(["Measurements","Body","Hair"] as const).map(t=><button key={t} disabled={invalid&&t!=="Measurements"} aria-pressed={t===tab} onClick={()=>select(t)}>{t}</button>)}</div>
    {tab==="Measurements"?<MeasurementFields raw={raw} change={change} section={section} p={p} set={set}/>:tab==="Body"?<>
      <Colors label="Skin tone" value={p.skin} list={skins} set={skin=>set({...p,skin})}/>
      <div className="room-field"><h3>Build</h3>{p.measurements&&<p className="hint preset-note">Using your measurements. Choose a preset to replace them, or fine-tune below.</p>}<div className="pills">
        {([["Slim",-7,-7,-6],["Regular",0,0,0],["Athletic",11,-3,2],["Full",9,17,11],["Curvy",0,1,12]] as const).map(([name,shoulders,waist,hips])=><button key={name} className="pill" aria-pressed={p.shoulders===shoulders&&p.waist===waist&&p.hips===hips} onClick={()=>{change({});set({...p,measurements:undefined,shoulders,waist,hips,height:0,arms:0,torso:0,thighs:0})}}>{name}</button>)}
      </div></div>
      <div className="tracks">
        {(["torso","arms","thighs"] as const).map(field=><Range key={field} label={field==="torso"?"Chest":field==="arms"?"Upper arms":"Thighs"} min={field==="arms"?-4:-6} max={field==="arms"?6:8} value={p[field]??0} change={n=>set({...p,[field]:n})}/>)}
        {(["shoulders","waist","hips","height"] as const).map(field=><Range key={field} label={field[0].toUpperCase()+field.slice(1)} min={field==="height"?-14:-10} max={field==="height"?3:field==="waist"?22:16} value={p[field]} change={n=>set({...p,[field]:n})}/>)}
      </div>
      <p className="hint">Use these sliders to approximate your proportions by eye.</p>
    </>:<>
      <Colors label="Hair color" value={p.hair} list={hairs} set={hair=>set({...p,hair})}/>
      <div className="room-field"><h3>Hairstyle</h3><div className="hair-grid">
        {styles.map((label,style)=><button key={label} aria-label={label} aria-pressed={p.style===style} onClick={()=>set({...p,style})}>
          <span><Figure profile={{...p,style,height:0}} items={[]} section={section}/></span>{label}
        </button>)}
      </div></div>
      <label className="check"><input type="checkbox" checked={p.beard} onChange={e=>set({...p,beard:e.target.checked})}/>Facial hair</label>
    </>}
    <div className="room-footer">
      <button className="text" onClick={()=>{change({});set(defaults(section))}}><RotateCcw size={16}/>Reset</button>
      <button className="btn primary" disabled={busy||invalid} onClick={save}><Check size={17}/>Save avatar</button>
    </div>
  </div>
}
export function Room({compare,comparison,plan,section,items,available,draft:state,profile,change,source,busy,add,notify,commit,count}:Props){
  const [panel,setPanel]=useState<"pieces"|"avatar"|"adjust"|"photo">("pieces")
  const workspace=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if(!workspace.current||!window.matchMedia("(max-width: 690px)").matches)return
    const y=workspace.current.getBoundingClientRect().top
    if(y < -45)window.scrollBy({top:y})
  },[panel])
  const [temp,setTemp]=useState(profile)
  const [group,choose]=useState<Group|"All">("All")
  const [active,focus]=useState("")
  const [naming,nameLook]=useState(false)
  const [title,setTitle]=useState("")
  const [past,remember]=useState<Partial<Pick<Draft,"ids"|"layout"|"styling">>[]>([])
  const [loading,load]=useState(false)
  const uploader=useRef<HTMLInputElement>(null)
  const worn=resolve(state.ids,items)
  const photo=state.onPhoto?state.photo:undefined
  const selected=panel==="photo"?"photo":worn.find(p=>p.id===active)?.id||worn[0]?.id||""
  const pos=selected==="photo"?state.photoPos||original:state.layout[transformKey(selected,state.view,!!photo)]||original
  const selectedGroup=group==="One-pieces"&&!available.some(p=>p.group===group)?"All":group
  const filtered=available.filter(p=>selectedGroup==="All"||p.group===selectedGroup)
  const canSave=validSelection(worn,section)
  function update(part:Partial<Draft>){change({...state,...part})}
  function replacePieces(next:Piece[]){
    remember(prev=>[...prev.slice(-23),{ids:state.ids,styling:state.styling}])
    update({ids:next.map(p=>p.id),styling:next.length?state.styling:undefined})
  }
  function tryPiece(p:Piece){
    const next=wear(worn,p)
    replacePieces(next);focus(next.some(q=>q.id===p.id)?p.id:"")
  }
  function style(change:Styling){
    remember(prev=>[...prev.slice(-23),{styling:state.styling}])
    update({styling:{...state.styling,...change}})
  }
  function position(id:string,v:Position){
    if(id==="photo")update({photoPos:v})
    else update({layout:{...state.layout,[transformKey(id,state.view,!!photo)]:v}})
  }
  const activeKeys=worn.map(p=>transformKey(p.id,state.view,!!photo))
  const adjusted=activeKeys.some(key=>{
    const v=state.layout[key]
    return v&&(v.x||v.y||v.w!==100||v.h!==100||v.r)
  })
  function refit(){
    const layout={...state.layout}
    for(const key of activeKeys)delete layout[key]
    remember(prev=>[...prev.slice(-23),{layout:state.layout}])
    update({layout})
    notify("Restored automatic fit for this view")
  }
  function editAvatar(){setTemp(profile);setPanel("avatar");update({onPhoto:false})}
  function showPhoto(){
    if(state.photo){update({onPhoto:true});setPanel("pieces")}
    else setPanel("photo")
  }
  async function selectPhoto(file:File|undefined){
    if(!file)return
    load(true)
    try{
      if(file.size>30_000_000)throw Error()
      const bitmap=await createImageBitmap(file)
      const scale=Math.min(1,1750/Math.max(bitmap.width,bitmap.height))
      const canvas=document.createElement("canvas")
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale))
      canvas.getContext("2d")!.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close()
      const photo=canvas.toDataURL("image/jpeg",.93)
      if(photo.length<80)throw Error()
      update({photo,photoPos:original,onPhoto:true});setPanel("photo")
    }catch{notify("Choose a JPG, PNG or WebP image under 30 MB.")}
    finally{load(false)}
  }
  function beginSave(){setTitle(state.title||"My look "+(count+1));nameLook(true)}
  async function storeDesign(copy:boolean){
    if(!canSave||!title.trim())return
    const id=!copy&&state.id||crypto.randomUUID()
    const layout=Object.fromEntries(Object.entries(state.layout).filter(([key])=>worn.some(p=>key.slice(3)===p.id)))
    const look:CustomLook={id,section,title:title.trim(),view:state.view,layout,styling:state.styling,ids:worn.map(p=>p.id)}
    if(await commit({op:"design",look})){update({title:look.title,id});nameLook(false);notify("Look saved in Saved outfits")}
  }
  const head=(label:string)=><div className="panel-head"><button className="icon outline" onClick={()=>setPanel("pieces")} aria-label="Back to clothes"><ChevronLeft size={18}/></button><h2>{label}</h2></div>
  const photoConfig=panel==="photo"
  const clear=()=>{replacePieces([]);choose("All");setPanel("pieces")}
  return <div className="room">
    <div className="heading room-heading">
      <h1>Dressing room<Rays/></h1>
      <div className="room-actions">
        <button className="text clear" disabled={!worn.length} onClick={clear}>Clear</button>
        <button className="icon outline undo" disabled={!past.length} title="Undo last change" aria-label="Undo last change" onClick={()=>{update(past[past.length-1]);remember(past.slice(0,-1));setPanel("pieces")}}><Undo2 size={18}/></button>
        <button className="btn primary" onClick={beginSave} disabled={!canSave||busy}><Bookmark size={18}/>Save look</button>
      </div>
    </div>
    <div ref={workspace} className="workspace">
      <section className={"studio"+(photo?" using-photo":"")}>
        <div className="stage-head">
          <div className="segments">
            <button onClick={()=>{update({onPhoto:false});setPanel("pieces")}} aria-pressed={!photo&&!photoConfig}><PersonStanding size={17}/>Avatar</button>
            <button onClick={showPhoto} aria-pressed={!!photo||photoConfig}><Camera size={16}/>My photo</button>
          </div>
          <button className="edit-base" onClick={photo?()=>setPanel("photo"):editAvatar} aria-label={photo?"Edit photo":"Edit avatar"}>{photo?<PenLine size={17}/>:<UserRoundPen size={17}/>}<span>{photo?"Edit photo":"Edit avatar"}</span></button>
        </div>
        <div className="scene">
          <Figure section={section} profile={panel==="avatar"?temp:profile} items={worn} mode={state.view} layout={state.layout} styling={state.styling} photo={photo} photoPos={state.photoPos} editing={panel==="adjust"||photoConfig&&photo?selected:""} onDrag={position}/>
        </div>
        <div className="stage-foot">
          <div className="segments">{(["Illustrated","Item photos"] as const).map(mode=><button key={mode} aria-pressed={state.view===mode} onClick={()=>update({view:mode})}>{mode}</button>)}</div>
          <button disabled={!worn.length} aria-pressed={panel==="adjust"} className="edit-base adjust" onClick={()=>setPanel(panel==="adjust"?"pieces":"adjust")}><SlidersHorizontal size={16}/>Adjust</button>
        </div>
      </section>
      <div className="room-panel" key={panel}>
        {panel==="pieces"?<>
          <div className="rack-heading"><h2>On you <span>{worn.length}</span></h2>
            <button className="text plan-now" disabled={!canSave||busy} onClick={()=>plan({...state,ids:worn.map(p=>p.id)})}><CalendarPlus size={17}/>Plan or log</button>
            <button onClick={clear} disabled={!worn.length} className="text mobile-clear">Clear</button>
          </div>
          <div className="compare-foot"><button className="text" disabled={!canSave} onClick={()=>compare({...state,ids:worn.map(p=>p.id)})}>+ Compare this look</button>{comparison}</div>
          <div className="worn">
            {worn.map(p=><button key={p.id} aria-label={"Remove "+p.name} onClick={()=>tryPiece(p)} title={"Remove "+p.name}>
              <PieceImage p={p}/><span><X size={13}/></span>
            </button>)}
            {!worn.length&&<p className="hint">Pick any item below to start dressing.</p>}
          </div>
          {worn.some(p=>fitReport(p,profile.measurements))&&<details className="room-fit"><summary>Fit analysis</summary>
            {worn.map(p=><FitNote key={p.id} p={p} compact body={profile.measurements}/>)}<p className="hint">Approximate fit from garment measurements or a brand size guide.</p>
          </details>}
          <WearOptions items={worn} styling={state.styling} onChange={style}/>
          <div className="rack-title">{source}<button className="text" onClick={add}><Plus size={17}/>Add item</button></div>
          <div className="pills rack-tabs">{(["All",...groups.filter(g=>g!=="One-pieces"||available.some(p=>p.group===g))] as const).map(g=><button key={g} className="pill" aria-pressed={g===selectedGroup} onClick={()=>choose(g)}>{g}</button>)}</div>
          <div className="rack" key={selectedGroup}>
            {filtered.map(p=>{
              const on=worn.some(q=>q.id===p.id)
              return <button key={p.id} aria-pressed={on} onClick={()=>tryPiece(p)} aria-label={p.name}>
                <div className="thumbnail"><PieceImage p={p}/>{on&&<span><Check size={14} strokeWidth={3}/></span>}
                {p.unavailable?<small>Paused</small>:p.sample&&available.some(i=>!i.sample)?<small>Sample</small>:null}</div>
                <div>{p.name}</div>
                {sizeText(p)&&<div className="size-meta">{sizeText(p)}</div>}
              </button>
            })}
            {!filtered.length&&<div className="rack-empty"><Shirt size={30}/><p>No pieces here yet.</p><button className="btn outline" onClick={add}>Add an item</button></div>}
          </div>
        </>:panel==="avatar"?<>
          {head("Edit avatar")}
          <AvatarEditor section={section} p={temp} set={setTemp} busy={busy} save={async()=>{if(await commit({op:"avatar",section,profile:temp})){setPanel("pieces");notify("Avatar saved")}}}/>
        </>:<>
          {head(photoConfig?"My photo":"Adjust pieces")}
          {photoConfig&&<>
            <p className="hint">Use a front-facing, full-body photo with your arms relaxed and feet visible. Your photo stays in this tab and clears on refresh.</p>
            <input hidden ref={uploader} type="file" accept="image/*" onChange={e=>{selectPhoto(e.target.files?.[0]);e.target.value=""}}/>
            <div className="pick-photo">
              <button className={"btn "+(photo?"outline":"primary")} disabled={loading} onClick={()=>uploader.current?.click()}>{loading?<LoaderCircle size={19} className="spin"/>:<ImagePlus size={18}/>}{photo?"Change photo":"Choose photo"}</button>
              {photo&&<button className="text delete" onClick={()=>{update({photo:undefined,onPhoto:false,photoPos:original});setPanel("pieces")}}><Trash2 size={15}/>Remove photo</button>}
            </div>
          </>}
          {!photoConfig&&<div className="fit-line">
            <span className="hint">{adjusted?"Custom positions in this view":"Fitted to your avatar’s proportions"}</span>
            {adjusted&&<button className="text" onClick={refit}><RotateCcw size={15}/>Auto-fit all</button>}
          </div>}
          {(!photoConfig)&&<div className="adjust-pieces">
            {worn.map(p=><button key={p.id} aria-label={p.name} aria-pressed={p.id===selected} onClick={()=>focus(p.id)}><span className="tiny"><PieceImage p={p}/></span>{p.name}</button>)}
          </div>}
          {((photoConfig&&photo)||(!photoConfig&&selected))&&<>
            <p className="hint drag-help"><Move size={17}/>{photoConfig?"Drag and zoom to line up your eyes, shoulders, waist and feet. The guides disappear when you finish.":"Drag on the preview to move the selected item."}</p>
            <div className="tracks align">
              {photoConfig?<Range label="Zoom" unit="%" min={30} max={400} value={pos.w} change={n=>position(selected,{...pos,w:n,h:n})}/>:<>
                <Range label="Width" unit="%" min={20} max={250} value={pos.w} change={w=>position(selected,{...pos,w})}/>
                <Range label="Length" unit="%" min={20} max={250} value={pos.h} change={h=>position(selected,{...pos,h})}/>
              </>}
              <Range label="Horizontal" min={-230} max={230} value={pos.x} change={x=>position(selected,{...pos,x})}/>
              <Range label="Vertical" min={-500} max={500} value={pos.y} change={y=>position(selected,{...pos,y})}/>
              <Range label="Rotation" unit="°" min={-180} max={180} value={pos.r} change={r=>position(selected,{...pos,r})}/>
            </div>
            <div className="room-footer"><button className="text" onClick={()=>position(selected,original)}><RotateCcw size={16}/>{photoConfig?"Reset position":"Reset item"}</button>
              <button className="btn primary" onClick={()=>setPanel("pieces")}><Check size={17}/>Done</button></div>
          </>}
        </>}
      </div>
    </div>
    <p className="hint visual-note">A visual styling preview. Check garment measurements for sizing.</p>
    {naming&&<Modal title="Save look" close={()=>!busy&&nameLook(false)}>
      <form className="inset save-look" onSubmit={e=>{e.preventDefault();storeDesign(false)}}>
        <h2>Save look</h2>
        <label className="field">Look name<input autoFocus required maxLength={60} value={title} onChange={e=>setTitle(e.target.value)}/></label>
        <p className="hint">{worn.length} {worn.length===1?"piece":"pieces"} · {section} · {state.view}</p>
        {photo&&<p className="hint">Only the outfit and adjustments are saved. Your personal photo stays in this tab.</p>}
        <div className="footer">{state.id&&<button className="btn outline" type="button" disabled={busy||!title.trim()} onClick={()=>storeDesign(true)}>Save a copy</button>}<button className="btn primary" disabled={busy||!title.trim()}>{state.id?"Update look":"Save look"}</button></div>
      </form>
    </Modal>}
  </div>
}
export function Designs({compare,looks,items,profile,open,remove}:{compare:(d:Draft)=>void;looks:CustomLook[],items:Piece[],profile:Profile,open:(d:CustomLook)=>void,remove:(d:CustomLook)=>void}){
  const [deleting,set]=useState<CustomLook>()
  return <>
    <h2 className="saved-heading">My creations</h2>
    <div className="outfits creations">{looks.map((d,i)=><article className={"look theme"+i%3} key={d.id}>
      <button className="look-main" onClick={()=>open(d)} aria-label={"Edit "+d.title}>
        <div className="board"><Figure profile={profile} section={d.section} items={resolve(d.ids,items)} mode={d.view} layout={d.layout} styling={d.styling}/><span className="match"><PenLine size={15}/>Edit look</span></div>
        <div className="caption"><div><h2>{d.title}</h2><p>{d.ids.length} {d.ids.length===1?"piece":"pieces"}<i/>{d.view}</p></div></div>
      </button>
      <button className="text compare-open" onClick={()=>compare(d)}>+ Compare</button>
      <button className="icon love" aria-label={"Delete "+d.title} onClick={()=>set(d)}><Trash2 size={18}/></button>
    </article>)}</div>
    {deleting&&<Modal title="Delete look" close={()=>set(undefined)}><div className="inset"><h2>Delete this look?</h2><p className="muted">Your clothes will stay in your wardrobe.</p>
      <div className="footer"><button className="btn outline" onClick={()=>set(undefined)}>Cancel</button><button className="btn danger" onClick={()=>{remove(deleting);set(undefined)}}>Delete look</button></div>
    </div></Modal>}
  </>
}

function WearOptions({items,styling,onChange}:{items:Piece[];styling?:Styling;onChange:(v:Styling)=>void}){
  const {layer,zip,closure,canTuck,tuck,canRoll,rolled}=styleOptions(items,styling)
  const buttons=items.some(p=>["Oxford shirt","Camp shirt","Polo shirt","Dress shirt","Batik shirt","Blouse","Overshirt"].includes(p.kind))&&!items.some(p=>p.kind==="Tie")
  const pants=items.some(p=>["Jeans","Chinos","Cargo pants","Dress trousers","Other pants","Wide-leg trousers","Linen trousers","Jumpsuit"].includes(p.kind))
  const watch=items.some(p=>p.kind==="Watch")
  if(!canTuck&&!canRoll&&!layer&&!buttons&&!pants&&!watch)return null
  const row=(label:string,values:string[],active:number,change:(index:number)=>void)=>
    <div className="wear-row">
      <span>{label}</span><div role="group" aria-label={label} className="segments">
        {values.map((v,i)=><button key={v} aria-pressed={active===i} onClick={()=>change(i)}>{v}</button>)}
      </div>
    </div>
  return <div className="wear-options" role="group" aria-label="Styling">
    {layer&&row(layer.kind,zip?["Open","Half zip","Zipped"]:["Open","Partly buttoned","Buttoned"],["open","half","closed"].indexOf(closure),
      i=>onChange({closure:(["open","half","closed"] as const)[i]}))}
    {canTuck&&row("Top",["Untucked","Front tuck","Tucked"],["out","front","in"].indexOf(tuck),
      i=>onChange({tuck:(["out","front","in"] as const)[i]}))}
    {layer&&row("Layer fit",["Standard","Roomy"],styling?.layerFit==="relaxed"?1:0,i=>onChange({layerFit:i?"relaxed":"standard"}))}
    {pants&&row("Trouser cuffs",["Down","One roll","Two rolls"],["normal","single","double"].indexOf(styling?.cuffs??"normal"),i=>onChange({cuffs:(["normal","single","double"] as const)[i]}))}
    {buttons&&row("Collar",["Closed","1 open","2 open"],["closed","one","two"].indexOf(styling?.buttons??"one"),i=>onChange({buttons:(["closed","one","two"] as const)[i]}))}
    {watch&&row("Watch wrist",["Left","Right"],styling?.watch==="right"?1:0,i=>onChange({watch:i?"right":"left"}))}
    {canRoll&&row("Sleeves",["Down","Rolled"],rolled?1:0,i=>onChange({sleeves:i?"rolled":"down"}))}
  </div>
}
