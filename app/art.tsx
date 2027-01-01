"use client"
import {useEffect,useState,useId} from "react"
import {Download} from "lucide-react"
import {picture,type Piece} from "./catalog"
import {displayKey,type FlatLay} from "./flat-shape"
import {cutoutURL,traceURL} from "./photo"
import {svgFile,type Art} from "./vector"

type Asset={key:string;src?:string;art?:Art;problem?:boolean}
const cutouts=new Map<string,Promise<Asset>>()
const drawings=new Map<string,Promise<Asset>>()
function cache(pool:Map<string,Promise<Asset>>,key:string,build:()=>Promise<Asset>):Promise<Asset>{
  const found=pool.get(key)
  if(found)return found
  const result=build().catch(()=>{pool.delete(key);return {key,problem:true}})
  pool.set(key,result)
  if(pool.size>64)pool.delete(pool.keys().next().value!)
  return result
}
function getAsset(key:string,sample:boolean,draw:boolean,url:string,kind:string,settings?:FlatLay){
  const photo=cache(cutouts,key,async()=>{
    const src=sample?url:await cutoutURL(url,kind,settings)
    return {key,src,problem:!src}
  })
  if(!draw)return photo
  return cache(drawings,key,async()=>{
    const item=await photo
    if(!item.src)return item
    const art=await traceURL(item.src)
    return {...item,art}
  })
}
export function useArt(p:Piece,draw:boolean){
  const url=picture(p),sample=!!p.sample||!!url?.startsWith("blob:")
  const key=url&&!sample?displayKey(url,p.kind,p.flatLay):url
  const [result,set]=useState<Asset>()
  useEffect(()=>{
    let ignore=false
    if(url&&key&&(!sample||draw))getAsset(key,sample,draw,url,p.kind,p.flatLay).then(data=>{if(!ignore)set(data)})
    return ()=>{ignore=true}
  },[key,draw,sample,url,p.kind,p.flatLay])
  if(sample&&!draw)return {src:key,key,art:undefined,problem:false}
  return result?.key===key?result:undefined
}

export function Ink({art,x,y,w,h,model=true}:{art:Art;x:number;y:number;w:number;h:number;model?:boolean}){
  const id="ink"+useId().replace(/[^a-z0-9]/gi,"")
  const dx=w/art.w,dy=h/art.h
  return <g transform={`translate(${x-w/2} ${y-h/2}) scale(${dx} ${dy})`} fillRule="evenodd">
    <defs>
      <clipPath id={id}><path d={art.outline} clipRule="evenodd"/></clipPath>
      <linearGradient id={id+"fold"}>
        <stop stopColor="#0c101b" stopOpacity=".29"/><stop offset=".19" stopColor="#222338" stopOpacity=".12"/>
        <stop offset=".33" stopColor="#000" stopOpacity="0"/><stop offset=".5" stopColor="#fff" stopOpacity=".055"/>
        <stop offset=".61" stopColor="#fff" stopOpacity=".01"/><stop offset=".79" stopColor="#161523" stopOpacity=".095"/>
        <stop offset="1" stopColor="#16121c" stopOpacity=".28"/>
      </linearGradient>
    </defs>
    <path d={art.outline} fill={art.base}/>
    <g clipPath={`url(#${id})`} strokeLinejoin="round" strokeWidth=".45">
      {art.layers.map((l,i)=><path key={i} d={l.d} fill={l.color} stroke={l.color}/>)}
      {model&&<rect width={art.w} height={art.h} fill={`url(#${id}fold)`}/>}
    </g>
    {model&&<path d={art.outline} fill="none" stroke="#171521" strokeOpacity=".26" strokeWidth=".9" vectorEffect="non-scaling-stroke"/>}
  </g>
}

export function ExportArt({p}:{p:Piece}){
  const item=useArt(p,true)
  function exportSVG(){
    if(!item?.art)return
    const blob=new Blob([svgFile(item.art)],{type:"image/svg+xml;charset=utf-8"})
    const url=URL.createObjectURL(blob)
    const a=document.createElement("a")
    a.href=url;a.download=p.name.replace(/[^a-z0-9_-]+/gi,"-").slice(0,64)+".svg";a.click()
    setTimeout(()=>URL.revokeObjectURL(url),30000)
  }
  if(item?.problem)return <p className="art-warning">The outline needs a touch-up. Open Edit item to refine the cutout.</p>
  return <button type="button" disabled={!item?.art} onClick={exportSVG} className="text download-art"><Download size={16}/>{item?.art?"Download SVG":"Tracing…"}</button>
}

export function VectorPreview({src}:{src:string}){
  const [drawing,setDrawing]=useState<{src:string;art?:Art}>()
  useEffect(()=>{
    let active=true
    traceURL(src).then(art=>{if(active)setDrawing({src,art})}).catch(()=>{if(active)setDrawing({src})})
    return ()=>{active=false}
  },[src])
  if(!drawing||drawing.src!==src)return <>Tracing…</>
  const a=drawing.art
  if(!a)return <>Refine the cutout to trace it.</>
  return <svg className="vector-preview" viewBox={"0 0 "+a.w+" "+a.h} role="img" aria-label="SVG preview">
    <Ink art={a} model={false} x={a.w/2} y={a.h/2} w={a.w} h={a.h}/>
  </svg>
}
