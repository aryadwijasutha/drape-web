import type {Raster} from "./silhouette"

// Distinguish a camera rotated around the whole garment from a twisted
// waist. The former has a single long, straight, bottom edge. An isolated
// diagonal fold or cuff must not rotate the shirt.
export function straightHem(mask:Uint8ClampedArray,stride:number,box:{x:number;y:number;w:number;h:number}){
  const {x,y,w,h}=box
  const points:{x:number;y:number}[]=[]
  const step=Math.max(1,Math.round(w/112))
  for(let i=0;i<w;i+=step){
    for(let j=h-1;j>=h*.51;j--)if(mask[(y+j)*stride+x+i]>170){points.push({x:i,y:j});break}
  }
  const tol=Math.max(1.25,h*.006)
  let best=0,angle=0
  // A bounded deterministic line search, then a least-squares refit of
  // the supporting points to avoid integer rounding at the two ends.
  for(let i=0;i<points.length;i+=2)for(let j=i+1;j<points.length;j+=2){
    const a=points[i],b=points[j]
    if(b.x-a.x<w*.30)continue
    const m=(b.y-a.y)/(b.x-a.x)
    if(Math.abs(m)>.76)continue
    let n=0,xx=0,xy=0,xs=0,ys=0
    for(const p of points){
      if(Math.abs(p.y-a.y-(p.x-a.x)*m)>tol)continue
      n++;xs+=p.x;ys+=p.y;xx+=p.x*p.x;xy+=p.x*p.y
    }
    if(n<=best||n*step<.37*w||ys/n<h*.715)continue
    angle=Math.atan((n*xy-xs*ys)/(n*xx-xs*xs))
    best=n
  }
  return Math.abs(angle)>.038?angle:0
}

// Build a level working mask to locate the two sleeves, preserving the
// original source for the final bilinear sample. No second photo encoding.
export function levelMask(source:Raster,mask:Uint8ClampedArray,box:{x:number;y:number;w:number;h:number},angle:number){
  const c=Math.cos(angle),s=Math.sin(angle)
  const width=Math.ceil(Math.abs(box.w*c)+Math.abs(box.h*s))
  const height=Math.ceil(Math.abs(box.h*c)+Math.abs(box.w*s))
  const ox=box.x+(box.w-1)/2-c*(width-1)/2+s*(height-1)/2
  const oy=box.y+(box.h-1)/2-s*(width-1)/2-c*(height-1)/2
  const alpha=new Uint8ClampedArray(width*height)
  const colors=new Uint8ClampedArray(width*height*4)
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const sx=Math.round(ox+x*c-y*s),sy=Math.round(oy+x*s+y*c)
    if(sx<box.x||sx>=box.x+box.w||sy<box.y||sy>=box.y+box.h)continue
    const from=sy*source.width+sx,to=y*width+x
    if(mask[from]<106)continue
    alpha[to]=mask[from]
    for(let j=0;j<3;j++)colors[to*4+j]=source.data[from*4+j]
    colors[to*4+3]=mask[from]
  }
  return {alpha,raster:{width,height,data:colors},c,s,ox:ox-box.x,oy:oy-box.y}
}
