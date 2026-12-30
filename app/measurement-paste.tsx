"use client"
import {useState} from "react"
import {ClipboardList,ChevronDown,Undo2} from "lucide-react"
import {dimensionsCm,isGirth,widthName,type SizeKey,type Dimension,type SizeInput} from "./sizing"
import {readMeasurements,fillMeasurements,undoMeasurements,limit,type Filled} from "./measurement-import"
type Props={item:Pick<SizeKey,"kind"|"group">;raw:SizeInput;change:(value:SizeInput)=>void}
const examples={Tops:"Chest width 52 cm, Length 72 cm",Bottoms:"LP 82, Panjang 96",Layers:"LD 112, Panjang lengan 58","One-pieces":"LD 94, Waist 74, Length 116",Accessories:"Width 14 cm",Shoes:"Insole 26.5 cm, Width 10 cm"}
export function MeasurementPaste({item,raw,change}:Props){
  const [text,write]=useState("")
  const [omit,setOmit]=useState(new Set<Dimension>())
  const [last,remember]=useState<Filled[]>([])
  const {values,unread,conflicts}=readMeasurements(text,item,raw)
  const selected=new Set(values.filter(v=>!v.occupied&&!omit.has(v.key)).map(v=>v.key))
  function apply(){
    const {next,filled}=fillMeasurements(text,item,raw,selected)
    if(!filled.length)return
    change(next);remember(filled);write("");setOmit(new Set())
  }
  return <details className="measure-paste">
    <summary><ClipboardList size={16}/><span>Paste measurements</span><ChevronDown size={16}/></summary>
    <p>Paste one size in English or Indonesian. Separate labels with commas or new lines. Use cm or add “in” for inches.</p>
    <textarea value={text} aria-label="Paste garment measurements" placeholder={examples[item.group]} rows={2} spellCheck={false}
      onChange={e=>{write(e.target.value);setOmit(new Set())}}/>
    {values.some(v=>isGirth(v.key))&&<p>Unspecified chest, waist and hip values use {raw.flatWidths?"flat width":"circumference"}. Check the converted values before applying.</p>}
    {values.map(v=><label className="import-choice" key={v.key}>
      <input type="checkbox" disabled={v.occupied} checked={selected.has(v.key)}
        onChange={()=>{const next=new Set(omit);if(next.has(v.key))next.delete(v.key);else next.add(v.key);setOmit(next)}}/>
      <span><b>{widthName(v.key,raw.flatWidths)} · {v.input} cm</b>
        <small>{v.original}{raw.flatWidths&&isGirth(v.key)?" → "+v.cm+" cm around":""}{v.occupied?" · Keeping your entry":""}</small></span>
    </label>)}
    {text.length>limit?<p role="alert">Use one size at a time, up to {limit} characters.</p>:<>
      {!!conflicts.length&&<p role="alert">Conflicting values skipped. Use one number for {conflicts.map(k=>dimensionsCm[k].toLowerCase()).join(", ")}.</p>}
      {!!unread.length&&<p className="not-read">Skipped · {unread.slice(0,3).join(" · ")}{unread.length>3?" and "+(unread.length-3)+" more":""}</p>}
    </>}
    {text.trim()&&<button type="button" className="btn outline" onClick={apply} disabled={!selected.size}>
      {selected.size?"Fill "+selected.size+(selected.size===1?" field":" fields"):"No empty fields matched"}
    </button>}
    {last.length>0&&<section className="import-done"><span role="status">{last.length} filled</span>
      <button type="button" className="text" onClick={()=>{change(undoMeasurements(raw,last));remember([])}}><Undo2 size={15}/>Undo fill</button>
    </section>}
  </details>
}
