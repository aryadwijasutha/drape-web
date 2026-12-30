import type {Raster} from "./silhouette"

export type Point={x:number;y:number}
export type Mark={keep:boolean;points:Point[];radius:number}
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))

// A small multi-source geodesic segmentation. Travel along fabric is cheap,
// crossing a strong colour edge is expensive. Labels describe this image only.
export function isolate(src:Raster,marks:Mark[]){
  const {width:W,height:H,data:p}=src
  const scale=Math.min(1,440/Math.max(W,H))
  const w=Math.max(1,Math.round(W*scale)),h=Math.max(1,Math.round(H*scale)),n=w*h
  const rgb=new Uint8ClampedArray(n*4),label=new Int8Array(n)
  const step=(i:number,j:number)=>{
    const a=4*i,b=4*j
    const r=rgb[a]-rgb[b],g=rgb[a+1]-rgb[b+1],bl=rgb[a+2]-rgb[b+2]
    const alpha=rgb[a+3]-rgb[b+3]
    // Keep transparent borders distinct even around very dark fabrics.
    // Penalize large gradients more than the small variations in a weave.
    const d=Math.sqrt((r*r+g*g+bl*bl)/3)
    return 1+alpha*alpha*2+Math.min(65000,Math.max(0,d-3)**2.35*.12)
  }
  let transparent=0
  // Average each tile so a compression speckle can't create a hard border.
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x
    let r=0,g=0,b=0,a=0,k=0
    for(let yy=Math.floor(y*H/h);yy<Math.floor((y+1)*H/h);yy++)for(let xx=Math.floor(x*W/w);xx<Math.floor((x+1)*W/w);xx++){
      const j=4*(yy*W+xx)
      r+=p[j];g+=p[j+1];b+=p[j+2];a+=p[j+3];k++
    }
    rgb.set([r/k,g/k,b/k,a/k],i*4)
    if(a/k<32){transparent++;label[i]=-1}
  }
  if(transparent<n*.015){
    for(let x=0;x<w;x++)label[x]=label[(h-1)*w+x]=-1
    for(let y=0;y<h;y++)label[y*w]=label[y*w+w-1]=-1
  }
  for(const mark of marks){
    const radius=Math.max(1,mark.radius*scale)
    let prev=mark.points[0]
    for(const point of mark.points){
      const count=Math.max(1,Math.ceil(Math.hypot(prev.x-point.x,prev.y-point.y)*scale/radius))
      for(let k=1;k<=count;k++){
        const cx=(prev.x+(point.x-prev.x)*k/count)*w/W-.5,cy=(prev.y+(point.y-prev.y)*k/count)*h/H-.5
        for(let y=Math.max(0,Math.ceil(cy-radius));y<=Math.min(h-1,cy+radius);y++)
          for(let x=Math.max(0,Math.ceil(cx-radius));x<=Math.min(w-1,cx+radius);x++)
            if((cx-x)**2+(cy-y)**2<=radius*radius)label[y*w+x]=mark.keep?1:-1
      }
      prev=point
    }
  }
  // Give broad, visually distinct regions a weak background seed. This
  // helps separate arms and trousers that share an edge with the shirt.
  // Keep marks override it, including on contrasting colours and prints.
  const swatches:number[][]=[]
  const seen=new Set<number>()
  for(let i=0;i<n&&swatches.length<48;i++)if(label[i]>0){
    const r=rgb[4*i],g=rgb[4*i+1],b=rgb[4*i+2]
    const key=(r>>4)*256+(g>>4)*16+(b>>4)
    if(!seen.has(key)){seen.add(key);swatches.push([r,g,b])}
  }
  function different(i:number){
    const r=rgb[4*i],g=rgb[4*i+1],b=rgb[4*i+2]
    for(const sample of swatches){
      const dr=r-sample[0],dg=g-sample[1],db=b-sample[2]
      if(dr*dr+dg*dg+db*db<3*70*70)return false
    }
    return true
  }
  // Learn a small palette for the boundary and explicit remove marks.
  // A near-exact background match is expensive to traverse with a keep
  // label and vice versa. This protects pale fabrics under uneven light.
  const background:number[][]=[],other=new Set<number>()
  for(let i=0;i<n&&background.length<64;i++)if(label[i]<0&&rgb[4*i+3]>96){
    const r=rgb[4*i],g=rgb[4*i+1],b=rgb[4*i+2],k=(r>>3)*1024+(g>>3)*32+(b>>3)
    if(!other.has(k)){other.add(k);background.push([r,g,b])}
  }
  const nearest=(i:number,list:number[][])=>{
    let best=100000
    const r=rgb[4*i],g=rgb[4*i+1],b=rgb[4*i+2]
    for(const c of list){
      const d=(c[0]-r)**2+(c[1]-g)**2+(c[2]-b)**2
      if(d<best)best=d
      if(best<6)break
    }
    return best
  }
  const guided=marks.some(m=>!m.keep&&m.points.length>0)
  const bias=new Float32Array(n)
  const cost=new Float32Array(n),dx=new Float32Array(n),dy=new Float32Array(n)
  for(let i=0;i<n;i++){
    if(!label[i]){
      cost[i]=Infinity
      let repeat=false
      if(swatches.length&&background.length){
        const a=nearest(i,swatches),b=nearest(i,background)
        bias[i]=(b-a)/(a+b+20)
        // Soft seeds help the same cloth survive on the far side of a
        // patterned panel. Only use them with explicit Remove guidance.
        if(guided&&a<45&&b>750&&i%w%4===0&&Math.floor(i/w)%4===0){
          cost[i]=145;label[i]=1
        }
        // Repeated stretches of a marked surface can occur on opposite
        // sides of the garment. Require strong local agreement, including
        // diagonal neighbors. A single matching pixel in a fold is weak
        // evidence, especially on pale fabric.
        if(guided&&a>220&&b<12&&i>w&&i<n-w-1&&i%w>0&&i%w<w-1){
          repeat=true
          for(let row=-1;row<=1&&repeat;row++)for(let col=-1;col<=1;col++){
            const j=4*(i+row*w+col)
            if(Math.abs(rgb[j]-rgb[4*i])+Math.abs(rgb[j+1]-rgb[4*i+1])+Math.abs(rgb[j+2]-rgb[4*i+2])>5){
              repeat=false;break
            }
          }
        }
      }
      if(repeat){
        cost[i]=58
        label[i]=-1
      }else if((!guided||bias[i]<-.15)&&transparent<n*.015&&i%w>3&&i%w<w-4&&i>w*4&&i<n-w*4&&
        i%w%4===0&&Math.floor(i/w)%4===0&&different(i)&&
        [i-3,i+3,i-w*3,i+w*3].every(j=>step(i,j)<1800)){
        cost[i]=120;label[i]=-1
      }
    }
    if(i%w)dx[i]=step(i,i-1)
    if(i>=w)dy[i]=step(i,i-w)
  }
  const relax=(i:number,j:number,d:number)=>{
    if(cost[j]>=cost[i])return
    const price=cost[j]+d+Math.max(0,-label[j]*bias[i])*30
    if(price<cost[i]){cost[i]=price;label[i]=label[j]}
  }
  for(let pass=0;pass<4;pass++){
    for(let i=0;i<n;i++){
      if(i%w)relax(i,i-1,dx[i])
      if(i>=w)relax(i,i-w,dy[i])
    }
    for(let i=n-1;i>=0;i--){
      if(i%w<w-1)relax(i,i+1,dx[i+1])
      if(i+w<n)relax(i,i+w,dy[i+w])
    }
  }
  // Preserve enclosed prints unless a Remove stroke goes through them.
  // Conversely, a similar colour alone must not select a second object.
  // Reuse the traversal buffers to avoid another image-sized allocation.
  const reached=new Uint8Array(n),queue=new Int32Array(n)
  function connect(sign:1|-1){
    let count=0
    reached.fill(0)
    const visit=(i:number)=>{
      if(reached[i]||label[i]!==sign)return
      reached[i]=1;queue[count++]=i
    }
    for(let i=0;i<n;i++)if(!cost[i])visit(i)
    for(let i=0;i<count;i++){
      const j=queue[i]
      if(j%w)visit(j-1)
      if(j%w<w-1)visit(j+1)
      if(j>=w)visit(j-w)
      if(j+w<n)visit(j+w)
    }
    for(let i=0;i<n;i++)if(label[i]===sign&&!reached[i])label[i]=-sign
  }
  connect(-1)
  if(guided)connect(1)
  // Use the original resolution at the boundary. Similar colours on the
  // correct side outweigh more distant or unrelated colour samples.
  const result=new Uint8ClampedArray(W*H)
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const i=y*W+x,u=(x+.5)*w/W-.5,v=(y+.5)*h/H-.5
    const cx=Math.round(u),cy=Math.round(v),j=cy*w+cx
    if(cx>0&&cy>0&&cx<w-1&&cy<h-1&&[j-1,j+1,j-w,j+w].every(t=>label[t]===label[j])){
      if(label[j]>0)result[i]=p[i*4+3]
      continue
    }
    let sum=0,keep=0
    for(let b=Math.max(0,cy-1);b<=Math.min(h-1,cy+1);b++)for(let a=Math.max(0,cx-1);a<=Math.min(w-1,cx+1);a++){
      const t=b*w+a
      const d=(rgb[4*t]-p[i*4])**2+(rgb[4*t+1]-p[i*4+1])**2+(rgb[4*t+2]-p[i*4+2])**2
      const f=1/((.24+(u-a)**2+(v-b)**2)*(180+d))
      sum+=f
      if(label[t]>0)keep+=f
    }
    result[i]=p[i*4+3]*clamp((keep/sum-.19)/.62,0,1)
  }
  return result
}

// Even-odd scan conversion lets the user trace an item even if it's the
// exact same colour as the person or background.
export function outline(src:Raster,points:Point[]){
  const {width:w,height:h,data}=src
  const mask=new Uint8ClampedArray(w*h)
  for(let y=0;y<h;y++){
    const cuts:number[]=[]
    let a=points.at(-1)!
    for(const b of points){
      if((a.y>y+.5)!==(b.y>y+.5))cuts.push(a.x+(y+.5-a.y)*(b.x-a.x)/(b.y-a.y))
      a=b
    }
    cuts.sort((a,b)=>a-b)
    for(let k=0;k<cuts.length-1;k+=2)for(let x=Math.max(0,Math.round(cuts[k]));x<Math.min(w,Math.round(cuts[k+1]));x++){
      const i=y*w+x
      mask[i]=data[i*4+3]
    }
  }
  return mask
}
