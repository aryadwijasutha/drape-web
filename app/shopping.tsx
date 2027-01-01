"use client"
import {usePageTour} from "./section-tour"
import {useEffect,useMemo,useState} from "react"
import {ShoppingBag,Pencil,Check} from "lucide-react"
import {preferences,gaps,type ClosetData} from "./advisor"
import {FitMemory} from "./size-ui"
import {useFlatPreview} from "./flat-controls"
import {useArt} from "./art"
import {Menu} from "./ui"
import {type Wish} from "./personal"
import {all,sectionOf,picture,occasions,type Focus,type Piece,type Saved,type Section} from "./catalog"
import {type Profile} from "./closet"
import {EditItem,Flatlay,PieceImage,Rays,Match} from "./ui"
import {rank} from "./style"
import {FitNote} from "./insights"
import {rupiah,fitReport} from "./personal"
import {chartFor,dimensionsCm} from "./sizing"

type Candidate={item:Piece;file?:Blob;preview?:string;fromSamples?:boolean}
type Props={section:Section;owned:Piece[];samples:Piece[];saved:Saved[];data:ClosetData;commit:(payload:object,file?:Blob)=>Promise<boolean>;profiles:Partial<Record<Section,Profile>>;busy:boolean;buy:(p:Piece,file?:Blob)=>Promise<boolean>}
function CheckResult({candidate,props,back,wishlist}:{candidate:Candidate;props:Props;back:()=>void;wishlist:()=>void}){
  const {section,owned,samples,saved,data,profiles,busy,buy}=props
  const [demo,toggle]=useState(!!candidate.fromSamples)
  const [round,shuffle]=useState(0)
  const {item,file,preview}=candidate
  const existing=data.wishes.find(w=>w.item.id===item.id)
  const [priority,setPriority]=useState<Wish["priority"]>(existing?.priority??"Medium")
  const local=useFlatPreview(file,item.kind,item.flatLay)
  const stored=useArt(item,false)
  const src=local.url??preview??stored?.src??picture(item)
  const pool=demo?samples:owned
  const styles=data.tastes[section]??[]
  const check=useMemo(()=>rank([...pool,{...item,photo:src,sample:true}],all,item.id,saved,round,preferences([...owned,...samples],data,section,"Top picks")),[pool,item,src,owned,samples,saved,round,data,section])
  const similar=pool.filter(p=>p.kind===item.kind&&p.color===item.color)
  const compatible=pool.filter(p=>check.partners.includes(p.id))
  const body=profiles[section]?.measurements,report=fitReport(item,body)
  const guide=chartFor(item.brand,section,item.group)
  const ref=item.group==="Bottoms"?(body?.hipsCm?"hipsCm":"waistCm"):"chestCm"
  const value=body?.[ref]
  const sizes=value?guide?.rows.filter(r=>r.ranges.some(v=>v.field===ref&&v.min<=value&&v.max>=value)):undefined
  const title=!pool.length?"Start with your wardrobe":report?.caution?"Check the size first":similar.length?"You own something similar":
    !check.total?"No strong matches yet":check.total>=3?"A versatile addition":"A few good pairings"
  const explanation=!pool.length?"Add clothes to see how this piece works with what you own, or test it with samples.":
    report?.caution?"Compare garment measurements before choosing this size.":similar.length?"Compare the fit and fabric with your existing pieces before buying.":
    !check.total?"This item needs more complementary pieces or a different color.":"These looks meet your match threshold. Only available pieces are included."
  return <div className="shopping-result">
    <div className="shopping-summary">
      <div className="shopping-thumb"><PieceImage p={{...item,sample:true,photo:src}}/></div>
      <div><div className="over">{[item.brand,item.name,item.size,item.price!==undefined?rupiah(item.price):""].filter(Boolean).join(" · ")}</div>
        <h2>{demo?"Sample comparison":title}</h2><p className="muted">{demo?"These results use sample pieces only.":explanation}</p>
        <div className="shopping-numbers"><span><b>{check.total}</b> strong looks</span><span><b>{compatible.length}</b> compatible pieces</span><span><b>{similar.length}</b> similar pieces</span></div>
        <div className="day-actions">
          <button className="btn outline" disabled={busy} onClick={back}><Pencil size={16}/>Edit details</button>
          {(file||item.photo)?<button className="btn primary" disabled={busy} onClick={async()=>{if(await buy(item,file))back()}}><Check size={17}/>Add to wardrobe</button>:<span className="hint">Add a photo in Edit details to move this piece into your wardrobe.</span>}
        </div>
      </div>
    </div>
    <div className="wish-actions">
      <b>Purchase priority</b><div className="segments">{(["High","Medium","Low"] as const).map(v=><button key={v} aria-pressed={priority===v} onClick={()=>setPriority(v)}>{v}</button>)}</div>
      <button className="btn outline" disabled={busy} onClick={async()=>{if(await props.commit({op:"wish",piece:item,priority},file))wishlist()}}>{existing?"Update wishlist":"Save to wishlist"}</button>
    </div>
    <div className="shop-controls">
      <div className="segments">{["My wardrobe","Samples"].map((label,i)=><button key={label} aria-pressed={demo===!!i} onClick={()=>{toggle(!!i);shuffle(0)}}>{label}</button>)}</div>
      <span className="hint">{section} · {styles.length?styles.join(" · "):"All styles"}</span>
    </div>
    <FitMemory pieces={owned} item={item}/>
    <FitNote p={item} body={body}/>
    {sizes&&sizes.length>0&&<p className="hint guide-tip">{guide?.name} · {dimensionsCm[ref]} {value} cm falls in {sizes.map(s=>s.label).join(" or ")}. Check the product’s own chart.</p>}
    {[{label:"Similar pieces",list:similar},{label:"Compatible pieces",list:compatible}].map(({label,list})=>list.length>0&&
      <details className="shop-list" key={label} open={label==="Similar pieces"}>
        <summary>{label} ({list.length})</summary>
        <div className="partner-list">{list.map(p=><div key={p.id}><span className="tiny"><PieceImage p={p}/></span>{p.name}</div>)}</div>
      </details>)}
    {check.looks.length>0&&<>
      <div className="section-title"><h2>Ways to wear it</h2>{check.more&&<button className="text" onClick={()=>shuffle(round+1)}>Show more looks</button>}</div>
      <div className="outfits">{check.looks.map((look,i)=><article className={"look theme"+i} key={look.ids.join("/")}>
        <div className="board"><Flatlay look={look}/><Match score={look.score}/></div>
        <h3>{look.title} · {look.occasion}</h3><p className="hint">{look.pieces.map(p=>p.name).join(" · ")}</p>
      </article>)}</div>
    </>}
    <p className="hint shopping-note">Strong looks are distinct combinations that scored at least 77. Similar pieces share the same type and color. Price is for your reference.</p>
  </div>
}

const tabs=["Check an item","Wardrobe gaps","Wishlist","My sizes"] as const
type Tab=typeof tabs[number]
function GapList({props,check}:{props:Props;check:(p:Piece,sample:boolean)=>void}){
  const [focus,set]=useState<Focus>(all)
  const [group,pick]=useState("All categories")
  const [sample,toggle]=useState(false)
  const {data,owned,section,samples}=props
  const stock=sample?samples:owned
  const results=useMemo(()=>gaps(stock,section,preferences([...owned,...samples],data,section,"Top picks"),focus),[stock,section,data,focus,owned,samples])
  const list=results.filter(v=>group==="All categories"||v.item.group===group)
  return <>
    <div className="shop-controls">
      <div className="segments">{["My wardrobe","Samples"].map((v,i)=><button key={v} aria-pressed={sample===!!i} onClick={()=>{toggle(!!i);pick("All categories")}}>{v}</button>)}</div>
      <div className="gap-controls"><Menu className="extra" value={focus} label={focus} onPick={v=>{set(v);pick("All categories")}} options={[all,...occasions]}/>
      <Menu className="extra" label={group} value={group} onPick={pick} options={["All categories",...new Set(results.map(v=>v.item.group))]}/></div>
    </div>
    <h2>Which pieces unlock the most looks?</h2>
    <p className="hint shopping-note">Each idea is tested separately against {sample?"the sample wardrobe":"your available pieces"}. Items you own in the same type and color are skipped. Counts are estimates for distinct strong combinations, with accessory and layer variations counted once per core look.</p>
    {list.length?<div className="gap-grid">{list.map(({item,count,partners,best})=><article key={item.name}>
      <div className="gap-thumb"><PieceImage p={{...item,sample:true}}/></div>
      <div><h3>{item.name}</h3><strong>+{count} {count===1?"look":"looks"}</strong><p className="hint">{partners} compatible {partners===1?"piece":"pieces"}</p></div>
      <div className="day-thumbs">{best.pieces.filter(p=>p.id!==item.id).map(p=><span key={p.id}><PieceImage p={p}/></span>)}</div>
      <button className="text" onClick={()=>check({...item,id:crypto.randomUUID()},sample)}>Check this item</button>
    </article>)}</div>:<p className="insight-empty">No strong additions found. Add more pieces, try another occasion or explore the sample wardrobe.</p>}
  </>
}
function Wishlist({props,review}:{props:Props;review:(item:Piece)=>void}){
  const [removing,ask]=useState("")
  const order={High:1,Medium:2,Low:3}
  const {owned,data,section,samples,saved}=props
  const rows=useMemo(()=>{
    const prefs=preferences([...owned,...samples],data,section,"Top picks")
    return data.wishes.map(w=>({...w,check:rank([...owned,w.item],all,w.item.id,saved,0,prefs)}))
      .sort((a,b)=>order[a.priority]-order[b.priority]||b.check.total-a.check.total)
  },[owned,data,section,samples,saved])
  if(!rows.length)return <p className="insight-empty">Your wishlist is empty. Check an item, then choose Save to wishlist.</p>
  return <><div className="section-title"><h2>{rows.length} {rows.length===1?"wish":"wishes"}</h2><p className="hint">Sorted by priority, then outfit count</p></div>
    <div className="gap-grid">{rows.map(({item,priority,check})=><article key={item.id}>
      <div className="gap-thumb"><PieceImage p={item.photo?item:{...item,sample:true}}/></div>
      <div><small>{priority} priority</small><h3>{item.name}</h3><strong>{item.price!==undefined?rupiah(item.price):"No price"}</strong>
        <p className="hint">{[item.brand,item.size].filter(Boolean).join(" · ")}</p>
        <p className="hint">{check.total} strong looks · {check.partners.length} compatible pieces</p></div>
      <button className="text" onClick={()=>review(item)}>Review &amp; edit</button>
      {removing===item.id?<div className="day-actions"><button className="text delete" disabled={props.busy} onClick={()=>props.commit({op:"forgetWish",id:item.id})}>Confirm removal</button><button className="text" onClick={()=>ask("")}>Keep</button></div>:
      <button className="text delete" onClick={()=>ask(item.id)}>Remove</button>}
    </article>)}</div></>
}
export function Shopping(props:Props){
  const [candidate,set]=useState<Candidate>()
  const [seed,prefill]=useState<Piece>()
  const [version,reset]=useState(0)
  const [tab,change]=useState<Tab>("Check an item")
  usePageTour(tab==="Wishlist"?"wishes":tab==="My sizes"?"memory":tab==="Wardrobe gaps"?"gaps":"shopping")
  function begin(p?:Piece,preview=false,fromSamples=false){
    prefill(p);change("Check an item");reset(v=>v+1);set(p&&preview?{item:p,fromSamples}:undefined);window.scrollTo({top:0})
  }
  function review(item:Piece,file?:Blob){
    set({item,file,preview:file?URL.createObjectURL(file):undefined})
    window.scrollTo({top:0})
  }
  const url=candidate?.preview
  useEffect(()=>()=>{if(url)URL.revokeObjectURL(url)},[url])
  const records=props.owned.filter(p=>p.fitNote&&p.brand&&p.size)
  const brands=records.filter((p,i)=>records.findIndex(q=>q.brand?.trim().toLowerCase()===p.brand?.trim().toLowerCase()&&p.kind===q.kind)===i)
  return <div className="shopping">
    <div className="heading"><div><h1>Shopping assistant<Rays/></h1>
      <p className="sub">Check a potential purchase against your wardrobe.</p></div>
      {(candidate||seed)&&tab==="Check an item"&&<button className="btn outline" disabled={props.busy} onClick={()=>begin()}><ShoppingBag size={17}/>Check another</button>}
    </div>
    <div className="tool-bar"><div className="tool-tabs">{tabs.map(t=><button key={t} aria-pressed={tab===t} disabled={props.busy} onClick={()=>change(t)}>{t}{t==="Wishlist"?" ("+props.data.wishes.length+")":""}</button>)}</div></div>
    <div hidden={!!candidate||tab!=="Check an item"} className="shop-form">
      <EditItem key={version} piece={seed} section={props.section} pieces={props.owned} profiles={props.profiles} shopping submit={review} remove={()=>{}} busy={props.busy} affected={false}/>
    </div>
    {tab==="Check an item"&&candidate&&<CheckResult props={props} candidate={candidate} back={()=>{set(undefined);window.scrollTo({top:0})}} wishlist={()=>{begin();change("Wishlist")}}/>}
    {tab==="Wardrobe gaps"&&<GapList props={props} check={(p,sample)=>begin(p,true,sample)}/>}
    {tab==="Wishlist"&&<Wishlist props={props} review={p=>begin(p,true)}/>}
    {tab==="My sizes"&&<div className="memory-grid"><p className="hint">Open a piece in Wardrobe and mark it Tight, Just right or Loose. Drape groups your fit history by brand and garment type. Cuts vary between collections.</p>
      {brands.map(item=><FitMemory key={item.id} pieces={props.owned} item={item}/>)}
      {!brands.length&&<p className="insight-empty">No fit notes yet for pieces with a brand and label size.</p>}</div>}
  </div>
}
