import {bounds,type Raster} from "./silhouette"
import {handwear,socks} from "./extra-types"
import type {Piece} from "./catalog"

export type Quality={pair?:{fingers:number};aspect?:number;key?:string;openGrid?:string;edge:boolean;fragments:boolean;uneven:boolean;faint:boolean}
// Measure the uncropped mask. Cropping before checking the border would
// mark every well-isolated item as clipped.
export function inspectPhoto(src:Raster,alpha:Uint8ClampedArray):Quality{
  const {width:w,height:h,data}=src
  const box=bounds(alpha,w,h)
  if(!box)return {edge:false,fragments:false,uneven:false,faint:true}
  let left=0,right=0,near=0,soft=0,border=0
  // Estimate the center line from the torso, since an absent sleeve
  // can shift the middle of the entire bounding box.
  let midSum=0,midN=0
  for(let y=box.y+Math.floor(box.h*.5);y<box.y+box.h*.82;y++)
    for(let x=box.x;x<box.x+box.w;x++)if(alpha[y*w+x]>105){midSum+=x+.5;midN++}
  const centre=midN?midSum/midN:box.x+box.w/2
  const grid=new Float64Array(64*4)
  // Closed handles and chains can enclose a flat patch of background.
  // Keep a second shape for recognition only. Preserve all photo pixels
  // and the original comparison key, including logos and pale prints.
  const corners=[0,4*(w-1),4*w*(h-1),4*(w*h-1)]
  const plain=corners.every(i=>data[i+3]>245&&Math.max(
    Math.abs(data[i]-data[0]),Math.abs(data[i+1]-data[1]),Math.abs(data[i+2]-data[2]))<=6)
  const open=plain?new Uint32Array(64):null
  let matched=0
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,a=alpha[i]
    if(a>22&&a<222)soft++
    if(a<=105)continue
    if(x===0||x===w-1||y===0||y===h-1)border++
    const u=(x-box.x)/box.w,v=(y-box.y)/box.h
    if(v<.5&&v>.05){
      if(x+.5<centre-.28*box.w)left++
      if(x+.5>centre+.28*box.w)right++
    }
    const j=4*(Math.floor(v*8)*8+Math.floor(u*8))
    grid[j]++;for(let k=1;k<4;k++)grid[j+k]+=data[4*i+k-1]
    if(open){
      if(Math.max(Math.abs(data[4*i]-data[0]),Math.abs(data[4*i+1]-data[1]),Math.abs(data[4*i+2]-data[2]))<=11)matched++
      else open[j/4]++
    }
    if(i%w&&alpha[i-1]<=105||i>=w&&alpha[i-w]<=105)near++
  }
  // Store a small comparison key for this cutout only. No image or
  // filename from a discarded original is needed for later comparisons.
  const hex=(x:number)=>Math.min(15,Math.round(x)).toString(16)
  let key=hex(15*box.w/(box.w+box.h))
  for(let j=0;j<grid.length;j+=4){
    const n=grid[j]
    key+=hex(15*n*64/(box.w*box.h))
    for(let k=1;k<4;k++)key+=hex(n?grid[j+k]/n/17:0)
  }
  // Disconnected pieces can be legitimate (a pair of shoes, for example).
  // Never remove them based on this check alone.
  const seen=new Uint8Array(w*h),q=new Int32Array(w*h)
  let groups=0
  const parts:{x:number;y:number;w:number;h:number;n:number}[]=[]
  for(let i=0;i<alpha.length&&groups<3;i++){
    if(seen[i]||alpha[i]<=105)continue
    let n=0
    const visit=(at:number)=>{if(!seen[at]&&alpha[at]>105){seen[at]=1;q[n++]=at}}
    visit(i)
    for(let k=0;k<n;k++){
      const j=q[k]
      if(j%w)visit(j-1)
      if(j%w<w-1)visit(j+1)
      if(j>=w)visit(j-w)
      if(j+w<w*h)visit(j+w)
    }
    if(n>Math.max(18,box.count*.012)){
      groups++
      if(n<box.count*.19||n>box.count*.81)continue
      let l=w,r=0,t=h,b=0
      for(let k=0;k<n;k++){
        const x=q[k]%w,y=Math.floor(q[k]/w)
        if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y
      }
      parts.push({x:l,y:t,w:r-l+1,h:b-t+1,n})
    }
  }
  // Two similar, upright components are stronger evidence for a pair
  // than a small detached patch of background. Count sustained finger
  // gaps near the top at the original resolution, before the 8x8 grid.
  let pair:Quality["pair"]
  if(groups===2&&parts.length===2){
    const [a,b]=parts.sort((u,v)=>u.x-v.x)
    if(b.x-a.x>box.w*.27&&Math.abs(a.y-b.y)<box.h*.22&&
      Math.min(a.h,b.h)>.66*box.h&&Math.min(a.w,b.w)>.22*box.w&&Math.max(a.n,b.n)<Math.min(a.n,b.n)*2.3){
      const spans:number[]=[]
      const min=Math.max(1,Math.floor(box.w*.019))
      for(let k=2;k<=14;k++){
        const row=w*(box.y+Math.floor(box.h*k/50))
        let run=0,count=0
        for(let x=box.x;x<box.x+box.w;x++){
          run=alpha[row+x]>105?run+1:0
          if(run===min)count++
        }
        spans.push(count)
      }
      pair={fingers:spans.sort((a,b)=>b-a)[2]}
    }
  }
  const openGrid=open&&matched>.062*box.w*box.h&&matched<.90*box.count?
    Array.from(open,n=>hex(15*n*64/(box.w*box.h))).join(""):undefined
  return {key,openGrid,...(pair?{pair}:{}),aspect:box.w/box.h,edge:border>Math.max(3,(w+h)*.012),fragments:groups>1,
    uneven:Math.max(left,right)>box.count*.042&&Math.min(left,right)<Math.max(left,right)*.42,
    faint:box.count<w*h*.045||soft>box.count*.19||near>Math.max(8*(box.w+box.h),box.count*.16)}
}
export function concerns(check:Quality|undefined,kind:string,isolated:boolean){
  if(!isolated)return ["Background still visible. Select the garment or trace its outline."]
  if(!check)return []
  const list:string[]=[]
  if(check.edge)list.push("An edge reaches the frame. Check for cropped fabric.")
  if(check.uneven&&/shirt|jacket|polo|tunic|blouse|sweater|hoodie|coat|blazer|dress|cardigan/i.test(kind))list.push("The upper edges look uneven. Check both sleeves.")
  if(check.fragments&&!(check.pair&&(handwear(kind)||socks(kind)))&&!/shoes|sneakers|heels|sandals|boots|loafers|flats|trainers|wedges/i.test(kind))list.push("Separate shapes detected. Check for stray objects.")
  if(check.faint)list.push("Uncertain outline. Check fine details and gaps.")
  return list
}
export function similarPhoto(a?:string,b?:string){
  if(!a||!b||a.length!==257||b.length!==257)return false
  if(a===b)return true
  const delta=(j:number)=>Math.abs(parseInt(a[j],16)-parseInt(b[j],16))
  if(delta(0)>1)return false
  let shape=0,color=0,n=0
  for(let j=1;j<a.length;j+=4){
    shape+=delta(j)
    if(parseInt(a[j],16)<4||parseInt(b[j],16)<4)continue
    color+=delta(j+1)+delta(j+2)+delta(j+3);n++
  }
  return n>=8&&shape<=40&&color<=n*1.6
}
export function duplicate(key:string|undefined,items:Piece[],exclude?:string){
  return key?items.find(p=>!p.sample&&p.id!==exclude&&similarPhoto(key,p.imageKey)):undefined
}
