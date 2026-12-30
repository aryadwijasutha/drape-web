import {iris,lowerFace} from "./face-options"
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js"
import {Mesh} from "three"
import type {Body} from "./rig"

export type Form=Map<string,{positions:Float32Array;indices:number[];folds?:Float32Array}>
export async function readForm(data:ArrayBuffer){
  const {scene}=await new GLTFLoader().parseAsync(data,"")
  const form:Form=new Map()
  scene.updateMatrixWorld(true)
  scene.traverse(child=>{
    if(!(child instanceof Mesh))return
    const geometry=child.geometry
    const pos=geometry.getAttribute("position").clone().applyMatrix4(child.matrixWorld)
    if(!geometry.index)throw new Error("Missing indices")
    const delta=geometry.morphAttributes.position?.[0],uv=geometry.attributes.uv
    let folds:Float32Array|undefined
    if(delta&&uv){
      folds=new Float32Array(41*40*2)
      for(let i=0;i<uv.count;i++){
        const u=Math.round(40*uv.getX(i)),v=Math.round(40*uv.getY(i))
        const j=2*(u+40*v),theta=u*Math.PI/20
        folds[j]=Math.sin(theta)*delta.getX(i)+Math.cos(theta)*delta.getZ(i)
        folds[j+1]=-delta.getY(i)
      }
    }
    form.set(child.name,{positions:new Float32Array(pos.array),indices:Array.from(geometry.index.array),folds})
    geometry.dispose()
    child.material.dispose()
  })
  for(const key of ["Face","Iris","Palm","Upper","Sole"])if(!form.has(key))throw new Error("Incomplete fitting model")
  for(const key of ["Jersey","Twill","Poplin","Sleeve","Skirt"])if(!form.get(key)?.folds)throw new Error("Missing fabric shape")
  return form
}
let current:Promise<Form>|undefined
export function loadForm(){
  return current??=fetch("/model/form-02.glb",{signal:AbortSignal.timeout(7000)})
    .then(res=>{if(!res.ok)throw new Error("Model unavailable");return res.arrayBuffer()})
    .then(readForm).catch(e=>{current=undefined;throw e})
}
const mix=(rgb:number[],to:number[],t:number)=>rgb.map((v,k)=>v+(to[k]-v)*t)
const shade=(rgb:number[],t:number)=>rgb.map(v=>Math.min(255,v*t))
type Point=(x:number,y:number,z:number,tone:number[],bone:number,uv:number,blink?:number)=>void
export function addForm(form:Form,body:Body,footwear:boolean,count:()=>number,point:Point,tri:(a:number,b:number,c:number)=>void){
  const {skin,hair,woman,trainer}=body.form
  const leather=trainer?.tone??[255,255,255]
  const running=trainer?.kind==="Running shoes",canvas=trainer?.kind==="Canvas shoes",gym=trainer?.kind==="Trainers"
  const unit=(n:number)=>Math.max(0,Math.min(1,n))
  const eyes=iris(body.form.eyes).slice(1).match(/../g)!.map(c=>parseInt(c,16))
  const colors:Record<string,number[]>={
    Face:skin,Skin:skin,Ear:shade(mix(skin,[179,69,65],.18),.82),
    Lip:mix(skin,[161,53,61],woman?.58:.35),Mouth:[91,42,39],Nostril:shade(skin,.49),
    Brow:mix(shade(hair,.76),[41,28,26],.22),Ink:mix(hair,[30,20,20],.81),Iris:eyes,Pupil:[30,24,23],Spark:[255,253,244],Sclera:[248,241,225],
    Palm:skin,Nail:mix(skin,[250,183,166],.25),
    Upper:leather,Sole:canvas?[237,229,216]:gym?mix(leather,[215,214,207],.48):[224,221,210],Lace:mix(leather,[255,249,245],.6),Eyelet:shade(leather,.61),
    Edge:shade(leather,.76),Stitch:mix(leather,[36,34,42],.21)
  }
  for(const [key,{positions:v,indices:idx}] of form){
    const palm=key==="Palm"||key==="Nail"
    if(palm&&body.form.coveredHands)continue
    const shoe=["Upper","Sole","Lace","Eyelet","Edge","Stitch"].includes(key)
    if(shoe!==footwear||shoe&&!trainer||!shoe&&!palm&&body.head)continue
    const lid=["Iris","Sclera","Spark","Pupil","Ink"].includes(key)
    const base=colors[key]
    if(!base)continue
    for(const side of (palm||shoe?[-1,1]:[1])){
      const offset=count()
      for(let i=0;i<v.length;i+=3){
        let x=v[i],y=630-v[i+1],z=v[i+2],color=base
        if(palm){
          x=side*(body.wrist+x*(woman?.9:1))
          point(x,y,z,color,side<0?4:8,0)
        }else if(shoe){
          // Deform the last, lace rows, stitch line and eyelets together.
          // The sole stays grounded at heel and forefoot.
          const heel=unit((23-z)/36),toe=unit((z-35)/30)
          const offGround=unit((631-y)/8)
          const isSole=key==="Sole",edge=key==="Edge"
          if(running){
            const lift=6.5*heel+1.8-1.1*toe
            y-=offGround*lift+1.3*toe*toe
            x*=1+.082*heel-.055*toe
            if(z<0)z*=1.09
            if(isSole&&y>625)color=shade(leather,.65)
            if(edge)color=mix(leather,[238,238,226],.4)
            if(key==="Upper")color=shade(leather,1+.09*Math.sin(z*.82)*Math.sin(x*1.2))
          }else if(gym){
            const height=unit((617-y)/29)
            x*=1.065+.06*heel
            y-=offGround*(3.1+height*4.2*heel)
            z*=.946
            if((isSole&&y>626)||edge)color=shade(leather,.58)
            if(key==="Upper"&&z<1)color=shade(leather,.8)
          }else if(canvas){
            x*=.925
            y+=offGround*(4.8-.7*toe)
            if(y>617)y+=unit((631-y)/12)*1.1
            z*=.902
            if(key==="Upper"&&z>41)color=[239,232,218]
            if(edge)color=[72,68,72]
            if(key==="Lace")color=[238,232,217]
          }
          // Apply the grade after the last has been shaped. Keep the printed
          // toe panel attached to its original vertices when the length changes.
          const printedZ=z
          if(trainer){
            const t=unit((y-586)/26),a=t*t*(3-2*t)
            z+=Math.max(0,z)*a*(trainer.long-1)
            x*=1+a*(trainer.wide-1)
          }
          const axis=31+z*.058
          x=side*(axis+x*(woman?.94:1))
          const print=key==="Upper"&&!(canvas&&printedZ>41) ? .7*unit((printedZ-12)/31) : 0
          point(x,y,z,color,side<0?6:10,print)
        }else{
          const jaw=Math.min(1,Math.max(0,(y-71)/23))
          // Independent cheek, jaw and chin shaping leaves eye spacing intact.
          if(woman){
            x*=1-.12*jaw;y-=1.65*jaw;z+=.65*jaw
            if(key==="Brow")y=57+.75*(y-58.5)
            if(key==="Face")z-=1.2*Math.exp(-((x/4)**2+((y-74)/5)**2))
          }
          const originalX=x,originalY=y
          if(y>69&&body.form.faceShape){
            const shape=lowerFace(body.form.faceShape,y)
            x*=shape.wide;y+=shape.dy
          }
          if(lid||key==="Ear"&&Math.abs(x)<21){
            // The iris, sclera, lid rim and highlights move together.
            y=65+(y-65)*(woman?.932:.865)
            if(key==="Iris"){
              const distance=Math.hypot(Math.abs(x)-11.15,y-65)
              const border=unit((distance-2.12)*1.6)
              color=shade(eyes,(1-.41*border)*(.97+.28*unit((y-64)*.55)))
            }
            if(key==="Sclera")color=shade(base,.83+.17*unit((y-62.7)*.36))
          }
          if(key==="Face"){
            const shadow=Math.max(0,(Math.abs(x)-16)/14)
            const flush=Math.exp(-(((Math.abs(x)-15)/8)**2+((y-74)/5)**2))
            color=mix(skin,[204,95,79],flush*(woman?.18:.1))
            const eye=Math.exp(-(((Math.abs(x)-11)/9)**2+((y-62)/3.5)**2))
            const lip=Math.exp(-((x/8)**2+((y-89)/2.1)**2))
            const bridge=Math.exp(-((x/3.6)**2+((y-70)/9)**2))
            const cheek=Math.exp(-(((Math.abs(x)-13)/10)**2+((y-72)/4.5)**2))
            color=shade(color,1+.042*bridge+.035*cheek-.13*shadow-.08*Math.max(0,(y-89)/14)-.12*eye-.095*lip)
            if(body.form.stubble&&originalY>65&&z>0){
              // A short shadow follows the actual face, keeping the lips and
              // nose clear. Vary the density in rest space to avoid shimmer.
              const dx=Math.abs(originalX),yy=originalY
              const jaw=unit((yy-95+1.21*dx)/6)*unit((yy-88+Math.max(0,dx-11)*1.4)/5)
              const lip=unit(1-Math.abs(yy-81.7)/2.7)*unit((13-dx)/4)
              const grain=.88+.12*Math.sin(39*originalX+21*originalY)
              color=mix(color,body.form.stubble,unit(z/8)*Math.max(jaw*.48,lip*.48)*grain)
            }
          }
          point(x,y,z,color,2,0,lid?key==="Ink"?1:2:0)
        }
      }
      for(let j=0;j<idx.length;j+=3){
        const a=offset+idx[j],b=offset+idx[j+1],c=offset+idx[j+2]
        side<0?tri(a,c,b):tri(a,b,c)
      }
    }
  }
}
