import type {FlatLay} from "./flat-shape"
import {flatten} from "./lay-raster"
import { colors, palette, type Color } from "./catalog"

import {inspectPhoto,type Quality} from "./photo-review"
export type Photo = {quality?:Quality;blob:Blob; url:string; color:Color}
type RGB = [number,number,number]
const refs=colors.map(color=>({color,rgb:palette[color].slice(1).match(/../g)!.map(n=>parseInt(n,16)) as RGB}))
// Compare chroma separately from brightness so folds and shadows have less influence on the suggested color.
function garmentDistance(pixel:RGB,swatch:RGB){
  const ref=(swatch[0]+swatch[1]+swatch[2])/3
  const light=(pixel[0]+pixel[1]+pixel[2])/3
  const ratio=Math.max(.42,Math.min(1.7,light/ref))
  const r=pixel[0]-swatch[0]*ratio,g=pixel[1]-swatch[1]*ratio,b=pixel[2]-swatch[2]*ratio
  return 3*(ref-light)**2+11*((r-g)**2+(g-b)**2+(r-b)**2)/3
}
function canvas(w:number,h:number){
  const c=document.createElement("canvas")
  c.width=w;c.height=h
  return c.getContext("2d",{willReadFrequently:true})!
}
async function make(ctx:CanvasRenderingContext2D):Promise<Photo>{
  const tiny=canvas(24,24)
  tiny.drawImage(ctx.canvas,0,0,24,24)
  const pix=tiny.getImageData(0,0,24,24).data
  const votes=new Map<Color,number>()
  for(let x=5;x<19;x++)for(let y=3;y<21;y++) {
    const i=(x+y*24)*4
    if(pix[i+3]<120)continue
    const rgb=[pix[i],pix[i+1],pix[i+2]].map(x=>Math.min(255,x*1.1)) as RGB
    const closest=refs.reduce((a,b)=>garmentDistance(rgb,a.rgb)<garmentDistance(rgb,b.rgb)?a:b).color
    votes.set(closest,(votes.get(closest)||0)+1)
  }
  const color=[...votes].sort((a,b)=>b[1]-a[1])[0]?.[0]||"Black"
  const blob=await new Promise<Blob>((resolve,reject)=>ctx.canvas.toBlob(b=>b?resolve(b):reject(),"image/webp",.9))
  if(blob.type!=="image/webp")throw Error("This browser couldn’t create a WebP cutout. Try a different browser.")
  return {color,blob,url:URL.createObjectURL(blob)}
}
import {silhouette,usable,bounds,type Raster} from "./silhouette"
import {vectorize} from "./vector"
export type Processed={sourceName?:string;source:ImageData;alpha:Uint8ClampedArray;original:Photo;cutout?:Photo}
export function toCanvas(source:Raster,alpha:Uint8ClampedArray,crop=true){
  const {width:w,height:h,data}=source
  const box=crop?bounds(alpha,w,h):{x:0,y:0,w,h}
  if(!box)return
  const out=canvas(box.w,box.h),im=out.createImageData(w,h)
  im.data.set(data)
  for(let i=0;i<alpha.length;i++)im.data[i*4+3]=alpha[i]
  out.putImageData(im,-box.x,-box.y)
  return out
}
export async function maskedPhoto(source:ImageData,alpha:Uint8ClampedArray,manual=false){
  if(!usable(alpha,source.width,source.height,manual))return
  const ctx=toCanvas(source,alpha)
  if(ctx)return {...await make(ctx),quality:inspectPhoto(source,alpha)}
}
async function decode(file:Blob){
  if(file.size>30000000)throw Error("Choose a photo under 30 MB.")
  const img=await createImageBitmap(file)
  const ratio=Math.min(1100/Math.max(img.width,img.height),1)
  const w=Math.max(1,Math.round(img.width*ratio)),h=Math.max(1,Math.round(img.height*ratio))
  const ctx=canvas(w,h)
  ctx.drawImage(img,0,0,w,h);img.close()
  return ctx
}
export async function processPhoto(file:Blob,existing=false):Promise<Processed>{
  const ctx=await decode(file)
  const source=ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height)
  const alpha=silhouette(source)
  const original=await make(ctx)
  // A saved transparent cutout is already cropped. Keep its original
  // bytes when revisiting the item instead of compressing the edges again.
  if(existing&&source.data.some((value,i)=>i%4===3&&value<64)&&bounds(alpha,source.width,source.height)){
    const cutout={...original,blob:file,url:URL.createObjectURL(file),quality:inspectPhoto(source,alpha)}
    return {source,alpha,original,cutout}
  }
  return {source,alpha,original,cutout:await maskedPhoto(source,alpha)}
}
export async function storedPhoto(url:string){
  const response=await fetch(url)
  if(!response.ok)throw Error("Image unavailable")
  return response.blob()
}
// Work only on the isolated cutout. Decode the same bytes before and
// after a save so the preview and the saved wardrobe agree.
function flatCanvas(ctx:CanvasRenderingContext2D,kind:string,settings:FlatLay){
  const source=ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height)
  const flat=flatten(source,silhouette(source),kind,settings)
  if(!flat)return
  const out=canvas(flat.width,flat.height),frame=out.createImageData(flat.width,flat.height)
  frame.data.set(flat.data)
  out.putImageData(frame,0,0)
  return out
}
export async function flatPreview(blob:Blob,kind:string,settings:FlatLay){
  const out=flatCanvas(await decode(blob),kind,settings)
  if(!out)return
  const result=await new Promise<Blob|null>(done=>out.canvas.toBlob(done,"image/webp",.96))
  if(result?.type==="image/webp")return URL.createObjectURL(result)
}
export async function cutoutURL(url:string,kind="",settings?:FlatLay){
  const ctx=await decode(await storedPhoto(url))
  if(settings){
    const flat=flatCanvas(ctx,kind,settings)
    if(flat)return flat.canvas.toDataURL("image/webp",.96)
  }
  const source=ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height)
  const alpha=silhouette(source)
  if(!usable(alpha,source.width,source.height))return
  const result=toCanvas(source,alpha)
  if(!result)return
  // Rebuild old opaque uploads in memory without overwriting the user's file.
  return result.canvas.toDataURL("image/webp",.96)
}
export async function traceURL(url:string){
  const img=new Image()
  img.src=url
  await img.decode()
  const factor=Math.min(288/Math.max(img.naturalWidth,img.naturalHeight),2.4)
  const w=Math.max(1,Math.round(img.naturalWidth*factor)),h=Math.max(1,Math.round(img.naturalHeight*factor))
  const tiny=canvas(w,h)
  tiny.imageSmoothingQuality="high"
  tiny.drawImage(img,0,0,w,h)
  return vectorize(tiny.getImageData(0,0,w,h))
}
