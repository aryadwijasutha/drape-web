import assert from "node:assert/strict"
import sharp from "sharp"
import {automaticLay,displayKey,type FlatLay} from "../app/flat-shape"
import {flatten,describeCutout} from "../app/lay-raster"
import {straightHem} from "../app/hem-angle"
import {silhouette,type Raster} from "../app/silhouette"

const image=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="280" height="250"><path d="M23 81L65 20 113 5Q140 34 167 5L215 20 257 81 216 101 204 87 206 240 72 240 74 87 64 101Z" fill="#cfb78f"/><path d="M83 150h113v7H83z" fill="#e52615"/><path d="M90 61h100v8H90z" fill="#2028ee"/><rect x="140" y="93" width="32" height="32" rx="16" fill="#29931a"/></svg>')
// Measure the actual printed baselines, irrespective of the silhouette.
function line(src:Raster,channel:0|2){
  let n=0,x=0,y=0,xx=0,xy=0,left=Infinity,right=-Infinity
  for(let i=0;i<src.data.length;i+=4){
    if(src.data[i+3]<150||src.data[i+channel]<160||src.data[i+2-channel]>70)continue
    const a=(i>>2)%src.width,b=Math.floor((i>>2)/src.width)
    x+=a;y+=b;xx+=a*a;xy+=a*b;n++;left=Math.min(left,a);right=Math.max(right,a)
  }
  assert(n>100,"missing print")
  return {angle:Math.atan((xy-x*y/n)/(xx-x*x/n))*180/Math.PI,n,width:right-left}
}
const automatic=automaticLay()
async function run(){
  let worst=0
  const angles=[-25,-18,-12,-8,-4,0,4,8,12,18,25,32]
  for(const angle of angles){
    const {info:{width,height},data}=await sharp(image).rotate(angle,{background:"#0000"}).ensureAlpha().raw().toBuffer({resolveWithObject:true})
    const src={width,height,data:new Uint8ClampedArray(data)},alpha=silhouette(src,0)
    const process=(settings:FlatLay)=>flatten(src,alpha,"T-shirt",settings)!
    const out=process(automatic)
    let badge=0
    for(let i=0;i<out.data.length;i+=4){
      const [r,g,b,a]=[out.data[i],out.data[i+1],out.data[i+2],out.data[i+3]]
      if(a>200&&g>120&&r<90&&b<90){
        badge++
        assert((i>>2)%out.width>out.width*.48,"badge moved to opposite side")
      }
    }
    assert(badge>100)
    for(const channel of [0,2] as const){
      const mark=line(out,channel)
      assert(mark.n>900,angle+" print clipped")
      worst=Math.max(worst,Math.abs(mark.angle))
      assert(Math.abs(mark.angle)<1,angle+" output angle "+mark.angle)
    }
    if(angle===0){
      const turned=process({...automatic,printAngle:8})
      const smaller=process({...automatic,printScale:-16})
      assert(line(turned,0).angle>5)
      assert(line(smaller,0).width<line(out,0).width*.9)
      assert.deepEqual(silhouette(out,0),silhouette(turned,0))
      assert.deepEqual(silhouette(out,0),silhouette(smaller,0))
    }
    if(angle===18){
      // Colors behind a mask, including the rotated corners, must be
      // completely irrelevant to both cloth estimation and sampling.
      for(let i=0;i<alpha.length;i++)if(!alpha[i])src.data.set([255,0,255,255],4*i)
      assert.deepEqual(process(automatic).data,out.data)
    }
  }
  const keys=[automatic,{...automatic,printAngle:10},{...automatic,printScale:10}].map(v=>displayKey("sample","T-shirt",v))
  assert.equal(new Set(keys).size,3)
  console.log(angles.length,"camera angles, maximum residual",worst.toFixed(2),"degrees. Badge position, masked pixels, scaling and angle adjustment passed.")
}
// A worn shirt: a twisting hem droops more than the shoulders. The front
// stripe slopes farther down than the upper one. No real photo is stored.
async function twisted(){
  const drawing=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="290" height="300"><path d="M28 94L86 20 134 13Q159 40 189 22L239 62 267 139 211 150 205 214Q211 242 193 270Q152 246 127 240Q98 224 55 185L75 125Z" fill="#cfb78f"/><path d="M85 125l108 33 -3 9 -109 -33z" fill="#e52615"/><path d="M99 55l94 17 -2 7 -94 -17z" fill="#2028ee"/></svg>')
  for(const flip of [true,false]){
    const {data,info:{width,height}}=await sharp(drawing).flop(flip).ensureAlpha().raw().toBuffer({resolveWithObject:true})
    const src={data:new Uint8ClampedArray(data),width,height},alpha=silhouette(src,0)
    const shape=describeCutout(alpha,width,height)!
    assert.equal(straightHem(alpha,width,shape.box),0)
    const out=flatten(src,alpha,"T-shirt",automatic)!
    for(const ch of [0,2] as const){
      const before=line(src,ch),after=line(out,ch)
      console.log(flip?"mirrored":"front",ch,before.angle.toFixed(1),"to",after.angle.toFixed(1))
      assert(Math.abs(after.angle)<Math.abs(before.angle)*.55)
      assert(after.width>out.width*.29)
    }
  }
}
run().then(twisted)
