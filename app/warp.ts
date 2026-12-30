import {clamp} from "./closet"
import type {Raster} from "./silhouette"
import type {Panel} from "./fit"
type Span={l:number;r:number;gapL:number;gapR:number;midL:number;midR:number;leftEnd:number;rightStart:number}
export type Surface={im:Raster;rows:Span[];start:number;end:number;core:[number,number]}
export function surface(im:Raster):Surface{
  const {width:w,height:h,data:p}=im
  const rows:Span[]=[]
  let start=h,end=-1
  for(let y=0;y<h;y++){
    let l=w,r=-1,last=-1,gapL=-1,gapR=-1,midL=0,midR=w-1,leftEnd=-1,rightStart=w
    for(let x=0;x<w;x++){
      if(p[(y*w+x)*4+3]<100)continue
      l=Math.min(l,x);r=x
      if(last>=0&&x-last>1){
        if(last<w*.5&&x>=w*.5){gapL=last;gapR=x}
        if(x<w*.49&&x-last>w*.012){midL=x;leftEnd=last}
        if(last>w*.51&&x-last>w*.012&&midR===w-1){midR=last;rightStart=x}
      }
      last=x
    }
    if(r>=l){start=Math.min(y,start);end=y}
    rows.push({l,r,gapL,gapR,leftEnd,rightStart,midL:Math.max(l,midL),midR:Math.min(r,midR)})
  }
  if(end<start)throw Error("Empty cutout")
  const basis=rows.slice(start+Math.floor((end-start)*.58),start+Math.ceil((end-start+1)*.86)).filter(a=>a.midR>a.midL)
  const median=(a:number[],fallback:number)=>a.length?a.sort((a,b)=>a-b)[Math.floor(a.length/2)]:fallback
  const left=median(basis.map(a=>a.midL),.18*w),right=median(basis.map(a=>a.midR),.82*w)
  return {im,rows,start,end,core:right-left>.37*w?[left,right]:[.18*w,.82*w]}
}
const lerp=(x:number,y:number,t:number)=>x+t*(y-x)

// Detect the sleeve run on each side independently. A rolled sleeve in
// a long-shirt photo may end far above the bottom edge of the shirt.
function sleeveRun(src:Surface,left:boolean,long:boolean){
  const {start,end,rows,core,im}=src,h=end-start
  const threshold=Math.max(1,im.width*.034)
  let best=0,first=0,last=0,from=-1,until=-1
  for(let y=start;y<=end;y++){
    const r=rows[y]
    const width=left?core[0]-r.l:r.r-core[1]
    if(width<threshold||r.r<=r.l)continue
    if(from<0||y-until>Math.max(2,h*.028))from=y
    until=y
    if(from>start+.38*h)continue
    if(y-from>best){first=from;last=y;best=y-from}
  }
  if(h<10||best<h*.135)return long?[.11,.92]:[.115,.47]
  const a=(first-start)/h,b=(last-start)/h
  return [a+.04*(b-a),b-.025*(b-a)]
}

// The mask owns the silhouette. Interpolate source colors in premultiplied
// alpha so transparent pixels, including white mattes, cannot tint a seam.
function sample(im:Raster,out:Uint8ClampedArray,j:number,x:number,y:number,lo:number,hi:number){
  const {width:w,height:h,data:p}=im
  const x0=Math.floor(x),y0=Math.floor(y)
  const fx=x-x0,fy=y-y0
  const a=(y0*w+x0)*4,b=x0<hi?a+4:a,c=y0+1<h?a+w*4:a,d=c+b-a
  const wa=(1-fy)*(1-fx)*p[a+3],wb=(1-fy)*fx*p[b+3]
  const wc=fy*(1-fx)*p[c+3],wd=fy*fx*p[d+3]
  const sum=wa+wb+wc+wd
  if(sum>=90){
    for(let k=0;k<3;k++)out[j+k]=(wa*p[a+k]+wb*p[b+k]+wc*p[c+k]+wd*p[d+k])/sum
    return
  }
  // The center is transparent on some necklines. Stay on this panel,
  // preferring an opaque neighbor over a color from the opposite sleeve.
  const row=Math.round(y)*w,xm=Math.round(x)
  let best=-1,alpha=0
  for(let off=0;off<=hi-lo&&alpha<115;off++){
    for(let sign=1;sign>=-1;sign-=2){
      const ix=xm+off*sign
      if(ix<lo||ix>hi)continue
      const i=4*(row+ix)
      if(p[i+3]>alpha){best=i;alpha=p[i+3]}
    }
  }
  if(best<0&&(lo>0||hi<w-1)){
    sample(im,out,j,x,Math.round(y),0,w-1)
    return
  }
  if(best>=0)for(let k=0;k<3;k++)out[j+k]=p[best+k]
}

// Anchor the chest print at 35% of the pattern. Ease the remaining length
// in at the yoke and hem. The bounded slope keeps the map monotonic even
// for a long tunic, a crop top or an unusual aspect ratio.
export function printY(v:number,scale:number){
  const pivot=.35,rate=clamp(scale,.56,1.36)
  const middle=(t:number)=>.014+.976*pivot+(t-pivot)*rate
  return v<.145?lerp(.014,middle(.145),v/.145):
    v>.66?lerp(middle(.66),.99,(v-.66)/.34):middle(v)
}

export function stretch(source:Surface,target:Raster,region:Panel["region"],mirror:boolean,long:boolean){
  const {im,rows,core,start,end}=source
  const dest=surface(target),sw=im.width,dw=target.width
  const sleeve=region==="sleeve",jacket=region==="jacket",torso=region==="torso"
  const pivot=Math.floor(dw/2)
  const chest=dest.rows[Math.floor(lerp(dest.start,dest.end,.54))]
  const printWidth=Math.max(1,chest.r-chest.l)
  const [shoulder,cuff]=sleeve?sleeveRun(source,mirror,long):[0,1]
  const aspect=(core[1]-core[0])/printWidth*(dest.end-dest.start)/Math.max(1,end-start)
  for(let y=dest.start;y<=dest.end;y++){
    const row=dest.rows[y]
    if(row.r<row.l)continue
    const v=(y-dest.start)/Math.max(1,dest.end-dest.start)
    let sy=v
    if(sleeve)sy=lerp(shoulder,cuff,v)
    if(torso)sy=printY(v,aspect)
    if(region==="pants")sy=.01+v*.98
    const fy=clamp(lerp(start,end,sy),start,end)
    const iy=Math.round(fy)
    let sr=rows[iy]
    let yy=iy
    for(let j=1;sr.r<sr.l&&j<im.height;j++){
      if(iy+j<=end&&rows[iy+j].r>=rows[iy+j].l)yy=iy+j
      else if(iy-j>=start&&rows[iy-j].r>=rows[iy-j].l)yy=iy-j
      sr=rows[yy]
    }
    if(sr.r<sr.l)continue
    let l=sr.l,r=sr.r
    if(torso){
      // Clamp the chest sampling area to the width of the torso. A flat-lay's
      // sleeves can add a third of its width but don't belong on the chest.
      const f=clamp((v-.38)/.24,0,1)
      l=Math.max(sr.midL,lerp(core[0],sr.midL,f))
      r=Math.min(sr.midR,lerp(core[1],sr.midR,f))
      if(r-l<sw*.24){l=sr.l;r=sr.r}
      if(v>.13&&v<.66&&r-l>sw*.3){
        const stable=clamp((.66-v)*5,0,1)
        l=lerp(l,core[0],stable);r=lerp(r,core[1],stable)
      }
    }else if(sleeve){
      if(mirror)r=sr.leftEnd>=sr.l?sr.leftEnd:Math.min(sr.r,sr.l+sw*.145)
      else l=sr.rightStart<=sr.r?sr.rightStart:Math.max(sr.l,sr.r-sw*.145)
    }else if(jacket){
      l=sr.midL;r=sr.midR
      if(mirror)r=sr.gapL>=0?sr.gapL:sw*.48
      else l=sr.gapR>=0?sr.gapR:sw*.52
      if(r<=l){l=sr.l;r=sr.r}
    }
    // Keep both side seams monotonic as the waist tapers. The central
    // print and its off-center details share one scale in both axes.
    const width=Math.max(1,row.r-row.l),seam=Math.min(.36*printWidth,.37*width)
    const band=clamp(Math.min(v-.09,.91-v)*10,0,1)
    let lo=Math.max(sr.l,Math.ceil(l)),hi=Math.min(sr.r,Math.floor(r))
    if(lo>hi){lo=sr.l;hi=sr.r}
    for(let x=row.l;x<=row.r;x++){
      const j=(y*dw+x)*4
      if(target.data[j+3]===0)continue
      const u=(x-row.l)/Math.max(1,row.r-row.l)
      let sx=lerp(l,r,u)
      if(torso&&v>.09&&v<.91){
        const dx=x-(row.l+row.r)/2
        const pct=Math.abs(dx)<=seam?Math.abs(dx)/printWidth:
          lerp(seam/printWidth,.5,(Math.abs(dx)-seam)/(width*.5-seam))
        const centered=lerp(core[0],core[1],.5+Math.sign(dx)*pct)
        sx=lerp(sx,centered,band)
      }
      if((region==="pants"||region==="dress")&&row.gapL>0&&v>.16){
        const splitL=sr.gapL>0?sr.gapL:Math.floor(sw*.49),splitR=sr.gapR>0?sr.gapR:Math.ceil(sw*.51)
        sx=x<pivot?lerp(sr.l,splitL,(x-row.l)/Math.max(1,row.gapL-row.l)):
          lerp(splitR,sr.r,(x-row.gapR)/Math.max(1,row.r-row.gapR))
      }
      const px=clamp(sx,lo,hi)
      sample(im,target.data,j,px,yy===iy?fy:yy,lo,hi)
    }
  }
  return target
}

// Build a reusable print panel from the centre of a flat-lay. Projecting
// the whole silhouette onto the spine would put both sleeves on the torso.
// The supplied cutout remains unchanged for future adjustments.
export function backTexture(im:Raster,target:Raster,onePiece:boolean,kind:string){
  const {width:w,height:h,data}=im
  let opaque=0,total=0
  for(let i=3;i<data.length;i+=4*7){total++;if(data[i]>=128)opaque++}
  if(!opaque)throw Error("Empty back cutout")
  // Preserve the negative space of isolated artwork.
  if(opaque/total<.36||w<8||h<8)return false
  let body=im
  if(onePiece&&h>w*1.48){
    const proportion=["Maxi dress","Abaya","Evening dress","Jumpsuit"].includes(kind)?.31:kind==="Romper"?.48:.38
    const height=Math.round(h*proportion)
    body={width:w,height,data:data.subarray(0,w*height*4)}
  }
  const src=surface(body)
  target.data.fill(255)
  stretch(src,target,"torso",false,false)
  // Soften the transition to the underlying cloth when zoomed out or panned.
  for(let y=0;y<target.height;y++)for(let x=0;x<target.width;x++){
    const edge=Math.min(y,x,target.width-1-x,target.height-1-y)
    if(edge<13)target.data[(y*target.width+x)*4+3]=Math.round(255*edge/13)
  }
  return true
}

// Estimate unphotographed cloth from the cutout, ignoring transparent edges,
// deep folds and small highlights. Never mirror a front logo onto the back.
export function clothTone({im:{data,width,height},start,end}:Surface){
  const bins=[new Uint32Array(256),new Uint32Array(256),new Uint32Array(256)]
  const step=Math.max(1,Math.floor(Math.max(width,height)/110))
  let count=0
  for(let y=start;y<=end;y+=step)for(let x=0;x<width;x+=step){
    const i=4*(y*width+x)
    if(data[i+3]<210)continue
    for(let c=0;c<3;c++)bins[c][data[i+c]]++
    count++
  }
  if(!count)return
  return "#"+bins.map(hist=>{
    let sum=0
    for(let value=0;value<256;value++){
      sum+=hist[value]
      if(sum*2>=count)return value.toString(16).padStart(2,"0")
    }
  }).join("")
}

export function shoeProfile(surface:Surface){
  const {im:{width:w,data},rows,start,end}=surface
  const height=end-start+1
  const occupied=(x:number,y:number)=>data[(y*w+x)*4+3]>122
  function top(x1:number,x2:number){
    const list=[]
    for(let x=Math.floor(w*x1);x<w*x2;x++){
      for(let y=start;y<=end;y++)if(occupied(x,y)){list.push((y-start)/height);break}
    }
    return list.sort((a,b)=>a-b)[Math.floor(list.length/2)]??1
  }
  const a=top(.09,.28),b=top(.72,.91)
  const direction=a<=b?1:-1
  const split=rows.filter(r=>r.gapR-r.gapL>w*.03).length
  const single=w/height>1.63&&split<height*.31&&(Math.abs(a-b)>.11||w/height>2.1)
  const paint=(lo:number,hi:number)=>{
    const bins=new Map<number,[number,number,number,number]>()
    for(let y=start+Math.floor(lo*height);y<start+hi*height;y++)for(let x=Math.floor(w*.12);x<w*.88;x++){
      if(!occupied(x,y))continue
      const j=(y*w+x)*4,r=data[j],g=data[j+1],b=data[j+2]
      const code=(r>>5)*64+(g>>5)*8+(b>>5)
      const bucket=bins.get(code)||[0,0,0,0]
      bucket[0]+=r;bucket[1]+=g;bucket[2]+=b;bucket[3]++
      bins.set(code,bucket)
    }
    const best=[...bins.values()].sort((a,b)=>b[3]-a[3])[0]
    return best?"#"+best.slice(0,3).map(c=>Math.round(c/best[3]).toString(16).padStart(2,"0")).join(""):undefined
  }
  return {single,direction,upper:paint(.32,.74),sole:paint(.87,.98)}
}
