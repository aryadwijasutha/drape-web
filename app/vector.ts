import type {Raster} from "./silhouette"
type C=[number,number,number]
type Point=[number,number]
export type Art={w:number;h:number;outline:string;base:string;layers:{color:string;d:string}[]}
const delta=(a:C,b:C)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2
const hex=(a:C)=>"#"+a.map(v=>Math.round(v).toString(16).padStart(2,"0")).join("")
function nearest(a:C,palette:C[]){
  let n=0,d=Infinity
  for(let i=0;i<palette.length;i++){const e=delta(a,palette[i]);if(e<d){n=i;d=e}}
  return n
}
// Reduce a closed contour without straightening the corners of small graphics.
function simplify(points:Point[],tolerance:number){
  const keep=new Uint8Array(points.length)
  keep[0]=1
  const stack=[0,points.length-1]
  while(stack.length){
    const b=stack.pop()!,a=stack.pop()!
    const [x,y]=points[a],dx=points[b][0]-x,dy=points[b][1]-y
    let best=tolerance*tolerance,idx=-1
    for(let i=a+1;i<b;i++){
      const u=points[i][0]-x,v=points[i][1]-y
      const t=Math.max(0,Math.min(1,(u*dx+v*dy)/(dx*dx+dy*dy||1)))
      const d=(u-t*dx)**2+(v-t*dy)**2
      if(d>best){idx=i;best=d}
    }
    if(idx>=0){keep[idx]=1;stack.push(a,idx,idx,b)}
  }
  return points.filter((_,i)=>keep[i])
}

// Walk directed boundaries between the selected label and its neighbors.
// The winding of interior contours preserves holes in lace, straps and prints.
function trace(ids:Uint8Array,w:number,h:number,label:number,detail:boolean){
  const stride=w+1,mask=new Uint8Array(stride*(h+1))
  const match=(i:number)=>label?ids[i]===label:!!ids[i]
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x
    if(!match(i))continue
    const p=y*stride+x
    if(!y||!match(i-w))mask[p]|=1
    if(x===w-1||!match(i+1))mask[p+1]|=2
    if(y===h-1||!match(i+w))mask[p+stride+1]|=4
    if(!x||!match(i-1))mask[p+stride]|=8
  }
  const step=[1,stride,-1,-stride]
  let d=""
  for(let start=0;start<mask.length;start++)while(mask[start]){
    let p=start,dir=0,area=0
    const pts:Point[]=[]
    do{
      const x=p%stride,y=Math.floor(p/stride),bits=mask[p]
      if(!bits)break
      dir=[(dir+1)%4,dir,(dir+3)%4,(dir+2)%4].find(i=>bits&(1<<i))!
      mask[p]&=~(1<<dir)
      pts.push([x,y])
      p+=step[dir]
      area+=x*Math.floor(p/stride)-y*(p%stride)
    }while(p!==start)
    if(Math.abs(area)<(label&&detail?2:label?9:5))continue
    pts.push(pts[0])
    const list=simplify(pts,label&&detail?.59:.89)
    if(list.length<3)continue
    if(!label){
      // A short quadratic at each silhouette corner smooths pixel steps.
      const near=(a:Point,b:Point)=>{
        const t=Math.min(.5,2.1/(Math.hypot(b[0]-a[0],b[1]-a[1])||1))
        return [Math.round((a[0]+(b[0]-a[0])*t)*10)/10,Math.round((a[1]+(b[1]-a[1])*t)*10)/10].join(" ")
      }
      list.forEach((a,i)=>{
        const b=list[(i+1)%list.length],prev=list[(i+list.length-1)%list.length]
        d+=(i?"L":"M")+near(a,prev)+"Q"+a.join(" ")+" "+near(a,b)
      })
      d+="Z"
    }else d+="M"+list.map(p=>p.join(" ")).join("L")+"Z"
  }
  return d
}

export function vectorize({width:w,height:h,data:p}:Raster):Art{
  const hist=new Map<number,{c:C;n:number}>()
  for(let i=0;i<p.length;i+=4){
    if(p[i+3]<127)continue
    const k=(p[i]>>3)*1024+(p[i+1]>>3)*32+(p[i+2]>>3)
    const entry=hist.get(k)
    if(entry){
      entry.n++
      for(let j=0;j<3;j++)entry.c[j]+=(p[i+j]-entry.c[j])/entry.n
    }else hist.set(k,{c:[p[i],p[i+1],p[i+2]],n:1})
  }
  const entries=[...hist.values()].sort((a,b)=>b.n-a.n)
  if(!entries.length)throw Error("No visible garment")
  const palette:C[]=[entries[0].c]
  // Keep small but distinctive colors such as white ink on a black tee.
  for(let i=1;i<11;i++){
    let best=0,seed:C|undefined
    for(const {c,n} of entries){
      const d=delta(c,palette[nearest(c,palette)])
      const weight=d*Math.sqrt(n)
      if(d>100&&weight>best){seed=c;best=weight}
    }
    if(!seed)break
    palette.push(seed)
  }
  for(let i=0;i<5;i++){
    const sums=palette.map(()=>[0,0,0,0])
    for(const {c,n} of entries){
      const a=sums[nearest(c,palette)]
      for(let j=0;j<3;j++)a[j]+=c[j]*n
      a[3]+=n
    }
    sums.forEach(([r,g,b,n],j)=>{if(n)palette[j]=[r/n,g/n,b/n]})
  }
  const raw=new Uint8Array(w*h),counts=palette.map(()=>0)
  for(let i=0;i<raw.length;i++){
    const j=i*4
    if(p[j+3]<127)continue
    const k=nearest([p[j],p[j+1],p[j+2]],palette)
    raw[i]=k+1;counts[k]++
  }
  const base=counts.indexOf(Math.max(...counts)),ids=raw.slice()
  for(let i=w+1;i<raw.length-w-1;i++){
    if(!raw[i]||! (i%w)||i%w===w-1)continue
    const k=raw[i]
    if(delta(palette[k-1],palette[base])>4000)continue
    // Suppress speckle while retaining contrasting ink and narrow lettering.
    const a=raw[i-1],b=raw[i+1],c=raw[i-w],d=raw[i+w]
    if(a&&a===b&&(a===c||a===d))ids[i]=a
    else if(c&&c===d&&(c===a||c===b))ids[i]=c
  }
  const outline=trace(ids,w,h,0,false)
  if(!outline)throw Error("No outline")
  const layers=palette.flatMap((c,i)=>{
    if(i===base)return []
    const d=trace(ids,w,h,i+1,delta(c,palette[base])>3000)
    return d?[{color:hex(c),d}]:[]
  })
  return {w,h,outline,base:hex(palette[base]),layers}
}
export function svgFile(art:Art){
  const {w,h,outline,base,layers}=art
  // All attributes here originate from numeric coordinates and sampled RGB.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w*4}" height="${h*4}" fill-rule="evenodd"><defs><clipPath id="cut"><path d="${outline}" clip-rule="evenodd"/></clipPath></defs><path fill="${base}" d="${outline}"/><g clip-path="url(#cut)" stroke-width=".45" stroke-linejoin="round">${layers.map(({color,d})=>`<path fill="${color}" stroke="${color}" d="${d}"/>`).join("")}</g></svg>`
}
