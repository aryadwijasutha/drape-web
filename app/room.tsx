"use client"
import {usePageTour} from "./section-tour"
import {nearRack} from "./rack-window"
import {CompareSwaps} from "./compare-swaps"
import {swapBase} from "./swap"
import {ArrowLeftRight} from "lucide-react"
import {cardPieces,changes} from "./look-variety"
import {WhyPass} from "./why-pass"
import {headwear,eyewear} from "./extra-types"
import {useCallback,useMemo,useRef,useState,useEffect,type ReactNode} from "react"
import {secondSample,all,occasions,type Focus,type Saved} from "./catalog"
import {signature,type ClosetData} from "./advisor"
import {suggest,type RequestLook,type Proposal} from "./complete"
import {ChevronDown,Sparkles,Shuffle,Pin,SlidersVertical,Heart,ThumbsDown,Grid2X2,Grid3X3,Search,ChevronRight,Layers,Columns2} from "lucide-react"
import {photoProblem} from "./messages"
import {PhotoAvatar} from "./photo-avatar"
import {StageHandle,useStageLayout} from "./phone-stage"
import {Turntable} from "./turntable"
import {FitNote} from "./insights"
import {fitReport,type Vote} from "./personal"
import {CalendarPlus,Check,Undo2,RotateCcw,ImagePlus,UserRoundPen,Move,PenLine,SlidersHorizontal,X,Shirt,Camera,PersonStanding,Trash2,ChevronLeft,Bookmark,LoaderCircle} from "lucide-react"
import {type Section, type Piece, type Group, groups} from "./catalog"
import {type Profile,type Styling,type CustomLook,type Position,type Draft,defaults,limbShape,wear,resolve,asLayer,cleanStyle,canLayer,original,validSelection,transformKey} from "./closet"
import {PieceImage,Modal,Rays,SearchBox,matchesSearch,TypeFinder} from "./ui"
import {Grooming} from "./grooming"
import {Figure,skins} from "./figure"
import {finishLook,quickFinish,canCuff,hasPlacket} from "./finish"
import {styleOptions} from "./fit"
import {sizeText} from "./sizing"
import {handles,adjust,type Region} from "./shape-control"
import type {FabricFamily} from "./cloth-response"
import {tryPiece as trialPiece} from "./try-on"
import type {TrialDimensions} from "./try-on"
import {measurementPlans} from "./garment-study"
import {PairControls,PreviewOnAvatar,type AvatarPair} from "./fit-stage"
import {SizePanel} from "./compare-size"
import type {ExitGate} from "./leave-room"
import {Ruler} from "lucide-react"
import {MeasurementFields,initialValues,readValues} from "./measurements"

type EditorPage="Body"|"Measurements"|"From photo"|"Hair"
type Props={gate?:ExitGate;use3D?:boolean;idleMotion?:boolean;openEditor?:EditorPage;openSizes?:"Side"|"Auto"|"Fabric"|"Cm";openRotation?:boolean;openSwap?:boolean;onEditorOpen?:()=>void;personal:ClosetData&{settingsVersion?:string};saved:Saved[];compare:(d:Draft)=>void;comparison:ReactNode;plan:(d:Draft)=>void;section:Section;items:Piece[];available:Piece[];draft:Draft;change:(d:Draft)=>void;profile:Profile;source:ReactNode;
  saveBack?:import("./panel-editor").SaveBack;busy:boolean;demo?:boolean;notify:(v:string)=>void;commit:(body:object)=>Promise<boolean>;count:number}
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
function AvatarEditor({initial,before,dirty,flag,sculpting,sculpt,p,set,save,section,busy,current,focus,demo}:{initial:EditorPage;before:boolean;dirty:boolean;flag:(v:boolean)=>void;sculpting:boolean;sculpt:(v:boolean)=>void;demo:boolean;current?:string;focus:(yes:boolean,hair?:boolean)=>void;p:Profile;set:(v:Profile)=>void;save:()=>void;section:Section;busy:boolean}){
  const [tab,select]=useState<EditorPage>(initial)
  const [working,lock]=useState(false)
  const [pending,hasPhoto]=useState(false)
  const [revision,resetPhotos]=useState(0)
  function go(next:typeof tab){sculpt(false);select(next);focus(next==="From photo",next==="Hair")}
  const [raw,change]=useState(()=>initialValues(p))
  const invalid=readValues(raw).invalid
  useEffect(()=>{flag(working||pending||invalid);return ()=>flag(false)},[working,pending,invalid,flag])
  return <div className="avatar-options">
    <div className="room-footer avatar-save">
      <button className="text" disabled={busy||working} onClick={()=>{change({});resetPhotos(v=>v+1);set(defaults(section));go(demo?"Body":"Measurements")}}><RotateCcw size={16}/>Reset</button>
      <span className="edit-status" role="status" data-dirty={dirty}>{working?"Preparing preview…":before?"Viewing original":dirty?"Unsaved changes":"Editing avatar"}</span>
      {pending&&!working?tab==="From photo"?<span className="hint">Preview before saving</span>:<button disabled={invalid} className="text" onClick={()=>go("From photo")}>Review selected photos</button>:<button className="btn primary" disabled={busy||working||invalid} onClick={save}><Check size={17}/>{before?"Save edits":"Save avatar"}</button>}
    </div>
    <div className="segments avatar-tabs" role="group" aria-label="Edit avatar sections">{(demo?["Body","Hair"] as const:["Body","Hair","Measurements","From photo"] as const).map(t=><button key={t} disabled={working||invalid&&t!=="Measurements"} aria-pressed={t===tab} onClick={()=>go(t)}>{t==="Hair"?"Head":t}</button>)}</div>
    {!demo&&<div hidden={tab!=="From photo"}><PhotoAvatar key={revision} p={p} set={set} section={section} current={revision?undefined:current} working={working} lock={lock} pending={hasPhoto} review={()=>focus(true)} body={()=>go("Body")}/></div>}
    {tab==="From photo"?null:tab==="Measurements"?<MeasurementFields raw={raw} change={change} section={section} p={p} set={set}/>:tab==="Body"?<>
      <div className="shape-entry">
        <button type="button" className="btn outline" aria-pressed={sculpting} onClick={()=>sculpt(!sculpting)}><Move size={17}/>{sculpting?"Finish shaping":"Shape on avatar"}</button>
        <p className="hint">{sculpting?"Drag a handle outward to widen, or inward to narrow. You can use the arrow keys.":"Adjust shoulders, chest, waist, hips, arms and thighs directly on the model."}</p>
        {sculpting&&p.measurements&&<p className="hint">Changes here affect the preview. Your measurements stay as the reference for size advice.</p>}
      </div>
      <Colors label="Skin tone" value={p.skin} list={skins} set={skin=>set({...p,skin})}/>
      <div className="room-field"><h3>Build</h3>{p.measurements&&<p className="hint preset-note">Using your measurements. Choose a preset to replace them, or fine-tune below.</p>}<div className="pills">
        {([["Slim",-7,-7,-6],["Regular",0,0,0],["Athletic",11,-3,2],["Full",9,17,11],["Curvy",0,1,12]] as const).map(([name,shoulders,waist,hips])=><button key={name} className="pill" aria-pressed={p.shoulders===shoulders&&p.waist===waist&&p.hips===hips} onClick={()=>{change({});set({...p,measurements:undefined,photoBuild:undefined,shoulders,waist,hips,height:0,arms:undefined,torso:0,stomach:undefined,seat:undefined,shoulderSlope:undefined,bustDepth:undefined,bustLift:undefined,thighs:undefined})}}>{name}</button>)}
      </div></div>
      <div className="tracks">
        {(["torso","arms","thighs"] as const).map(field=><Range key={field} label={field==="torso"?(section==="Women"?"Chest width":"Chest"):field==="arms"?"Upper arms":"Thighs"} min={field==="arms"?-4:-6} max={field==="arms"?6:8} value={field==="torso"?p.torso??0:limbShape(p)[field]} change={n=>set({...p,[field]:n})}/>)}
        {(["shoulders","waist","hips","height"] as const).map(field=><Range key={field} label={field[0].toUpperCase()+field.slice(1)} min={field==="height"?-14:-10} max={field==="height"?3:field==="waist"?22:16} value={p[field]} change={n=>set({...p,[field]:n})}/>)}
      </div>
      {p.arms!==undefined||p.thighs!==undefined?<button className="text" type="button" onClick={()=>set({...p,arms:undefined,thighs:undefined})}><RotateCcw size={15}/>Match arms and thighs to build</button>:<p className="hint">Arms and thighs follow your build until you adjust them.</p>}
      <div className="room-field bust-controls">
        <h3>3D profile</h3>
        <p className="hint">{sculpting?"Finish shaping to turn the avatar. ":""}Choose Side for the stomach and seat, or Front for shoulders. These adjustments keep your measurements unchanged.</p>
        <div className="tracks">
          <Range label="Stomach depth" min={-8} max={8} value={p.stomach??0} change={stomach=>set({...p,stomach})}/>
          <Range label="Seat depth" min={-8} max={8} value={p.seat??0} change={seat=>set({...p,seat})}/>
          <Range label="Shoulder slope" min={-8} max={8} value={p.shoulderSlope??0} change={shoulderSlope=>set({...p,shoulderSlope})}/>
        </div>
        {!!(p.stomach||p.seat||p.shoulderSlope)&&<button className="text" type="button" onClick={()=>set({...p,stomach:undefined,seat:undefined,shoulderSlope:undefined})}><RotateCcw size={15}/>Reset 3D profile</button>}
      </div>
      {section==="Women"&&<div className="room-field bust-controls">
        <h3>Bust shape</h3>
        <p className="hint">In 3D, choose Side and zoom in. Adjusting the preview keeps your measurements unchanged.</p>
        <div className="tracks">
          <Range label="Bust depth" min={-8} max={8} value={p.bustDepth??0} change={bustDepth=>set({...p,bustDepth})}/>
          <Range label="Bust height" min={-8} max={8} value={p.bustLift??0} change={bustLift=>set({...p,bustLift})}/>
        </div>
        {!!(p.bustDepth||p.bustLift)&&<button className="text" type="button" onClick={()=>set({...p,bustDepth:undefined,bustLift:undefined})}><RotateCcw size={15}/>Reset bust shape</button>}
      </div>}
    </>:<Grooming p={p} set={set}/>}

  </div>
}
export function Room({gate,use3D,idleMotion,openEditor,openSizes,openRotation,openSwap,onEditorOpen,saveBack,personal,saved,compare,comparison,plan,section,items,available,draft:state,profile,change,source,busy,demo=false,notify,commit,count}:Props){
  const [example,openExample]=useState(demo?openSizes:undefined)
  const [panel,setPanel]=useState<"pieces"|"avatar"|"adjust"|"photo"|"sizes">(openEditor?"avatar":example?"sizes":"pieces")
  useEffect(()=>{if(openEditor||openSizes||openRotation||openSwap)onEditorOpen?.()},[openEditor,openSizes,openRotation,openSwap,onEditorOpen])
  const workspace=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if(!workspace.current||!window.matchMedia("(max-width: 690px)").matches)return
    const y=workspace.current.getBoundingClientRect().top
    if(y < -45||panel==="avatar"&&y>8)window.scrollBy({top:y})
  },[panel])
  const [temp,setTemp]=useState(profile)
  const [editorBase,rememberBase]=useState(profile)
  const avatarChanged=useMemo(()=>panel==="avatar"&&profile!==editorBase&&JSON.stringify(profile)!==JSON.stringify(editorBase),[panel,profile,editorBase])
  const [faceView,focusFace]=useState(openEditor==="From photo")
  const [hairView,showHair]=useState(openEditor==="Hair")
  const dressingHair=panel==="avatar"&&hairView&&!avatarChanged
  function chooseFocus(face:boolean,hair=false){focusFace(face);showHair(hair)}
  const [editorTab,openTab]=useState<EditorPage>(openEditor||"Body")
  const [unfinished,flag]=useState(false)
  const changedProfile=panel==="avatar"&&!avatarChanged&&temp!==editorBase&&JSON.stringify(temp)!==JSON.stringify(editorBase)
  const dirty=panel==="avatar"&&!avatarChanged&&(unfinished||changedProfile)
  const [leaving,askLeave]=useState<{next:()=>void}>()
  function leaveAvatar(){if(!busy){if(dirty)askLeave({next:()=>setPanel("pieces")});else setPanel("pieces")}}
  useEffect(()=>{
    if(!dirty)return
    const stop=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=""}
    window.addEventListener("beforeunload",stop)
    if(gate)gate.current=next=>{if(!busy)askLeave({next})}
    return ()=>{window.removeEventListener("beforeunload",stop);if(gate)gate.current=null}
  },[dirty,gate,busy])
  const [isSculpting,beginSculpt]=useState(false)
  const [covered,dress]=useState(true)
  const [zone,selectZone]=useState<Region>("waist")
  const [priorShape,saveShape]=useState(profile)
  const shaping=panel==="avatar"&&isSculpting&&!avatarChanged&&!faceView
  const reviewBody=panel==="avatar"&&!avatarChanged&&!faceView&&!dressingHair&&!shaping
  const [originalView,showOriginal]=useState(false)
  const before=reviewBody&&changedProfile&&originalView
  // Comparing only swaps the rendered profile. Saves always use the draft.
  const previewProfile=panel==="avatar"?before?editorBase:temp:profile
  useEffect(()=>{if(!reviewBody)showOriginal(false)},[reviewBody])
  const editBody=useCallback((next:Profile)=>{showOriginal(false);setTemp(next)},[])
  const selection=handles.find(h=>h[0]===zone)!
  const shapeValue=temp[zone]??0
  function sculpt(next:boolean){
    if(next){saveShape(temp);dress(true);showOriginal(false)}
    beginSculpt(next)
  }
  function restoreShape(){
    const prev={...temp}
    for(const [key] of handles)prev[key]=priorShape[key]??0
    setTemp(prev)
  }
  useEffect(()=>{if(panel!=="avatar")beginSculpt(false)},[panel])
  const [query,search]=useState("")
  const [kind,selectKind]=useState("")
  const [group,choose]=useState<Group|"All"|"New samples">("All")
  const [outfit,showOutfit]=useState(!!demo&&!!openSwap)
  const [large,enlarge]=useState(false)
  const [avatarMenu,showAvatarMenu]=useState(false)
  useEffect(()=>{
    const narrow=window.matchMedia("(max-width:900px)").matches
    let preference:string|null=null
    try{preference=localStorage.getItem("drape-photo-size")}catch{}
    enlarge(preference==null?narrow:preference==="large")
  },[])
  const [searchOpen,openSearch]=useState(false)
  const gallery=useRef<HTMLDivElement>(null)
  const details=useRef<HTMLDivElement>(null)
  const bookmark=useRef<{rack:number;details:number;tab:number;page:number}|null>(null)
  function rememberPlace(){
    if(panel!=="pieces")return
    bookmark.current={rack:gallery.current?.scrollTop??0,details:details.current?.scrollTop??0,tab:gallery.current?.parentElement?.querySelector(".rack-tabs")?.scrollLeft??0,page:window.scrollY}
  }
  useEffect(()=>{
    const b=bookmark.current
    if(panel!=="pieces"||!b)return
    const frame=requestAnimationFrame(()=>{
      if(gallery.current)gallery.current.scrollTop=b.rack
      if(details.current)details.current.scrollTop=b.details
      const strip=gallery.current?.parentElement?.querySelector(".rack-tabs")
      if(strip)strip.scrollLeft=b.tab
      window.scrollTo(0,b.page)
      bookmark.current=null
    })
    return ()=>cancelAnimationFrame(frame)
  },[panel])
  const resumeY=useRef<number|undefined>(undefined)
  const searchField=useRef<HTMLDivElement>(null)
  const mobileToggle=useRef<HTMLButtonElement>(null)
  const styleButton=useRef<HTMLButtonElement>(null)
  const returnButton=useRef<HTMLButtonElement>(null)
  // Leave the gallery mounted, including its own scroll offset, while styling.
  // On a phone the document itself scrolls, so restore its position separately.
  function switchView(next:boolean){
    if(next===outfit){
      if(next){
        details.current?.scrollTo(0,0)
        if(resumeY.current!=null)workspace.current?.scrollIntoView({block:"start"})
      }
      return
    }
    if(next&&window.matchMedia("(max-width:690px)").matches)resumeY.current=window.scrollY
    showOutfit(next)
  }
  useEffect(()=>{
    if(panel!=="pieces")return
    if(outfit){
      if(returnButton.current?.offsetWidth) returnButton.current.focus({preventScroll:true})
      if(resumeY.current!=null&&workspace.current)workspace.current.scrollIntoView({block:"start"})
    }else if(resumeY.current!=null){
      window.scrollTo(0,resumeY.current)
      resumeY.current=undefined
    }
  },[outfit,panel])
  useEffect(()=>{
    if(searchOpen)searchField.current?.querySelector("input")?.focus()
  },[searchOpen])
  function changeCategory(next:Group|"All"|"New samples",button:HTMLButtonElement,type=""){
    selectKind(type);choose(next)
    const strip=button.parentElement
    if(strip&&strip.scrollWidth>strip.clientWidth){
      const box=button.getBoundingClientRect(),area=strip.getBoundingClientRect()
      if(box.left<area.left+5)strip.scrollLeft+=box.left-area.left-5
      else if(box.right>area.right-5)strip.scrollLeft+=box.right-area.right+5
    }
    // A sticky category bar can be used from the middle of the page.
    // Bring the first matches just below it without moving the avatar.
    if(strip&&window.matchMedia("(max-width:690px)").matches){
      const offset=gallery.current?.getBoundingClientRect().top
      const bottom=strip.getBoundingClientRect().bottom
      if(offset!=null&&offset<bottom)window.scrollBy({top:offset-bottom})
    }
  }
  const [active,focus]=useState("")
  const [naming,nameLook]=useState(false)
  const [title,setTitle]=useState("")
  const [past,remember]=useState<(Partial<Pick<Draft,"ids"|"layout"|"styling"|"suggested">>&{anchors?:string[];priorPins?:string[]})[]>([])
  const [photoError,showPhotoError]=useState("")
  const [loading,load]=useState(false)
  const uploader=useRef<HTMLInputElement>(null)
  const worn=useMemo(()=>resolve(state.ids,items,state.styling),[state.ids,items,state.styling])
  const initialPiece=()=>worn.find(p=>p.group==="Layers")??worn.find(p=>p.group==="Tops")??worn[0]
  const [target,tryOn]=useState(()=>example?initialPiece()?.id??"":"")
  const [trial,trySize]=useState<string|TrialDimensions>(()=>{
    if(example==="Side"||example==="Auto")return "XXL"
    const chosen=initialPiece()
    if(example==="Cm"&&chosen){
      const plan=measurementPlans(chosen,profile,section,worn,state.styling)[0]
      if(plan)return {[plan.key]:plan.example}
    }
    return ""
  })
  const [cut,tryCut]=useState<Piece["fit"]>()
  const [trialFabric,tryFabric]=useState<FabricFamily|undefined>(example==="Fabric"?"tailored":undefined)
  const comparing=panel==="sizes"
  const sizeable=worn
  const piece= sizeable.find(p=>p.id===target)??sizeable[0]
  const chosenId=piece?.id
  const fabric=comparing&&chosenId===target?trialFabric:undefined
  const comparingSize=comparing&&chosenId===target?trial:""
  const [focusPair,inspect]=useState<AvatarPair>()
  const [first,showFirst]=useState(false)
  const pair=comparing&&focusPair&&focusPair.base===piece?focusPair:undefined
  const pairPreview=pair&&(first?pair.left:pair.right)
  useEffect(()=>{if(!pair&&focusPair)inspect(undefined)},[pair,focusPair])
  const exitPair=useCallback(()=>{
    inspect(undefined)
    const trigger=focusPair?.back
    if(trigger)requestAnimationFrame(()=>{
      if(!trigger.isConnected)return
      trigger.focus({preventScroll:true})
      trigger.scrollIntoView({block:"center",behavior:"instant"})
    })
  },[focusPair])
  const displayItems=useMemo(()=>dressingHair?worn.filter(p=>!headwear(p.kind)&&!eyewear(p.kind)):(shaping||reviewBody)&&!covered?[]:pairPreview?worn.map(p=>p.id===chosenId?pairPreview:p):!comparingSize&&!fabric?worn:worn.map(p=>p.id===chosenId?(fabric?{...p,fabricFamily:fabric}:trialPiece(p,comparingSize,cut)):p),[worn,chosenId,comparingSize,cut,fabric,pairPreview,shaping,reviewBody,covered,dressingHair])
  function pickSize(id:string){
    openExample(undefined);tryOn(id);trySize("");tryCut(undefined);tryFabric(undefined)
  }
  function compareSizes(){
    if(comparing){setPanel("pieces");return}
    rememberPlace()
    pickSize(initialPiece().id)
    setPanel("sizes")
  }
  const outer=worn.find(p=>p.group==="Layers"&&p.id===state.styling?.outerShirt)
  const shirt=outer||worn.find(canLayer)
  const base=worn.find(p=>p.group==="Tops"||p.group==="One-pieces")
  const photo=state.onPhoto?state.photo:undefined
  const selected=panel==="photo"?"photo":worn.find(p=>p.id===active)?.id||worn[0]?.id||""
  const pos=selected==="photo"?state.photoPos||original:state.layout[transformKey(selected,state.view,!!photo)]||original
  const hasNew=available.some(secondSample)
  const selectedGroup=group==="New samples"&&!hasNew?"All":group==="One-pieces"&&!available.some(p=>p.group===group)?"All":group
  const exact=kind&&available.some(p=>p.kind===kind)?kind:""
  const filtered=available.filter(p=>(exact?p.kind===exact:selectedGroup==="New samples"?secondSample(p):selectedGroup==="All"||p.group===selectedGroup)&&matchesSearch(p,query))
  const canSave=validSelection(worn,section)
  function update(part:Partial<Draft>){change({...state,...part})}
  const [goal,setGoal]=useState<Focus>(all)
  const [fixed,fix]=useState<string[]>()
  const [choices,offer]=useState<NonNullable<Proposal["alternatives"]>>([])
  const [selectedChoice,selectChoice]=useState(0)
  const [pins,setPins]=useState<string[]>([])
  const [swap,showSwap]=useState<{id:string;result?:Proposal}>()
  const introSwap=useRef(!!demo&&!!openSwap)
  const swapPanel=useRef<HTMLElement>(null)
  useEffect(()=>{
    if(!introSwap.current||!swap?.result)return
    introSwap.current=false
    swapPanel.current?.scrollIntoView({block:"nearest"})
  },[swap?.result])
  const [thinking,wait]=useState(false)
  const [feedback,report]=useState("")
  const [applied,markStyle]=useState<{action:string;before:Styling|undefined}>()
  const [voting,sendVote]=useState(false)
  const [lastVote,recall]=useState<{value:Vote;before?:Vote;index:number;styling?:Styling}>()
  const activeOption=choices[selectedChoice]
  const currentID=signature(worn.map(p=>p.id))
  const matching=!!activeOption&&signature(activeOption.pieces.map(p=>p.id))===currentID
  const selectedVote=personal.votes.find(v=>v.section===section&&signature(v.ids)===currentID)
  const finish=matching?quickFinish(worn,activeOption.occasion??goal,state.styling):undefined
  const poolKey=available.map(p=>[p.id,p.kind,p.color,p.fit,p.pattern,p.unavailable,p.inLaundry].join(":")).sort().join("/")
  const task=useRef<Worker|null>(null)
  useEffect(()=>{
    if(!thinking)return
    const timer=setTimeout(()=>{if(task.current){stop();report("Matching took too long. Try again or choose pieces manually.")}},15000)
    return ()=>clearTimeout(timer)
  },[thinking])
  function stop(){
    task.current?.terminate();task.current=null;wait(false)
  }
  useEffect(()=>{
    stop()
    return ()=>{task.current?.terminate();task.current=null}
  },[state,available,goal,panel])
  useEffect(()=>{offer([]);report("");recall(undefined);markStyle(undefined)},[poolKey,goal,personal.settings?.favorFresh,personal.tastes[section]?.join("|")])
  useEffect(()=>{showSwap(undefined)},[currentID,poolKey,goal,panel,outfit,personal.settings?.favorFresh,personal.tastes[section]?.join("|")])
  function replacePieces(next:Piece[],anchors?:string[],suggested=false){
    showSwap(undefined);markStyle(undefined);recall(undefined)
    stop();fix(anchors);report("");offer([]);setPins(prev=>prev.filter(id=>next.some(p=>p.id===id)))
    remember(prev=>[...prev.slice(-23),{ids:state.ids,suggested:state.suggested,styling:state.styling,anchors:fixed,priorPins:pins}])
    update({suggested,ids:next.map(p=>p.id),styling:cleanStyle(state.styling,next)})
  }
  function propose(shuffle:boolean,swapId?:string){
    if(thinking)return
    if(swapId)showSwap({id:swapId})
    else{showSwap(undefined);switchView(true)}
    const keep=swapId?pins:shuffle?[]:pins.length?pins:fixed??worn.map(p=>p.id)
    const {calendar,votes,wishes,tastes,favorites}=personal
    const request:RequestLook={swapId,section,goal,pool:available,chosen:worn,pins:keep,saved,shuffle,retry:!shuffle&&!!fixed,
      data:{calendar,votes,wishes,tastes,favorites,settings:{favorFresh:personal.settings?.favorFresh??true}}}
    function use(result:Proposal){
      stop()
      if(swapId){showSwap({id:swapId,result});return}
      if(result.pieces.length){
        replacePieces(result.pieces,shuffle?undefined:keep,true)
        if(shuffle)setPins([])
        offer(result.alternatives??[]);selectChoice(0)
        focus(keep[0]||result.pieces[0].id)
      }
      report(result.pieces.length&&!shuffle&&keep.length?result.reason+" Keeping "+worn.filter(p=>keep.includes(p.id)).map(p=>p.name).join(", "):result.reason)
    }
    wait(true);if(!swapId)report("")
    const fallback=()=>{try{use(suggest(request))}catch{stop();report("Couldn’t build this look. Try another piece.")}}
    try{
      const worker=new Worker(new URL("./suggest.worker.ts",import.meta.url))
      task.current=worker
      worker.onmessage=({data})=>{if(task.current===worker)use(data)}
      worker.onerror=()=>{if(task.current===worker)fallback()}
      worker.postMessage(request)
    }catch{fallback()}
  }
  function beginSwap(){
    const free=worn.filter(p=>!pins.includes(p.id))
    const first=free.find(p=>p.unavailable||p.inLaundry)??free.find(p=>p.group==="Shoes")??free[0]
    if(first)propose(false,first.id)
    else showSwap({id:""})
  }
  // A Help link can show sample alternatives. It never applies a change.
  useEffect(()=>{
    if(!demo||!openSwap||!outfit||!swapBase(worn))return
    beginSwap()
  },[demo,openSwap])
  function applySwap(index:number){
    const choice=swap?.result?.alternatives?.[index]
    if(!choice||!swap||pins.includes(swap.id)||voting||thinking)return
    const replacement=choice.pieces.find(p=>!worn.some(q=>q.id===p.id))
    if(!replacement||!worn.every(p=>p.id===swap.id||choice.pieces.some(q=>q.id===p.id)))return
    replacePieces(choice.pieces,undefined,true)
    focus(replacement.id);offer([choice]);selectChoice(0);report(choice.reason)
    details.current?.scrollTo(0,0)
  }
  function alternate(n:number){
    const option=choices[n]
    replacePieces(option.pieces,fixed,true)
    selectChoice(n);offer(choices);report(option.reason)
  }
  async function rate(like:boolean){
    if(!matching||voting||busy||thinking)return
    const value:Vote={section,ids:worn.map(p=>p.id),outerShirt:state.styling?.outerShirt,like}
    const pending={value,before:selectedVote,index:selectedChoice,styling:state.styling}
    sendVote(true)
    try{
      if(!await commit({op:"vote",vote:value}))return
      const other=choices.findIndex((c,i)=>i!==selectedChoice&&!personal.votes.some(v=>!v.like&&v.section===section&&signature(v.ids)===signature(c.pieces.map(p=>p.id))))
      if(!like&&other>=0)alternate(other)
      recall(pending)
    }finally{sendVote(false)}
  }
  async function undoVote(){
    if(!lastVote||voting||busy)return
    sendVote(true)
    try{
      if(!await commit({op:"vote",vote:lastVote.before??lastVote.value,undo:!lastVote.before}))return
      if(choices[lastVote.index]&&signature(lastVote.value.ids)===signature(choices[lastVote.index].pieces.map(p=>p.id))){
        const prev=choices[lastVote.index]
        selectChoice(lastVote.index);markStyle(undefined);report(prev.reason)
        update({ids:lastVote.value.ids,styling:lastVote.styling,suggested:true})
      }
      recall(undefined)
    }finally{sendVote(false)}
  }
  function pinItem(id:string){
    stop();offer([]);fix(undefined);recall(undefined);markStyle(undefined)
    showSwap(undefined)
    const next=pins.includes(id)?pins.filter(i=>i!==id):[...pins,id]
    setPins(next);report(next.length?"Complete look keeps your pins and can replace the rest.":"Complete look keeps every piece you’re wearing.")
  }
  function tryPiece(p:Piece){
    const next=wear(worn,p)
    replacePieces(next);focus(next.some(q=>q.id===p.id)?p.id:"")
  }
  function changeRole(piece:Piece,layer:boolean){
    const original=items.find(i=>i.id===piece.id)
    if(!original||!canLayer(original))return
    const next=wear(worn.filter(i=>i.id!==piece.id),layer?asLayer(original):original)
    replacePieces(next)
    focus(piece.id)
    if(layer&&!next.some(i=>i.group==="Tops"||i.group==="One-pieces")){
      switchView(false);selectKind("");choose("Tops");search("")
      notify("Choose a T-shirt underneath or use Complete look.")
    }
  }
  function style(change:Styling){
    markStyle(undefined)
    remember(prev=>[...prev.slice(-23),{styling:state.styling}])
    update({styling:{...state.styling,...change}})
  }
  function position(id:string,v:Position){
    if(!photo)return
    if(id==="photo")update({photoPos:v})
    else update({layout:{...state.layout,[transformKey(id,state.view,!!photo)]:v}})
  }
  const activeKeys=worn.map(p=>transformKey(p.id,state.view,!!photo))
  const adjusted=!!photo&&activeKeys.some(key=>{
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
  function editAvatar(){openAvatar("Body")}
  function openAvatar(next:EditorPage){
    if(panel==="avatar"&&!avatarChanged)return
    rememberPlace();openTab(next);beginSculpt(false);dress(true);showOriginal(false);chooseFocus(next==="From photo",next==="Hair");rememberBase(profile);setTemp(profile);setPanel("avatar");update({onPhoto:false})
  }
  function showPhoto(){
    if(state.photo){update({onPhoto:true});setPanel("pieces")}
    else setPanel("photo")
  }
  async function selectPhoto(file:File|undefined){
    if(!file)return
    showPhotoError("")
    const problem=photoProblem(file)
    if(problem){showPhotoError(problem);return}
    load(true)
    try{
      const bitmap=await createImageBitmap(file)
      const scale=Math.min(1,1750/Math.max(bitmap.width,bitmap.height))
      const canvas=document.createElement("canvas")
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale))
      canvas.getContext("2d")!.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close()
      const photo=canvas.toDataURL("image/jpeg",.93)
      if(photo.length<80)throw Error()
      update({photo,photoPos:original,onPhoto:true});setPanel("photo")
    }catch{showPhotoError("Couldn’t read this photo. Try a JPG, PNG or WebP under 30 MB.")}
    finally{load(false)}
  }
  function beginSave(){setTitle(state.title||"My look "+(count+1));nameLook(true)}
  async function storeDesign(copy:boolean){
    if(!canSave||!title.trim())return
    const id=!copy&&state.id||crypto.randomUUID()
    const layout=Object.fromEntries(Object.entries(state.layout).filter(([key])=>worn.some(p=>key.slice(3)===p.id)))
    const look:CustomLook={id,section,suggested:state.suggested,title:title.trim(),view:state.view,layout,styling:state.styling,ids:worn.map(p=>p.id)}
    if(await commit({op:"design",look})){update({title:look.title,id});nameLook(false);notify(demo?"Look saved in this demo":"Look saved in Saved outfits")}
  }
  const head=(label:string)=><div className="panel-head"><button className="icon outline" onClick={()=>setPanel("pieces")} aria-label="Back to clothes"><ChevronLeft size={18}/></button><h2>{label}</h2></div>
  const photoConfig=panel==="photo"
  useEffect(()=>{if(!photo&&panel==="adjust")setPanel("pieces")},[panel,photo])
  const clear=()=>{replacePieces([]);selectKind("");choose("All");setPanel("pieces");switchView(false)}
  const tray=(
          <div className="worn" role="group" aria-label="Worn pieces">
            {worn.map(p=><div key={p.id} className="pin-item">
              <button onClick={()=>pinItem(p.id)} disabled={thinking||voting} aria-label={(pins.includes(p.id)?"Unpin ":"Pin ")+p.name} title={pins.includes(p.id)?"Unpin":"Keep this piece"} aria-pressed={pins.includes(p.id)} className={pins.includes(p.id)||fixed?.includes(p.id)?"kept":undefined}>
                <PieceImage p={p}/><span><Pin size={13}/></span>
              </button>
              <button aria-label={"Remove "+p.name} onClick={()=>tryPiece(p)} title={"Remove "+p.name}><X size={14}/></button>
            </div>)}
            {!worn.length&&<p className="hint">Choose a piece from your wardrobe.</p>}
          </div>
  )
  const occasionPicker=(
            <select aria-label="Dressing room occasion" value={goal} onChange={e=>{setGoal(e.target.value as Focus);report("");offer([])}}>
              {[all,...occasions].map(o=><option key={o}>{o}</option>)}
            </select>
  )
  const suggestions=(
          <div className="suggest-tools" role="group" aria-label="Outfit suggestions">
            <button onClick={()=>propose(false)} disabled={thinking||voting} title="Keep your choices and match the rest">{thinking?<LoaderCircle className="spin" size={16}/>:<Sparkles size={16}/>}{fixed?"Try another":"Complete look"}</button>
            <button aria-label="Shuffle" onClick={()=>propose(true)} disabled={thinking||voting} title="Replace the whole outfit with a ranked match"><Shuffle size={17}/><span>Shuffle</span></button>
            {occasionPicker}
          </div>
  )
  function goBack(){
    switchView(false)
    requestAnimationFrame(()=>{(mobileToggle.current?.offsetWidth?mobileToggle:styleButton).current?.focus({preventScroll:true})})
  }
  function resizeGrid(expanded:boolean){
    if(large===expanded)return
    const rack=gallery.current
    const y=Math.max(0,rack?.getBoundingClientRect().top??0)
    const first=rack&&rack.scrollTop>0?Array.from(rack.children).find(item=>item.getBoundingClientRect().bottom>y+20):undefined
    enlarge(expanded)
    try{localStorage.setItem("drape-photo-size",expanded?"large":"compact")}catch{}
    if(first&&rack&&rack.scrollTop>0)requestAnimationFrame(()=>{rack.scrollTop+=first.getBoundingClientRect().top-rack.getBoundingClientRect().top-3})
  }
  const split=useStageLayout()
  usePageTour(panel==="avatar"?"avatar":comparing?"sizes":panel==="photo"||panel==="adjust"?"myPhoto":outfit?"outfit":"room")
  const simpleStage=!photo&&(panel==="pieces"||comparing)
  return <div className="room">
    <div className="heading room-heading">
      <h1>{panel==="avatar"?"Edit avatar":"Dressing room"}<Rays/></h1>
      {panel==="pieces"&&<div className="match-header">{suggestions}</div>}
      {panel==="avatar"?<span className="edit-step">{demo?"Sample avatar":section==="Men"?"Male avatar":"Female avatar"}</span>:comparing?<span className="edit-step">Size preview</span>:<div className="room-actions">
        <button className="text clear" disabled={!worn.length} onClick={clear}>Clear</button>
        <button className="icon outline undo" disabled={!past.length} title="Undo last change" aria-label="Undo last change" onClick={()=>{stop();showSwap(undefined);markStyle(undefined);recall(undefined);const {anchors,priorPins,...previous}=past[past.length-1];if(previous.ids){offer([]);setPins(priorPins??[]);fix(anchors);report("")}update(previous);remember(past.slice(0,-1));setPanel("pieces")}}><Undo2 size={18}/></button>
        <button className="btn primary" onClick={beginSave} disabled={!canSave||busy||comparing}><Bookmark size={18}/>Save look</button>
      </div>}
    </div>
    <div ref={workspace} className={"workspace"+(pair?" pair-focus":"")} data-split={simpleStage?split.layout:undefined}>
      <section className={"studio"+(photo?" using-photo":"")+(simpleStage?" simple-stage":"")}>
        {simpleStage&&<button type="button" className="phone-avatar stage-chip" aria-label="Avatar options" aria-haspopup="dialog" aria-expanded={avatarMenu} onClick={()=>showAvatarMenu(true)}><PersonStanding size={17}/>Avatar<ChevronDown size={14}/></button>}
        {simpleStage&&avatarMenu&&<Modal title="Avatar options" close={()=>showAvatarMenu(false)}>
          <div className="phone-sheet">
            <h2>{demo?"Sample avatar":"Avatar"}</h2>
            <p>{demo?"Changes in the demo reset on refresh.":"Personalize your fitting preview."}</p>
            <button className="sheet-line" onClick={()=>{showAvatarMenu(false);editAvatar()}}><UserRoundPen/>Edit avatar<ChevronRight/></button>
            {!demo&&<button className="sheet-line" onClick={()=>{showAvatarMenu(false);showPhoto()}}><Camera/>Try on my photo<ChevronRight/></button>}
          </div>
        </Modal>}
        <div className="stage-head">
          {shaping?<>
            <div className="segments"><button aria-pressed={!covered} onClick={()=>dress(false)}>Base layer</button><button aria-pressed={covered} onClick={()=>dress(true)}>Outfit</button></div>
            <button type="button" className="edit-base" onClick={()=>sculpt(false)}><Check size={15}/>Done</button>
          </>:panel==="avatar"?<>
            <button className="edit-base close-avatar" disabled={busy} onClick={leaveAvatar} aria-label="Back to clothes"><ChevronLeft size={17}/>Back to clothes</button>
            <span className="editor-caption">{dressingHair?"Hair & face":faceView?"Photo preview":before?"Before edits":"Proportions"}</span>
          </>:<>{demo?<span className="demo-avatar"><PersonStanding size={17}/>Sample avatar</span>:<div className="segments">
            <button onClick={()=>{update({onPhoto:false});setPanel("pieces")}} aria-pressed={!photo&&!photoConfig}><PersonStanding size={17}/>Avatar</button>
            <button onClick={showPhoto} aria-pressed={!!photo||photoConfig}><Camera size={16}/>My photo</button>
          </div>}
          <div className="stage-edit">
            <button className="edit-base" onClick={photo?()=>setPanel("photo"):editAvatar} aria-label={photo?"Edit photo":"Edit avatar"} title={photo?"Edit photo":"Edit avatar"}>{photo?<PenLine size={17}/>:<UserRoundPen size={17}/>}<span>{photo?"Edit photo":"Edit avatar"}</span></button>
          </div></>}
        </div>
        <Turntable rotationEntry={demo&&openRotation} reviewBody={reviewBody} mobileView={simpleStage?{split,mode:state.view,change:view=>update({view})}:undefined} grooming={dressingHair} shape={shaping?{selected:zone,select:selectZone,change:setTemp}:undefined} start3D={use3D} idleMotion={idleMotion} saveBack={saveBack} demo={demo} editingFace={panel==="avatar"&&faceView} enabled={!photo&&!photoConfig} profile={previewProfile} section={section} items={displayItems} styling={state.styling}>
          <Figure section={section} profile={previewProfile} items={displayItems} mode={state.view} layout={photo?state.layout:{}} styling={state.styling} photo={photo} photoPos={state.photoPos} editing={photo&&(panel==="adjust"||photoConfig)?selected:""} onDrag={position}/>
        </Turntable>
        {simpleStage&&!pair&&<StageHandle {...split}/>}
        {reviewBody?<div className="stage-foot body-review">
          <div className="segments" role="group" aria-label="Compare avatar changes">
            <button type="button" disabled={!changedProfile} aria-pressed={before} onClick={()=>showOriginal(true)}>Before</button>
            <button type="button" aria-pressed={!before} onClick={()=>showOriginal(false)}>After</button>
          </div>
          {!!worn.length&&<button type="button" className="edit-base" onClick={()=>dress(!covered)}><Shirt size={16}/>{covered?"Base layer":"Show outfit"}</button>}
        </div>:dressingHair?<div className="stage-foot hair-foot"><span>{displayItems.length!==worn.length?"Headwear and glasses hidden while editing":"Drag in 3D to check the profile"}</span></div>:shaping?<div className="stage-foot shaping-controls">
          <button type="button" className="edit-base" onClick={restoreShape} aria-label="Restore starting proportions" title="Restore starting proportions"><RotateCcw size={16}/></button>
          <div className="shape-readout">
            <button type="button" aria-label={"Decrease "+selection[1]} disabled={shapeValue<=selection[2]} onClick={()=>setTemp(adjust(temp,selection,shapeValue-1))}>−</button>
            <output>{selection[1]} {shapeValue>0?"+":""}{shapeValue}</output>
            <button type="button" aria-label={"Increase "+selection[1]} disabled={shapeValue>=selection[3]} onClick={()=>setTemp(adjust(temp,selection,shapeValue+1))}>+</button>
          </div>
        </div>:<div className="stage-foot">
          <div className="segments">{(["Illustrated","Item photos"] as const).map(mode=><button key={mode} aria-pressed={state.view===mode} onClick={()=>update({view:mode})}>{mode}</button>)}</div>
          {!pair&&!photo&&!!sizeable.length&&(panel==="pieces"||comparing)&&<button className="edit-base try-sizes" aria-label="Try sizes" aria-pressed={comparing} onClick={compareSizes}><Ruler size={16}/>Sizes</button>}
          {photo&&!photoConfig&&<button disabled={!worn.length} aria-pressed={panel==="adjust"} className="edit-base adjust" onClick={()=>setPanel(panel==="adjust"?"pieces":"adjust")}><SlidersHorizontal size={16}/>Align clothes</button>}
        </div>}
      </section>
      <div className={"room-panel"+(panel==="pieces"?" closet-pane":"")} key={panel}>
        {panel==="pieces"?<>
          <div className="mobile-matches">
            {suggestions}
            <button className="text view-outfit" ref={mobileToggle} onClick={()=>outfit?goBack():switchView(true)} aria-expanded={outfit}>
              {outfit?<><ChevronLeft size={16}/>Clothes</>:<><SlidersHorizontal size={16}/>On you ({worn.length})</>}
            </button>
          </div>
          <div hidden={outfit} className={"closet-gallery"+(large?" show-large":"")}>
            <div className={"rack-title"+(searchOpen?" search-open":"")}>
              {source}
              <div className="rack-find" ref={searchField} onKeyDown={e=>{if(e.key==="Escape"&&!query)openSearch(false)}}>
                <SearchBox term={query} change={search} label="Search pieces or brands"/>
              </div>
              <button className="icon rack-lookup" aria-label={searchOpen?"Close search":"Search clothes"} aria-expanded={searchOpen} onClick={()=>{if(searchOpen)search("");openSearch(!searchOpen)}}>{searchOpen?<ChevronLeft size={20}/>:<Search size={18}/>}</button>
              <button type="button" className="rack-density icon" aria-label={large?"Show three columns":"Show two columns"} title={large?"Show three columns":"Show two columns"} onClick={()=>resizeGrid(!large)}>{large?<Grid3X3 size={19}/>:<Grid2X2 size={19}/>}</button>
              <div className="view-density" role="group" aria-label="Clothing photo size">
                <button aria-label="Large photos" aria-pressed={large} onClick={()=>resizeGrid(true)} title="Large photos"><Grid2X2 size={18}/></button>
                <button aria-label="More pieces per row" aria-pressed={!large} onClick={()=>resizeGrid(false)} title="More pieces per row"><Grid3X3 size={18}/></button>
              </div>

            </div>
            <div className="pills rack-tabs" role="group" aria-label="Clothing categories">
              <TypeFinder current={selectedGroup==="New samples"?"All":selectedGroup} items={available} value={exact} select={(k,button)=>{search("");openSearch(false);changeCategory("All",button,k)}}/>
              {(["All",...(hasNew?["New samples" as const]:[]),...groups.filter(g=>g!=="One-pieces"||available.some(p=>p.group===g))] as const).map(g=><button key={g} className="pill" aria-pressed={!exact&&g===selectedGroup} onClick={e=>changeCategory(g,e.currentTarget)}>{g}</button>)}</div>
            {!outfit&&feedback&&<div role="status" className="rack-note">{feedback}<button aria-label="Dismiss tip" onClick={()=>report("")}><X size={16}/></button></div>}
            <div className="rack" role="region" aria-label="Clothes" ref={gallery} key={JSON.stringify([selectedGroup,query,exact,available[0]?.id])}>
            {filtered.map((p,i)=>{
              const on=worn.some(q=>q.id===p.id)
              return <div className="rack-choice" key={p.id}><button aria-pressed={on} onClick={()=>tryPiece(p)} aria-label={p.name} title={p.name}>
                <RackThumbnail p={p} first={i<8}>{on&&<span><Check size={14} strokeWidth={3}/></span>}
                {p.inLaundry?<small>In laundry</small>:p.unavailable?<small>Paused</small>:p.sample&&available.some(i=>!i.sample)?<small>Sample</small>:null}</RackThumbnail>
                <div>{p.name}</div>
                {sizeText(p)&&<div className="size-meta">{sizeText(p)}</div>}
              </button>
              {base&&!on&&canLayer(p)&&<button className="layer-action" title={"Wear "+p.name+" over "+base.name} onClick={()=>changeRole(p,true)} aria-label={"Layer "+p.name+" over "+base.name}><Layers size={15}/><span>Wear over</span></button>}
            </div>})}
            {!filtered.length&&<div className="rack-empty"><Shirt size={30}/>{query||exact||selectedGroup!=="All"?<><p>No matching pieces.</p><button className="btn outline" onClick={()=>{search("");selectKind("");choose("All")}}>Clear filters</button></>:<p>{demo?"No pieces here yet.":"Choose Add item at the top to start your wardrobe."}</p>}</div>}
          </div>
            {!outfit&&<div className="outfit-tray">
              <div className="tray-title">On you<small aria-live="polite">{pins.length?pins.length+" pinned":worn.length+" "+(worn.length===1?"piece":"pieces")}</small></div>
              {tray}
              <button className="text outfit-link" ref={styleButton} aria-label="Style & fit" title="Style, compare or plan your outfit" onClick={()=>switchView(true)}><SlidersHorizontal size={16}/><span>Style &amp; fit</span><ChevronRight size={16}/></button>
            </div>}
          </div>
          {outfit&&<div className="outfit-panel" ref={details} onKeyDown={e=>{if(e.key==="Escape"&&!e.defaultPrevented)goBack()}}>
            <div className="rack-heading">
              <button className="text back-rack" ref={returnButton} onClick={goBack}><ChevronLeft size={17}/>Back to clothes</button>
              <button className="text plan-now" disabled={!canSave||busy} onClick={()=>plan({...state,ids:worn.map(p=>p.id)})}><CalendarPlus size={17}/>Plan or log</button>
              <button onClick={clear} disabled={!worn.length} className="text mobile-clear">Clear</button>
            </div>
            <div className="outfit-title">
              <h2>On you <span>{worn.length}</span></h2>
              <div className="phone-occasion">{occasionPicker}</div>
              <div className="compare-foot"><button className="text" disabled={!canSave} onClick={()=>compare({...state,ids:worn.map(p=>p.id)})}><Columns2 size={16}/>Compare this look</button>{comparison}</div>
            </div>
            {tray}
          {swapBase(worn)&&<section className="one-swap" ref={swapPanel}>
            <button type="button" className="swap-toggle" aria-expanded={!!swap} disabled={voting||busy||thinking&&!swap}
              onClick={()=>{
                if(swap){stop();showSwap(undefined);return}
                beginSwap()
              }}><ArrowLeftRight size={17}/>Swap one piece<ChevronDown size={17}/></button>
            {swap&&(!swap.id?<p role="status">Every piece is pinned. Unpin one to swap it.</p>:<>
              <label>Replace
                <select aria-label="Piece to replace" disabled={thinking||busy||voting} value={swap.id} onChange={e=>propose(false,e.target.value)}>
                  {worn.map(p=><option key={p.id} value={p.id} disabled={pins.includes(p.id)}>{p.name}{pins.includes(p.id)?" · Pinned":""}</option>)}
                </select>
              </label>
              <p role="status">{thinking?"Checking your wardrobe…":swap.result?.alternatives?.length?"Choose a replacement. Everything else stays on.":swap.result?.reason||"Select another piece or try again."}</p>
              {!!swap.result?.alternatives?.length&&<CompareSwaps key={swap.id} original={worn} replace={swap.id}
                options={swap.result.alternatives} styling={state.styling} mode={state.view} three={use3D}
                profile={profile} section={section} disabled={busy||thinking||voting} apply={applySwap}/>}
              {swap.result?.alternatives?.length?<div className="swap-tiles">
                {swap.result.alternatives.map((choice,i)=>{
                  const next=choice.pieces.find(p=>!worn.some(q=>q.id===p.id))
                  return next?<button type="button" title={choice.reason} key={next.id} disabled={busy||thinking||voting} onClick={()=>applySwap(i)} aria-label={"Swap in "+next.name}>
                    <span><PieceImage p={next}/></span><b>{next.name}</b><small>{choice.occasion}</small>
                  </button>:null
                })}
              </div>:null}
            </>)}
          </section>}
          {!swap&&choices.length>1&&<div className="look-options" role="group" aria-label="Top outfit choices">{choices.map((look,i)=>{
            const reference=choices[0].pieces
            const preview=cardPieces(look.pieces,reference,fixed??[])
            const removed=i&&!changes(look.pieces,reference).length?changes(reference,look.pieces)[0]:undefined
            const label=removed?"No "+removed.kind.toLowerCase():preview[0].name
            const names=look.pieces.map(p=>p.name).join(", ")
            return <button key={i} type="button" onClick={()=>alternate(i)} title={names} aria-label={"Look "+(i+1)+", "+names}
              disabled={thinking||voting} aria-pressed={selectedChoice===i}>
              <span>Look {i+1}</span>
              <span className="look-changes" aria-hidden="true">{preview.map(p=><i key={p.id}><PieceImage p={p}/></i>)}</span>
              <small>{label}</small>
            </button>
          })}</div>}
          {!swap&&<p role="status" className="suggest-tip">{thinking?"Matching your pieces…":feedback||(fixed?"Try another keeps your original pieces.":"Pin pieces to keep them. With no pins, Complete look keeps the whole outfit.")}</p>}
          {!swap&&matching&&!thinking&&<div className="look-feedback">
            <div className="feedback-actions">
              {applied?<button className="finish-action" onClick={()=>{update({styling:applied.before});markStyle(undefined);remember(past.slice(0,-1))}}><Undo2 size={15}/>Undo styling</button>:
                finish&&<button className="finish-action" title={finish.why} onClick={()=>{style(finish.patch);markStyle({action:finish.action,before:state.styling})}}><SlidersVertical size={15}/>{finish.action}</button>}
              <button disabled={busy||voting||selectedVote?.like===true} aria-pressed={selectedVote?.like===true} onClick={()=>rate(true)}><Heart size={15}/>My style</button>
              <button disabled={busy||voting||selectedVote?.like===false} aria-pressed={selectedVote?.like===false} onClick={()=>rate(false)}><ThumbsDown size={15}/>Pass</button>
            </div>
            {lastVote&&<div className="vote-result" role="status"><span>{lastVote.value.like?"Liked":"Passed"} look {lastVote.index+1}{demo?" in this demo":""}.</span><button className="text" disabled={busy||voting} onClick={undoVote}><Undo2 size={14}/>Undo {lastVote.value.like?"like":"pass"}</button></div>}
            {lastVote&&!lastVote.value.like&&<WhyPass stock={items} key={signature(lastVote.value.ids)} label={"Why pass on look "+(lastVote.index+1)+"?"} busy={busy||voting} vote={lastVote.value} commit={commit} changed={value=>recall(v=>v&&signature(v.value.ids)===signature(value.ids)?{...v,value}:v)}/>}
          </div>}
          {worn.some(p=>fitReport(p,profile.measurements,profile))&&<details className="room-fit"><summary>Fit analysis</summary>
            {worn.map(p=><FitNote key={p.id} p={p} compact body={profile.measurements} usual={profile}/>)}<p className="hint">Fit estimates use measurements, a brand chart or your usual label.</p>
          </details>}
          {worn.length>0&&<section className="style-controls">
          <h3><SlidersVertical size={17}/>Style this outfit</h3>
          {shirt&&<div className="role-choice">
            <span>{shirt.name}</span>
            <div className="segments" role="group" aria-label="Shirt role">
              <button aria-pressed={!outer} onClick={()=>outer&&changeRole(shirt,false)}>As top</button>
              <button aria-pressed={!!outer} onClick={()=>!outer&&changeRole(shirt,true)}>As outer</button>
            </div>
          </div>}
          <Advice items={worn} styling={state.styling} goal={goal} apply={style}/>
          <WearOptions items={worn} styling={state.styling} onChange={style}/>
          </section>}
            {!worn.length&&<button className="btn outline browse-again" onClick={goBack}><Shirt size={17}/>Browse clothes</button>}
          </div>}
        </>:comparing?<>
          {pair&&<PairControls pair={pair} left={first} choose={showFirst} close={exitPair}/>}
          {head("Compare fit")}
          <PreviewOnAvatar.Provider value={capture=>{showFirst(false);inspect(capture)}}>
          <SizePanel key={chosenId} save={demo?undefined:async request=>{
            if(!await commit(request))return false
            pickSize(request.id);setPanel("pieces");notify("Item updated")
            return true
          }} example={example} visible={demo?[]:available} favorites={personal.favorites} section={section} outfit={worn} styling={state.styling} pieces={sizeable} chosen={piece} size={typeof comparingSize==="string"?comparingSize:""} dimensions={typeof comparingSize==="string"?undefined:comparingSize} cut={cut} fabric={fabric} change={(v,fit,family)=>{if(piece)tryOn(piece.id);trySize(v);tryCut(fit);tryFabric(family)}} select={pickSize} profile={profile}
            done={()=>setPanel("pieces")} edit={demo?undefined:()=>openAvatar("Measurements")}/>
          </PreviewOnAvatar.Provider>
        </>:panel==="avatar"?<>
          {avatarChanged?<div className="avatar-options">
            <p className="warning" role="alert">Your saved avatar changed while you were editing. Reload the latest version to keep those changes. This will discard your unsaved avatar edits.</p>
            <button className="btn primary" onClick={editAvatar}><RotateCcw size={16}/>Reload saved avatar</button>
          </div>:<AvatarEditor before={before} sculpt={sculpt} sculpting={shaping} initial={editorTab} dirty={dirty} flag={flag} demo={demo} current={state.photo} focus={chooseFocus} section={section} p={temp} set={editBody} busy={busy} save={async()=>{if(await commit({op:"avatar",section,profile:temp,prior:personal.settingsVersion??null})){setPanel("pieces");notify("Avatar saved")}}}/>}
        </>:<>
          {head(photoConfig?"My photo":"Align clothes on photo")}
          {photoConfig&&<>
            <button className="photo-create-link" disabled={loading} onClick={()=>openAvatar("From photo")}><UserRoundPen size={19}/>{photo?"Create 3D avatar from this photo":"Create a 3D avatar from photos"}</button>
            <p className="hint">Use a front-facing, full-body photo with your arms relaxed and feet visible. Your photo stays in this tab and clears on refresh.</p>
            <input hidden ref={uploader} type="file" accept="image/*" onChange={e=>{selectPhoto(e.target.files?.[0]);e.target.value=""}}/>
            {photoError&&<p role="alert" className="upload-error">{photoError}</p>}
            <div className="pick-photo">
              <button className={"btn "+(photo?"outline":"primary")} disabled={loading} onClick={()=>uploader.current?.click()}>{loading?<LoaderCircle size={19} className="spin"/>:<ImagePlus size={18}/>}{loading?"Preparing photo…":photo?"Change photo":"Choose photo"}</button>
              {photo&&<button className="text delete" onClick={()=>{update({photo:undefined,onPhoto:false,photoPos:original});setPanel("pieces")}}><Trash2 size={15}/>Remove photo</button>}
            </div>
          </>}
          {!photoConfig&&<div className="fit-line">
            <span className="hint">{adjusted?"Custom positions on this photo":"Position pieces over your photo. This does not affect your avatar."}</span>
            {adjusted&&<button className="text" onClick={refit}><RotateCcw size={15}/>Reset all positions</button>}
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
    <p className="hint visual-note">{photo?"Photo alignment only affects this front view.":"Drag to turn in 3D. Switch between Front and Back in 2D. Sides and missing backs are estimates."}</p>
    {demo&&<p className="hint visual-note">Demo changes reset on refresh.</p>}
    {leaving&&<Modal title="Discard avatar edits?" close={()=>askLeave(undefined)}>
      <div className="inset"><h2>Discard avatar edits?</h2>
        <p className="muted">Your outfit will stay as it is. To keep your changes, choose Keep editing and then Save avatar.</p>
        <div className="footer"><button className="btn outline" autoFocus onClick={()=>askLeave(undefined)}>Keep editing</button>
          <button className="btn danger" onClick={()=>{const next=leaving.next;askLeave(undefined);setPanel("pieces");next()}}>Discard edits</button>
        </div>
      </div>
    </Modal>}
    {naming&&<Modal title="Save look" close={()=>!busy&&nameLook(false)}>
      <form data-unsaved={title!==(state.title||"My look "+(count+1))} className="inset save-look" onSubmit={e=>{e.preventDefault();storeDesign(false)}}>
        <h2>Save look</h2>
        <div className="look-recap">{worn.map(p=><span key={p.id}><PieceImage p={p}/></span>)}</div>
        <label className="field">Look name<input autoFocus required maxLength={60} aria-invalid={!title.trim()} value={title} onChange={e=>setTitle(e.target.value)}/></label>
        {!title.trim()&&<p className="error" role="alert">Enter a name for this look.</p>}
        <p className="hint">{worn.length} {worn.length===1?"piece":"pieces"} · {section} · {state.view}</p>
        {demo&&<p className="hint">This look stays in the demo until you refresh, reset or leave.</p>}
        {photo&&<p className="hint">Only the outfit and adjustments are saved. Your personal photo stays in this tab.</p>}
        <div className="footer">{state.id&&<button className="btn outline" type="button" disabled={busy||!title.trim()} onClick={()=>storeDesign(true)}>Save a copy</button>}<button className="btn primary" disabled={busy||!title.trim()}>{busy?"Saving…":state.id?"Update look":"Save look"}</button></div>
      </form>
    </Modal>}
  </div>
}
export function Designs({plan,compare,looks,items,profile,open,remove}:{plan:(d:Draft)=>void;compare:(d:Draft)=>void;looks:CustomLook[],items:Piece[],profile:Profile,open:(d:CustomLook)=>void,remove:(d:CustomLook)=>void}){
  const [deleting,set]=useState<CustomLook>()
  return <>
    <h2 className="saved-heading">My creations</h2>
    <div className="outfits creations">{looks.map((d,i)=><article className={"look theme"+i%3} key={d.id}>
      <button className="look-main" onClick={()=>open(d)} aria-label={"Edit "+d.title}>
        <div className="board"><Figure profile={profile} section={d.section} items={resolve(d.ids,items,d.styling)} mode={d.view} layout={d.layout} styling={d.styling}/><span className="match"><PenLine size={15}/>Edit look</span></div>
        <div className="caption"><div><h2>{d.title}</h2><p>{d.ids.length} {d.ids.length===1?"piece":"pieces"}<i/>{d.view}</p></div></div>
      </button>
      <div className="compare-foot card-shortcuts">
        <button className="text" onClick={()=>plan(d)} aria-label={"Plan "+d.title}><CalendarPlus size={16}/>Plan</button>
        <button className="text" onClick={()=>compare(d)}>+ Compare</button>
      </div>
      <button className="icon love" aria-label={"Delete "+d.title} onClick={()=>set(d)}><Trash2 size={18}/></button>
    </article>)}</div>
    {deleting&&<Modal title="Delete look" close={()=>set(undefined)}><div className="inset"><h2>Delete this look?</h2><p className="muted">Your clothes will stay in your wardrobe.</p>
      <div className="footer"><button className="btn outline" onClick={()=>set(undefined)}>Cancel</button><button className="btn danger" onClick={()=>{remove(deleting);set(undefined)}}>Delete look</button></div>
    </div></Modal>}
  </>
}

function WearOptions({items,styling,onChange}:{items:Piece[];styling?:Styling;onChange:(v:Styling)=>void}){
  const {layer,zip,closure,canTuck,tuck,canRoll,rolled}=styleOptions(items,styling)
  const buttons=items.some(hasPlacket)&&!items.some(p=>p.kind==="Tie")
  const pants=items.some(canCuff)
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

function Advice({items,styling,goal,apply}:{items:Piece[];styling?:Styling;goal:Focus;apply:(v:Styling)=>void}){
  const {steps,values,occasion}=finishLook(items,goal)
  if(!steps.length)return null
  const applied=Object.keys(values).every(key=>styling?.[key as keyof Styling]===values[key as keyof Styling])
  return <details className="advice">
    <summary><Sparkles size={16}/> Styling tips <span>{occasion}</span></summary>
    <ul>{steps.map(step=><li key={step.action}><strong>{step.action}.</strong> {step.why}</li>)}</ul>
    <button type="button" className="btn primary" disabled={applied} onClick={()=>apply(values)}>{applied?<><Check size={15}/>Styling applied</>:"Apply styling"}</button>
  </details>
}

function RackThumbnail({p,first,children}:{p:Piece;first:boolean;children:ReactNode}){
  const ref=useRef<HTMLDivElement>(null)
  const [visible,show]=useState(false)
  useEffect(()=>{
    const card=ref.current
    if(!card||first||visible)return
    return nearRack(card.closest(".rack"),card,()=>show(true))
  },[first,visible])
  return <div className="thumbnail" ref={ref}>{(first||visible)&&<PieceImage p={p}/>}{children}</div>
}
