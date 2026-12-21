// Pixels are always processed locally. Only pixels connected to the edge
// can be classified as backdrop, so embedded graphics remain intact.
export type Raster={width:number;height:number;data:Uint8ClampedArray}
type Color=[number,number,number]
const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(n,hi))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const distance=(r:number,g:number,b:number)=>Math.sqrt((r*r+g*g+b*b)/3)

function edges(image:Raster){
  const {width:w,height:h,data:p}=image
  function sample(x:number,y:number):Color{
    const radius=Math.max(1,Math.round(Math.min(w,h)*.006))
    let r=0,g=0,b=0,n=0
    for(let i=Math.max(x-radius,0);i<=Math.min(x+radius,w-1);i++)for(let j=Math.max(y-radius,0);j<=Math.min(y+radius,h-1);j++){
      const k=(j*w+i)*4
      r+=p[k];g+=p[k+1];b+=p[k+2];n++
    }
    return [r/n,g/n,b/n]
  }
  const row=(x:number)=>Array.from({length:h},(_,y)=>sample(x,y))
  const col=(y:number)=>Array.from({length:w},(_,x)=>sample(x,y))
  return {l:row(0),r:row(w-1),t:col(0),b:col(h-1)}
}

export function silhouette(image:Raster,strength=50,force=false){
  const {width:w,height:h,data:p}=image,N=w*h
  const alpha=new Uint8ClampedArray(N)
  let clear=0
  for(let i=0;i<N;i++){alpha[i]=p[4*i+3];if(alpha[i]<32)clear++}
  if((clear>N*.015&&!force)||Math.min(w,h)<6||strength===0)return alpha
  const {l,r,t,b}=edges(image)
  const score=new Float32Array(N)
  const hist=new Int32Array(256)
  for(let y=0;y<h;y++){
    const v=y/(h-1),left=l[y],right=r[y]
    for(let x=0;x<w;x++){
      const u=x/(w-1),i=y*w+x,j=i*4,top=t[x],bottom=b[x]
      // Combine left-to-right and top-to-bottom models. Border shadows and
      // photographic gradients are allowed to vary across the whole scene.
      const xr=mix(left[0],right[0],u),xg=mix(left[1],right[1],u),xb=mix(left[2],right[2],u)
      const yr=mix(top[0],bottom[0],v),yg=mix(top[1],bottom[1],v),yb=mix(top[2],bottom[2],v)
      const dx=distance(p[j]-xr,p[j+1]-xg,p[j+2]-xb)
      const dy=distance(p[j]-yr,p[j+1]-yg,p[j+2]-yb)
      const d=Math.min(dx,dy)*.82+Math.max(dx,dy)*.18
      score[i]=p[j+3]<24?0:d
      hist[Math.floor(score[i])]++
    }
  }
  let total=0,q=0
  for(;q<255;q++){total+=hist[q];if(total>.83*N)break}
  const level=clamp(q*.34,8,64)*(strength<50?strength/50:1+(strength-50)/32)
  const feather=clamp(level*.32,3,21)
  const seen=new Uint8Array(N),queue=new Int32Array(N)
  let tail=0
  function push(i:number){
    if(seen[i])return
    seen[i]=1
    if(score[i]>level+feather)return
    const a=clamp((score[i]-level)/feather,0,1)
    alpha[i]=Math.round(alpha[i]*a*a*(3-2*a))
    queue[tail++]=i
  }
  function neighbors(i:number,visit:(j:number)=>void){
    if(i%w)visit(i-1)
    if(i%w<w-1)visit(i+1)
    if(i>=w)visit(i-w)
    if(i<N-w)visit(i+w)
  }
  for(let x=0;x<w;x++){push(x);push((h-1)*w+x)}
  for(let y=0;y<h;y++){push(y*w);push(y*w+w-1)}
  for(let i=0;i<tail;i++)neighbors(queue[i],push)
  // Keep separate shoes, thin straps, and other substantial disconnected parts.
  // Remove isolated patches of stray background and compression noise.
  seen.fill(0)
  function fill(i:number){
    if(seen[i]||alpha[i]===0)return
    seen[i]=1;queue[tail++]=i
  }
  let largest=0
  for(let i=0;i<N;i++){
    if(seen[i]||!alpha[i])continue
    tail=0;fill(i)
    for(let k=0;k<tail;k++)neighbors(queue[k],fill)
    largest=Math.max(largest,tail)
    if(tail<Math.max(4,N*.0007))for(let k=0;k<tail;k++)alpha[queue[k]]=0
  }
  if(!force&&largest<.035*N&&strength>14)return silhouette(image,strength/2,false)
  return alpha
}
export function bounds(alpha:Uint8ClampedArray,w:number,h:number){
  let x0=w,x1=-1,y0=h,y1=-1,count=0
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(alpha[y*w+x]>105){
    x0=Math.min(x0,x);x1=Math.max(x1,x)
    y0=Math.min(y0,y);y1=Math.max(y1,y);count++
  }
  if(x1-x0<4||y1-y0<4||count<32)return null
  return {x:x0,y:y0,w:x1-x0+1,h:y1-y0+1,count}
}
export function usable(alpha:Uint8ClampedArray,w:number,h:number,manual=false){
  const crop=bounds(alpha,w,h)
  if(!crop||crop.count<(manual?80:w*h*.008)||crop.count>=w*h*.975)return false
  const {x,y,w:cw,h:ch}=crop
  if(cw>.94*w&&ch>.94*h&&crop.count>cw*ch*.90)return false
  let border=0
  for(let i=0;i<w;i++)border+=+(alpha[i]>120)+ +(alpha[(h-1)*w+i]>120)
  for(let i=0;i<h;i++)border+=+(alpha[i*w]>120)+ +(alpha[i*w+w-1]>120)
  return border<(w+h)*.91
}

