import type {Raster} from "./silhouette"
import type {describeCutout} from "./lay-raster"

type Outline=NonNullable<ReturnType<typeof describeCutout>>
type RGB=[number,number,number]
const clamp=(v:number,l=0,h=1)=>Math.max(l,Math.min(h,v))
const ease=(v:number)=>clamp(v)**2*(3-2*clamp(v))

// Estimate unprinted cloth from a bounded number of interior samples.
// This is only a color reference. There is no image or text synthesis.
export function shirtFabric(source:Raster,alpha:Uint8ClampedArray,shape:Outline){
  const {box}=shape,{width,data}=source
  const step=Math.max(1,Math.ceil(Math.max(box.w,box.h)/180))
  const hist=new Uint32Array(512)
  let count=0,peak=0
  const samples:number[]=[]
  for(let y=step;y<box.h-step;y+=step)for(let x=step;x<box.w-step;x+=step){
    const p=(y+box.y)*width+x+box.x
    if(alpha[p]<224||alpha[p+step]<192||alpha[p-step]<192||alpha[p+step*width]<192||alpha[p-step*width]<192)continue
    const i=4*p,r=data[i],g=data[i+1],b=data[i+2]
    const key=(r>>5)*64+(g>>5)*8+(b>>5)
    hist[key]++
    if(hist[key]>hist[peak])peak=key
    count++;samples.push(i)
  }
  if(count<40)return
  const ref:RGB=[(peak>>6)*32+16,(peak>>3&7)*32+16,(peak&7)*32+16]
  let n=0
  const color:RGB=[0,0,0]
  for(const i of samples){
    if((data[i]-ref[0])**2+(data[i+1]-ref[1])**2+(data[i+2]-ref[2])**2>54**2)continue
    for(let j=0;j<3;j++)color[j]+=data[i+j]
    n++
  }
  if(n<count*.31)return
  const r=color[0]/n,g=color[1]/n,b=color[2]/n,light=(r+2*g+b)*.25
  // A soft interior mask keeps an irregular cut edge, sleeve gap or
  // collar from becoming a sharp stair-step when a panel is straightened.
  const pad=Math.max(2,Math.ceil(box.w*.041))
  const w=box.w+1,area=new Uint32Array(w*(box.h+1))
  for(let y=0;y<box.h;y++){
    let row=0
    for(let x=0;x<box.w;x++){
      row+=Number(alpha[(y+box.y)*width+box.x+x]>198)
      area[(y+1)*w+x+1]=row+area[y*w+x+1]
    }
  }
  function padding(x:number,y:number){
    const l=clamp(Math.round(x)-pad,0,box.w),t=clamp(Math.round(y)-pad,0,box.h)
    const r=clamp(Math.round(x)+pad+1,0,box.w),b=clamp(Math.round(y)+pad+1,0,box.h)
    const valid=area[b*w+r]+area[t*w+l]-area[b*w+l]-area[t*w+r]
    return ease((1-valid/(2*pad+1)**2)*2.15)
  }
  function ink(red:number,green:number,blue:number){
    const value=(red+2*green+blue)*.25
    const scale=clamp((value+18)/(light+18),.55,1.42)
    const hue=Math.max(Math.abs(red-green-(r-g)*scale),Math.abs(blue-green-(b-g)*scale))
    const contrast=Math.abs(value-light)/Math.max(128,light)
    return Math.max(ease((hue-17)/26),ease((contrast-.43)/.27))
  }
  // A broad, roughly centered graphic may sit to one side of the collar
  // because the body turned. Never relocate a small badge or a pocket.
  function printOffset(cx:number,cy:number,axis:number,half:number){
    const hist=new Uint32Array(128)
    let marked=0,total=0
    for(const i of samples){
      const x=i/4%width-box.x,y=Math.floor(i/4/width)-box.y
      const u=(x-cx+axis*(y-cy))/(half*(1+axis**2))
      if(Math.abs(u)>1.13||y<box.h*.11||y>box.h*.79)continue
      total++
      if(ink(data[i],data[i+1],data[i+2])<.85)continue
      hist[Math.round((u/2.26+.5)*127)]++
      marked++
    }
    if(marked<total*.09||marked>total*.55||marked<40)return 0
    function edge(left:boolean){
      let sum=0
      for(let j=0;j<128;j++){
        const k=left?j:127-j
        sum+=hist[k]
        if(sum>marked*.012)return (k/127-.5)*2.26
      }
      return 0
    }
    const l=edge(true),r=edge(false),offset=(l+r)/2
    return r-l>1.15&&Math.abs(offset)<.24?offset*half:0
  }
  // Compress the illumination of plain folds without bleaching the ink.
  // At missing side seams fade to selected fabric instead of replicating
  // a line of edge pixels across the missing panel.
  const offset=Math.max(1,Math.round(box.w*.007))
  function finish(pixels:Uint8ClampedArray,i:number,tone:number,amount:number,missing:number,x:number,y:number){
    let mark=ink(pixels[i],pixels[i+1],pixels[i+2])
    // A dark letter can have the same hue as a fold. Keep the high
    // local contrast of fine strokes even when the source is very small.
    if(mark<1&&missing<.8&&x>offset&&y>offset&&x<box.w-1-offset&&y<box.h-1-offset){
      const p=(box.y+Math.round(y))*width+box.x+Math.round(x)
      const dy=offset*width
      if(alpha[p-offset]>198&&alpha[p+offset]>198&&alpha[p-dy]>198&&alpha[p+dy]>198){
        const local=(data[4*(p-offset)+1]+data[4*(p+offset)+1]+data[4*(p-dy)+1]+data[4*(p+dy)+1])*.25
        const detail=1-.84*ease((amount-.72)/.14)
        mark=Math.max(mark,detail*ease((local*tone-pixels[i+1]-9)/42)*.7,detail*ease((light-pixels[i+1]-41)/55)*.84)
      }
    }
    const k=Math.max(missing,amount*(1-mark))
    pixels[i]+=k*(r*tone-pixels[i])
    pixels[i+1]+=k*(g*tone-pixels[i+1])
    pixels[i+2]+=k*(b*tone-pixels[i+2])
  }
  return {printOffset,finish,padding}
}
