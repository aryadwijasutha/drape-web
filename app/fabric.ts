import {surface,stretch,shoeProfile,clothTone,type Surface} from "./warp"
import {vectorize,type Art} from "./vector"
import {clothing,type Panel} from "./fit"
import type {Piece} from "./catalog"
import type {Shape} from "./closet"
import type {Texture} from "./turn"
import {useEffect,useState} from "react"
export type Fabric={png?:string;art?:Art;tone?:string}
const sources=new Map<string,Promise<Surface>>()
const mapped=new Map<string,Promise<Fabric>>()
export function releaseDraft(url:string){
  if(!url.startsWith("blob:"))return
  sources.delete(url)
  for(const key of mapped.keys())if(key.startsWith(url+"|"))mapped.delete(key)
}
function source(url:string){
  const existing=sources.get(url)
  if(existing)return existing
  const job=(async()=>{
    const img=new Image()
    img.src=url;await img.decode()
    const f=Math.min(1.5,560/Math.max(img.naturalWidth,img.naturalHeight))
    const canvas=document.createElement("canvas")
    canvas.width=Math.max(2,Math.round(img.naturalWidth*f));canvas.height=Math.max(2,Math.round(img.naturalHeight*f))
    const ctx=canvas.getContext("2d")!
    ctx.drawImage(img,0,0,canvas.width,canvas.height)
    return surface(ctx.getImageData(0,0,canvas.width,canvas.height))
  })()
  sources.set(url,job)
  if(sources.size>24)sources.delete(sources.keys().next().value!)
  return job
}
export type Rect={x:number;y:number;w:number;h:number}
function panelCanvas(src:Surface,panels:Panel[],rect:Rect,long:boolean,f:number){
  const c=document.createElement("canvas")
  c.width=Math.ceil(rect.w*f);c.height=Math.ceil(rect.h*f)
  const ctx=c.getContext("2d",{willReadFrequently:true})!
  const result=document.createElement("canvas")
  result.width=c.width;result.height=c.height
  const target=result.getContext("2d")!
  for(const part of panels){
    ctx.resetTransform()
    ctx.clearRect(0,0,c.width,c.height)
    ctx.scale(c.width/rect.w,c.height/rect.h);ctx.translate(-rect.x,-rect.y)
    if(part.mirror)ctx.scale(-1,1)
    ctx.fill(new Path2D(part.d))
    const mask=ctx.getImageData(0,0,c.width,c.height)
    stretch(src,mask,part.region,!!part.mirror,long)
    ctx.putImageData(mask,0,0);target.drawImage(c,0,0)
  }
  return result
}
function mapSource(src:Surface,panels:Panel[],rect:Rect,long:boolean,draw:boolean):Fabric{
  const f=draw?Math.min(1.6,350/rect.h):Math.min(2.5,740/rect.h)
  const result=panelCanvas(src,panels,rect,long,f),target=result.getContext("2d")!
  const tone=clothTone(src)
  return draw?{tone,art:vectorize(target.getImageData(0,0,result.width,result.height))}:{tone,png:result.toDataURL("image/png")}
}
// The comparison uses the same decoded cutout as the full avatar. The
// identity check protects fast switches between garments and draft photos.
export function useFabricSource(url?:string){
  const [value,set]=useState<{url:string;src:Surface}>()
  useEffect(()=>{
    if(!url)return
    let stale=false
    source(url).then(src=>{if(!stale)set({url,src})}).catch(()=>{})
    return ()=>{stale=true}
  },[url])
  return value&&value.url===url?value.src:undefined
}

// Two small maps at most, shared across front, side and back. Project
// each pattern independently to keep prints inside the resized panels.
// No avatar image is used, and there is no PNG encoding or extra WebGL.
export function compareFabric(src:Surface){
  const maps=new Map<string,Texture>()
  const fabric=clothTone(src)
  return (p:Piece,s:Shape,all:Piece[])=>{
    const m=clothing(p,s,all)
    const [x,y,w,h]=m.box
    const rect={x:x-w/2-3,y:y-h/2-3,w:w+6,h:h+6}
    const key=JSON.stringify([rect,m.panels,m.cuff>250])
    const existing=maps.get(key)
    if(existing)return existing
    try{
      const panel=panelCanvas(src,m.panels,rect,m.cuff>250,1)
      const c=document.createElement("canvas")
      c.width=300;c.height=660
      const ctx=c.getContext("2d")!
      ctx.drawImage(panel,rect.x+150,rect.y,rect.w,rect.h)
      const image:Texture=ctx.getImageData(0,0,c.width,c.height)
      image.fabric=fabric
      if(maps.size>=2)maps.clear()
      maps.set(key,image)
      return image
    }catch{
      // A low-memory canvas failure should still allow outline comparison.
      return fabric?{width:1,height:1,data:new Uint8ClampedArray(4),fabric}:undefined
    }
  }
}
export function useCloth(key:string,url:string|undefined,panels:Panel[],rect:Rect,long:boolean,draw:boolean){
  // The same curves are recreated while dragging or changing unrelated pieces.
  // Serialize the mapping inputs once so only a changed pattern starts new work.
  const mapping=JSON.stringify({panels,rect,long,draw})
  const id=key+"|"+mapping
  const [state,setState]=useState<{id:string;data:Fabric}>()
  useEffect(()=>{
    if(!url)return
    let disposed=false
    const timer=setTimeout(()=>{
      let result=mapped.get(id)
      if(!result){
        const job=JSON.parse(mapping) as {panels:Panel[];rect:Rect;long:boolean;draw:boolean}
        result=source(url).then(src=>mapSource(src,job.panels,job.rect,job.long,job.draw))
        mapped.set(id,result)
        if(mapped.size>54)mapped.delete(mapped.keys().next().value!)
      }
      result.then(data=>{if(!disposed)setState({id,data})}).catch(()=>mapped.delete(id))
    },12)
    return ()=>{disposed=true;clearTimeout(timer)}
  },[id,url,mapping])
  return state?.id===id?state.data:undefined
}
export function useShoeData(url?:string){
  const [value,update]=useState<{url:string;result:ReturnType<typeof shoeProfile>}>()
  useEffect(()=>{
    let active=true
    if(url)source(url).then(src=>{if(active)update({url,result:shoeProfile(src)})}).catch(()=>{})
    return ()=>{active=false}
  },[url])
  return value&&value.url===url?value.result:undefined
}
