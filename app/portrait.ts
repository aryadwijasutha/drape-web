import {clamp,type PhotoBuild,type Portrait,type Profile} from "./closet"
import {estimate,type Measurements} from "./measure"
import type {Section} from "./catalog"

export type Point3=[number,number,number]
export type Joint={part:string;position:[number,number];score:number}
type Landmarks={faces:Point3[][];body:Joint[]}
export const rim=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
const limit=(x:number,a:number,b:number)=>Math.round(clamp(x,a,b))

// The photo gives width ratios, never a physical circumference or a weight.
// A tape measurement always overrides the corresponding estimate.
export function calibrate(p:Profile,m:Measurements|undefined,section:Section):Profile{
  const b=p.photoBuild
  const a=m?estimate(m,section):{measurements:undefined,height:0,shoulders:0,hips:0,waist:0}
  if(!b)return {...p,...a}
  const blend=(key:keyof PhotoBuild)=>Math.round(m?a[key]*.62+b[key]*.38:b[key])
  return {...p,...a,shoulders:m?.shouldersCm?a.shoulders:blend("shoulders"),
    waist:m?.waistCm?a.waist:blend("waist"),hips:m?.hipsCm?a.hips:blend("hips")}
}
export function proportions(body:Joint[],section:Section,pixels?:ImageData){
  const find=(part:string)=>body.find(j=>j.part===part&&j.score>=.25)?.position
  function pair(name:string){
    const a=find("left"+name),b=find("right"+name)
    if(!a||!b)return
    return {x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,span:Math.abs(a[0]-b[0]),slope:Math.abs(a[1]-b[1])}
  }
  const s=pair("Shoulder"),h=pair("Hip"),a=pair("Ankle"),nose=find("nose")
  if(!s||!h||!a||!nose)return
  const length=a.y-s.y
  if(length<100||s.span<length*.135||s.span>length*.51||h.span<length*.06||h.span>length*.39||
     s.slope>s.span*.28||Math.abs(h.x-s.x)>s.span*.4||nose[1]>s.y||h.y<s.y+length*.22||h.y>s.y+length*.62)return
  const f=section==="Women",unit=450/length
  const shoulders=limit(s.span*.50*unit-(f?56:66),-10,16)
  const hips=limit(h.span*.58*unit+15-(f?57:52),-10,16)
  let waist=limit(.45*shoulders+.55*hips,-10,22)
  // Test several scanlines for two consistent outer shirt seams. Ignore low
  // contrast images, arms near the waist, or a heavily asymmetric outline.
  if(pixels){
    const widths:number[]=[]
    for(let k=-3;k<=3;k++){
      const y=Math.round(s.y+(h.y-s.y)*(.68+k*.026)),x=Math.round((s.x+h.x)/2)
      const diff=(a:number,b:number)=>{
        const i=(y*pixels.width+a)*4,j=(y*pixels.width+b)*4
        return Math.hypot(...[0,1,2].map(c=>pixels.data[i+c]-pixels.data[j+c]))
      }
      const edge=(dir:number)=>{
        let peak=49,at=0
        for(let i=Math.round(.26*s.span);i<=.52*s.span;i++){
          const d=diff(x+(i+1)*dir,x+(i-1)*dir)
          if(d>peak){peak=d;at=i}
        }
        return at
      }
      const l=edge(-1),r=edge(1)
      if(l&&r&&Math.abs(l-r)<s.span*.10)widths.push((l+r)/2)
    }
    widths.sort((a,b)=>a-b)
    if(widths.length>=4&&widths.at(-1)!-widths[0]<s.span*.09){
      waist=limit(.35*waist+.65*(widths[widths.length>>1]*unit-(f?44:53)),-10,22)
    }
  }
  return {build:{shoulders,hips,waist},nose,headSize:Math.max(s.span*1.35,(s.y-nose[1])*2.65)}
}

// Align the eyes first. Scale horizontal distances by the observed
// aspect ratio. Depth is relative to the temples and tip of the nose.
export function align(mesh:Point3[]){
  if(mesh.length!==468||mesh.some(p=>p.length!==3||!p.every(Number.isFinite)))throw Error("Try a clearer, front-facing photo.")
  const a=mesh[33],b=mesh[263],cx=(a[0]+b[0])/2,cy=(a[1]+b[1])/2
  const angle=Math.atan2(b[1]-a[1],b[0]-a[0])
  const sin=Math.sin(angle),cos=Math.cos(angle)
  const local=mesh.map(([x,y,z])=>[(x-cx)*cos+(y-cy)*sin,(y-cy)*cos-(x-cx)*sin,z])
  const w=local[454][0]-local[234][0],h=local[152][1],top=-local[10][1]
  const far=(mesh[234][2]+mesh[454][2])/2,tip=mesh[4][2]
  if(w<58||h<30||top<14||Math.abs(angle)>.52||Math.abs(local[1][0])>w*.13||Math.abs(local[454][2]-local[234][2])>45||far-tip<22)throw Error("Look straight ahead in even light, with both eyes visible. Try a closer selfie.")
  const sx=clamp(w/(top+h)*62,47,54)/w
  const sy=39/h,up=22/top
  const points=local.map(([x,y,z]):Point3=>[x*sx,65+y*(y<0?up:sy),6+34*(far-z)/(far-tip)])
  const xyz=new Uint8Array(468*3)
  for(const [i,[x,y,z]] of points.entries()){
    xyz[3*i]=limit((x+32)*4,0,255)
    xyz[3*i+1]=limit((y-26)*3,0,255)
    xyz[3*i+2]=limit((z+5)*5,0,255)
  }
  return {points,vertices:btoa(String.fromCharCode(...xyz)),cx,cy,angle,sx,sy,up}
}
export function unpack(vertices:string){
  const raw=atob(vertices)
  return Array.from({length:468},(_,i):Point3=>[raw.charCodeAt(3*i)/4-32,raw.charCodeAt(3*i+1)/3+26,raw.charCodeAt(3*i+2)/5-5])
}

function canvas(w:number,h:number){
  const c=document.createElement("canvas")
  c.width=w;c.height=h
  return c.getContext("2d",{willReadFrequently:true})!
}
function square(source:HTMLCanvasElement,x:number,y:number,side:number,size:number){
  const ctx=canvas(size,size)
  ctx.fillStyle="#efefef";ctx.fillRect(0,0,size,size)
  ctx.drawImage(source,x-side/2,y-side/2,side,side,0,0,size,size)
  return ctx
}
function scan(task:"body"|"face",input:ImageData,signal:AbortSignal){
  return new Promise<Landmarks>((resolve,reject)=>{
    if(signal.aborted){reject(Error("Cancelled"));return}
    const worker=new Worker("/portrait/scan.js",{type:"module"})
    const clean=()=>{clearTimeout(timer);signal.removeEventListener("abort",cancel);worker.terminate()}
    const cancel=()=>{clean();reject(Error("Cancelled"))}
    const fail=()=>{clean();reject(Error("Couldn’t load the on-device photo tools. Check your connection and retry."))}
    const timer=setTimeout(fail,45000)
    signal.addEventListener("abort",cancel)
    worker.onerror=fail
    worker.onmessage=e=>{
      if(e.data.error){fail();return}
      clean();resolve(e.data)
    }
    const {width,height,data}=input
    worker.postMessage({task,width,height,rgba:data},[data.buffer])
  })
}
async function sourceOf(file:File|string){
  if(typeof file!=="string"&&(file.size>30_000_000||!["image/jpeg","image/png","image/webp","image/avif",""].includes(file.type)))throw Error("Choose a JPG, PNG, WebP or AVIF under 30 MB.")
  const src=new Image()
  src.src=typeof file==="string"?file:URL.createObjectURL(file)
  try{
    await src.decode()
    const s=Math.min(1,1800/Math.max(src.width,src.height))
    const ctx=canvas(Math.max(1,Math.round(src.width*s)),Math.max(1,Math.round(src.height*s)))
    ctx.drawImage(src,0,0,ctx.canvas.width,ctx.canvas.height)
    return ctx.canvas
  }catch{throw Error("Couldn’t open the photo. Try a JPG or PNG.")}
  finally{if(typeof file!=="string")URL.revokeObjectURL(src.src)}
}
function closest(rgb:number[],palette:string[]){
  const distances=palette.map(hex=>Math.hypot(...hex.slice(1).match(/../g)!.map((v,i)=>parseInt(v,16)-rgb[i])))
  return distances.indexOf(Math.min(...distances))
}
function material(ctx:CanvasRenderingContext2D,mesh:Point3[],skins:string[],hairs:string[]){
  const {points,vertices,cx,cy,angle,sx,sy,up}=align(mesh)
  function sample(x:number,y:number,r=5){
    const {data}=ctx.getImageData(Math.round(x-r),Math.round(y-r),2*r,2*r)
    const colors=[0,1,2].map(c=>{let v=0;for(let i=c;i<data.length;i+=4)v+=data[i];return v/(4*r*r)})
    return colors
  }
  const cheeks=[50,280,101,330,117,346].map(k=>sample(mesh[k][0],mesh[k][1]))
  const tone=[0,1,2].map(j=>cheeks.reduce((sum,c)=>sum+c[j],0)/cheeks.length)
  const skin=closest(tone,skins)
  const hairSamples=[-.23,0,.23].flatMap(x=>[10,16,20].map(d=>sample(cx+x*50/sx,mesh[10][1]-d/sx,6)))
  const hair=closest(hairSamples.sort((a,b)=>a[0]-b[0])[2],hairs)
  // Material is clipped to the facial contour, with a new neutral border.
  // No photo outside this region or JPEG metadata survives the conversion.
  const tile=canvas(256,336)
  tile.fillStyle=skins[skin];tile.fillRect(0,0,256,336)
  tile.scale(4,4);tile.translate(32,-26)
  tile.beginPath()
  for(const index of rim)tile.lineTo(points[index][0],points[index][1])
  tile.closePath()
  tile.lineWidth=1.5;tile.strokeStyle=skins[skin];tile.stroke()
  tile.clip()
  for(const upper of [true,false]){
    tile.save()
    tile.beginPath();tile.rect(-32,upper?26:65,64,upper?39.1:45);tile.clip()
    tile.translate(0,65);tile.scale(sx,upper?up:sy);tile.rotate(-angle);tile.translate(-cx,-cy)
    tile.drawImage(ctx.canvas,0,0)
    tile.restore()
  }
  const map=tile.canvas.toDataURL("image/jpeg",.9)
  const tint="#"+tone.map(c=>limit(c*1.025,18,255).toString(16).padStart(2,"0")).join("")
  const portrait:Portrait={map,vertices,tone:tint,width:0,jaw:0,depth:0,softness:40,skin}
  return {portrait,skin,hair}
}
export type InputPhoto=File|string
export async function fromPhoto(body:InputPhoto|undefined,selfie:InputPhoto|undefined,profile:Profile,section:Section,skins:string[],hairs:string[],status:(s:string)=>void,signal:AbortSignal){
  let next=profile,face:CanvasRenderingContext2D|undefined,warning=""
  if(body){
    status("Finding shoulders, hips and ankles…")
    const src=await sourceOf(body),size=Math.max(src.width,src.height)
    const ref=square(src,src.width/2,src.height/2,size,384)
    const pose=await scan("body",ref.getImageData(0,0,384,384),signal)
    const result=proportions(pose.body,section,ref.getImageData(0,0,384,384))
    if(result){
      next=calibrate({...profile,photoBuild:result.build},profile.measurements,section)
      const [x,y]=result.nose
      face=square(src,src.width/2+(x-192)*size/384,src.height/2+(y-192)*size/384,result.headSize*size/384,640)
    }else{
      warning="I couldn’t estimate the body. Use a straight, head-to-toe photo with both ankles visible. Your previous proportions are unchanged."
      face=square(src,src.width/2,src.height/2,size,640)
    }
  }
  if(selfie){
    const src=await sourceOf(selfie)
    face=square(src,src.width/2,src.height/2,Math.max(src.width,src.height),640)
  }
  if(!face)throw Error("Choose a photo to begin.")
  status("Shaping the face in 3D…")
  const {faces}=await scan("face",face.getImageData(0,0,640,640),signal)
  if(faces.length>1)throw Error("Use a photo of just one person.")
  try{
    if(!faces.length)throw Error("No clear face found. Try a closer, front-facing selfie.")
    next={...next,...material(face,faces[0],skins,hairs)}
  }catch(e){
    if(next===profile||selfie)throw e
    warning="Body proportions updated. Add a clear selfie to personalize the face."
  }
  return {profile:next,warning}
}
