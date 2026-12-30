"use client"
import {MeasurementPaste} from "./measurement-paste"
import {WidthMode,Around} from "./width-mode"
import {accessoryFit} from "./accessory-size"
import {brandHistory} from "./advisor"
import {ChevronDown,Ruler,BookOpen} from "lucide-react"
import {sectionOf,type Piece} from "./catalog"
import type {Measurements} from "./measure"
import {widthName,isGirth,dimensionsCm,measuresFor,type SizeKey,type SizeInput,type Dimension,brandAverage,
  fitBasis,type UsualSizes,differences,chartFor,sizeLabel,parseCm,type Garment,letters} from "./sizing"

function Compared({garment,body}:{garment?:Garment;body?:Measurements}){
  const delta=differences(garment,body)
  if(!delta.length)return null
  return <div className="size-compare">
    <strong>Garment minus avatar</strong>
    <p>{delta.map(({field,delta:n})=>dimensionsCm[field]+" "+(n>0?"+":"")+n+" cm").join(" · ")}</p>
    <small>Positive numbers mean extra room. Stretch and cut also affect fit.</small>
  </div>
}
export function FitMemory({pieces,item,choose}:{pieces:Piece[];item:SizeKey;choose?:(v:string)=>void}){
  const history=brandHistory(pieces,item)
  if(!history.length)return null
  const best=history[0]
  return <div className="size-mean memory">
    <strong>{item.brand} · {item.kind} · Your fit history</strong>
    {history.map(r=><p key={r.size}><b>{r.size}</b> · {[
      r.good?r.good+" just right":"",r.small?r.small+" tight":"",r.large?r.large+" loose":""
    ].filter(Boolean).join(" · ")}</p>)}
    {best.good>best.small+best.large?<p>Best fit so far <b>{best.size}</b> {choose&&best.size!==sizeLabel(item.size)&&<button className="text" type="button" onClick={()=>choose(best.size)}>Use this size</button>}</p>:
      <p>Mark a comfortable piece as “Just right” to get a size suggestion.</p>}
  </div>
}
function Average({pieces,item}:{pieces:Piece[];item:SizeKey}){
  const average=brandAverage(pieces,item)
  if(!average.length)return null
  return <div className="size-mean">
    <strong>Your {item.brand?.trim()} average · {item.kind} · {sizeLabel(item.size)}</strong>
    <p>{average.map(({field,mean,count})=>dimensionsCm[field]+" "+mean+" cm ("+count+" items)").join(" · ")}</p>
    <small>From saved pieces in your {sectionOf(item).toLowerCase()}’s wardrobe.</small>
  </div>
}
function Reference({item,choose,body}:{item:SizeKey;choose?:(s:string)=>void;body?:Measurements}){
  const guide=chartFor(item.brand,sectionOf(item),item.group)
  if(!guide)return null
  const selected=guide.rows.find(row=>row.label===sizeLabel(item.size))
  return <div className="size-reference">
    <details>
      <summary><BookOpen size={17}/><span>Size guide · {guide.name}</span><ChevronDown size={16}/></summary>
      <p>Body measurements in cm. {guide.converted?"Converted from inches and rounded. ":""}{choose?"Select a row to set the label.":""}</p>
      <div className="chart-wrap"><table>
        <thead><tr><th>Size</th>{guide.fields.map(field=><th key={field}>{field==="chestCm"?"Chest":dimensionsCm[field]}</th>)}</tr></thead>
        <tbody>
          {body&&guide.fields.some(field=>body[field])&&<tr className="avatar-compare"><th scope="row">You</th>
            {guide.fields.map(field=><td key={field}>{body[field]??"—"}</td>)}</tr>}
          {guide.rows.map(({label,ranges})=><tr key={label} data-current={selected?.label===label} onClick={choose?()=>choose(label):undefined}>
            <th scope="row">{choose?<button type="button" aria-label={"Select "+label} aria-pressed={selected?.label===label}>{label}</button>:label}</th>
            {ranges.map(({field,text})=><td key={field}>{text}</td>)}
          </tr>)}
        </tbody>
      </table></div>
      <a href={guide.url} target="_blank" rel="noopener noreferrer">Official Indonesia size guide</a>
    </details>
    {selected?<p>Body range for {selected.label} · {selected.ranges.map(r=>dimensionsCm[r.field]+" "+r.text+" cm").join(" · ")}</p>:
    item.size?.trim()?<p>That label isn’t in this chart. Check the product tag.</p>:null}
  </div>
}

type Props={usual?:UsualSizes;item:SizeKey;pieces:Piece[];body?:Measurements;brand:(s:string)=>void;size:(s:string)=>void;raw:SizeInput;change:(v:SizeInput)=>void}
export function SizeEditor({item,pieces,body,usual,brand,size,raw,change}:Props){
  const {group,kind}=item
  const {garment,errors}=parseCm(raw,group,kind)
  const basis=fitBasis({...item,garment},usual,body)
  const fields=measuresFor(group,kind)
  const spec=group==="Accessories"?accessoryFit(kind,garment):undefined
  const accessories=group==="Accessories",shoe=group==="Shoes"
  const presets=shoe?[]:accessories?["One size","S","M","L"]:letters.slice(1,7)
  const brands=[...new Set(["H&M","Nike",...pieces.flatMap(p=>p.brand?[p.brand]:[])])]
  return <div className="size-editor">
    <div className="split">
      <label className="field">Brand<input type="text" list="known-brands" maxLength={50} placeholder="Any brand" value={item.brand} onChange={e=>brand(e.target.value)}/></label>
      <datalist id="known-brands">{brands.map(v=><option key={v} value={v}/>)}</datalist>
      <label className="field">Size on label<input maxLength={24} placeholder={shoe?"EU 42, US 9…":group==="Bottoms"?"M, W32 L30…":"M, XL or custom"} value={item.size} onChange={e=>size(e.target.value)}/></label>
    </div>
    {presets.length>0&&<div role="group" aria-label="Quick sizes" className="size-choices">
      {presets.map(s=><button key={s} type="button" aria-pressed={sizeLabel(item.size)===s} onClick={()=>size(sizeLabel(item.size)===s?"":s)}>{s}</button>)}
    </div>}
    {basis&&<p role="status" className="fit-basis">{basis}</p>}
    {!item.brand?.trim()&&["Tops","Layers","Bottoms"].includes(group)&&<p className="size-hint">For a size guide, choose <button type="button" onClick={()=>brand("H&M")}>H&amp;M</button> or <button type="button" onClick={()=>brand("Nike")}>Nike</button>.</p>}
    <FitMemory pieces={pieces} item={item} choose={size}/>
    <Reference item={item} choose={size} body={body}/>
    <Average item={item} pieces={pieces}/>
    <details className="manual-size">
      <summary><Ruler size={17}/><span>Garment measurements (cm){garment?" · "+Object.keys(garment).length:""}</span><ChevronDown size={16}/></summary>
      {shoe||accessories?<p>{shoe?"Measure the insole from heel to toe, then across its widest point. Add your foot measurements in Body & sizes for a personal comparison.":spec?"Measure the item itself. "+spec.label+" changes the 3D preview. Other values stay on file.":"Measure the item itself."}</p>:
        <><WidthMode raw={raw} change={change}/>{fields.includes("inseamCm")&&<p>Inseam takes priority over total length.</p>}</>}
      {kind&&<MeasurementPaste key={kind} item={item} raw={raw} change={change}/>}
      <div className="manual-grid">
        {fields.map(field=><label className="field" key={field}>{spec?.key===field?spec.label:widthName(field,raw.flatWidths)}
          <span><input type="text" inputMode="decimal" autoComplete="off" maxLength={7} aria-label={(spec?.key===field?spec.label:widthName(field,raw.flatWidths))+" (cm)"}
            aria-invalid={errors.includes(field)} placeholder="—" value={raw[field]??""} onChange={e=>change({...raw,[field]:e.target.value})}/>cm</span>
          <Around raw={raw} field={field}/>
        </label>)}
      </div>
      <Compared garment={garment} body={body}/>
      {item.brand?.trim()&&item.size?.trim()&&!brandAverage(pieces,item).length&&<p className="mean-hint">Measure the same dimension on two pieces of this type, brand and size to see your average.</p>}
      {(garment||errors.length>0||raw.flatWidths)&&<button className="text reset-size" type="button" onClick={()=>change({})}>Clear measurements</button>}
    </details>
    {errors.length>0&&<p className="error" role="alert">Check {errors.map(k=>widthName(k,raw.flatWidths).toLowerCase()).join(", ")}. {raw.flatWidths&&errors.some(isGirth)?"Enter flat widths up to 200 cm and lengths up to 400 cm.":"Enter a positive value up to 400 cm."}</p>}
  </div>
}
export function SizeDetails({piece,pieces,body}:{piece:Piece;pieces:Piece[];body?:Measurements}){
  if(!piece.brand&&!piece.size&&!piece.garment)return null
  return <section className="size-details">
    <h3><Ruler size={17}/>{[piece.brand,piece.size&&"Size "+piece.size].filter(Boolean).join(" · ")||"Garment measurements"}</h3>
    {piece.garment&&<dl>{(Object.keys(piece.garment) as Dimension[]).map(field=>
      <div key={field}><dt>{dimensionsCm[field]}</dt><dd>{piece.garment?.[field]} cm</dd></div>)}</dl>}
    {(piece.group==="Shoes"||piece.group==="Accessories")&&<p className="fit-basis">{fitBasis(piece,undefined,body)}</p>}
    <FitMemory pieces={pieces} item={piece}/>
    <Reference item={piece} body={body}/>
    <Average item={piece} pieces={pieces}/>
  </section>
}
