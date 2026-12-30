import {clamp,type Portrait} from "./closet"
import {triangles} from "./topology"
import {rim,unpack} from "./portrait"
import type {Texture} from "./turn"

// Close the inside of the lips for a smile. Bridge the silhouette round to
// the cranium so there is a continuous surface behind the cheeks in profile.
const mouth=[78,191,80,81,82,13,312,311,310,415,308,324,318,402,317,14,87,178,88,95]
export const faces=triangles.slice()
for(let i=1;i<mouth.length-1;i++)faces.push(mouth[0],mouth[i],mouth[i+1])
for(let i=0;i<rim.length;i++){
  const k=(i+1)%rim.length
  faces.push(rim[i],rim[k],468+i,468+i,rim[k],468+k)
}
export type Head={portrait:Portrait;skin:number[];origin:number[];beard:boolean;hair:number[]}
type Vertex={x:number;y:number;z:number;u:number;v:number;amount:number;light:number}
const edge=new Set(rim)
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const unit=(x:number)=>clamp(x,0,1)
export function vertexPositions(head:Head){
  const {portrait:p}=head
  const points=unpack(p.vertices)
  const shaped=points.map(([x,y,z],i)=>{
    const jaw=unit((y-73)/20)
    const taper=1+(p.width+jaw*p.jaw)*.01
    const eye=Math.exp(-(((Math.abs(x)-11)**2)/34+((y-65)**2)/11))
    const nx=x*taper+(x-Math.sign(x)*11)*.09*eye
    const ny=y+(y-65)*.14*eye
    const nz=z+Math.max(0,z-23)*p.depth*.01
    return {x:nx,y:ny,z:nz,u:(x+32)*4,v:(y-26)*4,amount:edge.has(i)?.53:1}
  })
  for(const index of rim){
    const p=shaped[index],pinch=unit((p.y-80)/25)
    shaped.push({...p,x:p.x*(.98-.07*pinch),y:65+(p.y-65)*.88,z:-3+pinch*13,amount:0})
  }
  return shaped
}
// Use the same depth buffer and projection as the body, hair and glasses.
// Barycentric UV interpolation keeps eyes and lips attached as the head turns.
export function renderFace(head:Head,texture:Texture,frame:Texture,depth:Float32Array,f:number,fy:number,offset:number,sin:number,cos:number){
  const {width,height,data}=frame
  const points:Vertex[]=vertexPositions(head).map(p=>{
    const nx=p.x/27,ny=(p.y-66)/40
    const light=clamp(1-.09*(nx*cos+sin*.55)-.08*ny-.10*nx*nx+.05*(1-ny*ny),.74,1.10)
    return {...p,x:width/2+f*(p.x*cos+p.z*sin),y:p.y*fy+offset,z:p.z*cos-p.x*sin,light}
  })
  const surface=texture.data,blur=head.portrait.softness/100
  const tint=head.skin.map((v,c)=>v-head.origin[c])
  for(let i=0;i<faces.length;i+=3){
    const a=points[faces[i]],b=points[faces[i+1]],c=points[faces[i+2]]
    const u=b.x-a.x,v=b.y-a.y,s=c.x-a.x,t=c.y-a.y
    const area=u*t-s*v
    if(Math.abs(area)<.00001)continue
    const top=Math.max(0,Math.ceil(Math.min(a.y,b.y,c.y))),bottom=Math.min(height-1,Math.floor(Math.max(a.y,b.y,c.y)))
    const left=Math.max(0,Math.ceil(Math.min(a.x,b.x,c.x))),right=Math.min(width-1,Math.floor(Math.max(a.x,b.x,c.x)))
    for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
      const w1=((x-a.x)*t-(y-a.y)*s)/area,w2=((y-a.y)*u-(x-a.x)*v)/area,w0=1-w1-w2
      if(Math.min(w0,w1,w2)<-.0001)continue
      const z=w0*a.z+w1*b.z+w2*c.z,index=y*width+x
      if(z<=depth[index])continue
      const tx=clamp(a.u*w0+b.u*w1+c.u*w2,3,252),ty=clamp(a.v*w0+b.v*w1+c.v*w2,3,332)
      const col=Math.floor(tx),row=Math.floor(ty),pos=4*(row*256+col)
      const amount=w0*a.amount+w1*b.amount+w2*c.amount
      const light=w0*a.light+w1*b.light+w2*c.light
      const X=Math.abs(tx/4-32),Y=ty/4+26
      const feature=Y>57&&Y<69||Y>82&&Y<93&&X<13
      const beard=head.beard?unit((Y-97+Math.max(0,X-6)*1.02)/4)*.79:0
      const fade=amount*(1-(feature?.015:.14)*blur)
      for(let k=0;k<3;k++){
        const q=pos+k
        const sharp=mix(mix(surface[q],surface[q+4],tx-col),mix(surface[q+1024],surface[q+1028],tx-col),ty-row)
        const smoothed=(surface[q-2048]+surface[q+2048]+surface[q-8]+surface[q+8])*.25
        const color=mix(sharp,smoothed,blur*(feature?.2:.76))
        const adjusted=color+tint[k]*unit(color/130)
        const polished=mix(adjusted,Math.round(adjusted/12)*12,blur*.5)
        const shaded=mix(head.skin[k],polished,fade)
        data[4*index+k]=mix(shaded,head.hair[k],beard)*light
      }
      data[4*index+3]=255;depth[index]=z
    }
  }
}

// A portrait is always decoded into a known 256 × 336 material. Keep only
// weak references so abandoning the editor also releases the face data.
const tiles=new WeakMap<Portrait,Promise<ImageData>>()
export function faceMaterial(p:Portrait){
  const cached=tiles.get(p)
  if(cached)return cached
  const task=(async()=>{
    const image=new Image()
    image.src=p.map
    await image.decode()
    if(image.width!==256||image.height!==336)throw Error("Invalid avatar material")
    const c=document.createElement("canvas")
    c.width=256;c.height=336
    const ctx=c.getContext("2d")!
    ctx.drawImage(image,0,0)
    return ctx.getImageData(0,0,256,336)
  })()
  tiles.set(p,task)
  return task
}
