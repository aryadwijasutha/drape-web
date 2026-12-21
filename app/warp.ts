import {clamp} from "./closet"
import type {Raster} from "./silhouette"
import type {Panel} from "./fit"
type Span={l:number;r:number;gapL:number;gapR:number;midL:number;midR:number}
export type Surface={im:Raster;rows:Span[];start:number;end:number;core:[number,number]}
export function surface(im:Raster):Surface{
  const {width:w,height:h,data:p}=im
  const rows:Span[]=[]
  let start=h,end=-1
  for(let y=0;y<h;y++){
    let l=w,r=-1,last=-1,gapL=-1,gapR=-1,midL=0,midR=w-1
    for(let x=0;x<w;x++){
      if(p[(y*w+x)*4+3]<100)continue
      l=Math.min(l,x);r=x
      if(last>=0&&x-last>1){
        if(last<w*.5&&x>=w*.5){gapL=last;gapR=x}
        if(x<w*.49&&x-last>w*.012)midL=x
        if(last>w*.51&&x-last>w*.012&&midR===w-1)midR=last
      }
      last=x
    }
    if(r>=l){start=Math.min(y,start);end=y}
    rows.push({l,r,gapL,gapR,midL:Math.max(l,midL),midR:Math.min(r,midR)})
  }
  if(end<start)throw Error("Empty cutout")
  const basis=rows.slice(Math.floor(h*.58),Math.ceil(h*.86)).filter(a=>a.midR>a.midL)
  const median=(a:number[],fallback:number)=>a.length?a.sort((a,b)=>a-b)[Math.floor(a.length/2)]:fallback
  const left=median(basis.map(a=>a.midL),.18*w),right=median(basis.map(a=>a.midR),.82*w)
  return {im,rows,start,end,core:right-left>.37*w?[left,right]:[.18*w,.82*w]}
}
const lerp=(x:number,y:number,t:number)=>x+t*(y-x)
export function stretch(source:Surface,target:Raster,region:Panel["region"],mirror:boolean,long:boolean){
  const {im,rows,core,start,end}=source
  const dest=surface(target),sw=im.width,dw=target.width
  const sleeve=region==="sleeve",jacket=region==="jacket",torso=region==="torso"
  const pivot=Math.floor(dw/2)
  const chest=dest.rows[Math.floor(lerp(dest.start,dest.end,.54))]
  const printWidth=Math.max(1,chest.r-chest.l)
  for(let y=dest.start;y<=dest.end;y++){
    const row=dest.rows[y]
    if(row.r<row.l)continue
    const v=(y-dest.start)/Math.max(1,dest.end-dest.start)
    let sy=v
    if(sleeve)sy=long?.11+.81*v:.115+.355*v
    if(torso)sy=.014+.976*v
    if(region==="pants")sy=.01+v*.98
    const iy=clamp(Math.round(lerp(start,end,sy)),start,end)
    let sr=rows[iy]
    let yy=iy
    for(let j=1;sr.r<=sr.l&&j<im.height;j++){
      yy=iy+j<=end?iy+j:Math.max(start,iy-j)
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
      if(mirror)r=sr.midL>sr.l+sw*.05?sr.midL-1:Math.min(sr.r,sr.l+sw*.145)
      else l=sr.midR<sr.r-sw*.05?sr.midR+1:Math.max(sr.l,sr.r-sw*.145)
    }else if(jacket){
      l=sr.midL;r=sr.midR
      if(mirror)r=sr.gapL>=0?sr.gapL:sw*.48
      else l=sr.gapR>=0?sr.gapR:sw*.52
      if(r<=l){l=sr.l;r=sr.r}
    }
    for(let x=row.l;x<=row.r;x++){
      const j=(y*dw+x)*4
      if(target.data[j+3]===0)continue
      const u=(x-row.l)/Math.max(1,row.r-row.l)
      let sx=lerp(l,r,u)
      if(torso&&v>.09&&v<.91){
        // Let the side seams absorb the change in width so lettering and
        // printed rectangles stay level even on a tapered torso.
        const edge=clamp((.485-Math.abs(u-.5))*7,0,1)
        const influence=edge*clamp(Math.min(v-.09,.91-v)*8,0,1)
        const centered=lerp(core[0],core[1],.5+(x-(row.l+row.r)/2)/printWidth)
        sx=lerp(sx,clamp(centered,core[0],core[1]),influence)
      }
      if((region==="pants"||region==="dress")&&row.gapL>0&&v>.16){
        const splitL=sr.gapL>0?sr.gapL:Math.floor(sw*.49),splitR=sr.gapR>0?sr.gapR:Math.ceil(sw*.51)
        sx=x<pivot?lerp(sr.l,splitL,(x-row.l)/Math.max(1,row.gapL-row.l)):
          lerp(splitR,sr.r,(x-row.gapR)/Math.max(1,row.r-row.gapR))
      }
      let ix=clamp(Math.round(sx),sr.l,sr.r)
      // Fill transparent gaps between the photographed panels from the nearest
      // valid fabric pixel. The curved destination outline owns transparency.
      if(im.data[(yy*sw+ix)*4+3]<115){
        for(let d=1;d<sw;d++){
          if(ix+d<=sr.r&&im.data[(yy*sw+ix+d)*4+3]>=115){ix+=d;break}
          if(ix-d>=sr.l&&im.data[(yy*sw+ix-d)*4+3]>=115){ix-=d;break}
        }
      }
      const k=(yy*sw+ix)*4
      target.data[j]=im.data[k];target.data[j+1]=im.data[k+1];target.data[j+2]=im.data[k+2]
    }
  }
  return target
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
