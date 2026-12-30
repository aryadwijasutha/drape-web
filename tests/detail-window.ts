import assert from "node:assert/strict"
import {detailWindow} from "../app/detail-window"
import {defaults} from "../app/closet"
import {combinedSamples,sections} from "../app/catalog"
import {measurementPlans} from "../app/garment-study"
import {study} from "../app/size-study"

type Image={width:number;height:number;mask:Uint8Array}
function locations(left:Image,right:Image){
  const crop=detailWindow(left,right)
  assert(crop)
  assert.deepEqual(crop,detailWindow(right,left),"Swapping should keep the same framing")
  const {x,y,width,height}=crop
  assert(x>=0&&y>=0&&x+width<=left.width&&y+height<=left.height)
  let n=0
  for(let j=y;j<y+height;j++)for(let i=x;i<x+width;i++){
    const k=j*left.width+i
    if(left.mask[k]!==right.mask[k])n++
  }
  assert(n>0)
  return n
}
for(const [w,h] of [[1,1],[3,7],[350,314],[260,398],[390,292],[356,246]]){
  const a={width:w,height:h,mask:new Uint8Array(w*h)}
  const b={...a,mask:a.mask.slice()}
  assert.equal(detailWindow(a,b),undefined)
  assert.equal(detailWindow(a,{...b,height:h+1}),undefined)
  for(const k of [0,w-1,w*h-1,w*h-w,Math.floor(w*h/2)]){
    b.mask[k]=1
    assert.equal(locations(a,b),1)
    b.mask[k]=0
  }
}
const little={width:200,height:200,mask:new Uint8Array(40000)}
const many={...little,mask:little.mask.slice()}
many.mask[10]=1
for(let i=0;i<20;i++)many.mask[36560+i]=1
assert.equal(locations(little,many),20)

let count=0
for(const section of sections)for(const kind of ["Knit top","Crop top","Abaya","Jacket","Day dress","Leggings","Polo shirt","Batik shirt","Oxford shirt","Jumpsuit"]){
  const item=combinedSamples.find(p=>p.kind===kind)!,profile=defaults(section)
  const plans=measurementPlans(item,profile,section,[item])
  for(const p of plans.filter(p=>["waistCm","shouldersCm","inseamCm"].includes(p.key))){
    const draw=(cm:number)=>study(item,{[p.key]:cm},[item],profile,section,{},false,"#ab7960","#281e1a")
    const a=draw(p.start),b=draw(p.example)
    locations(a,b);count++
  }
}
console.log(count,"real comparisons, 30 isolated changes, multi-region, empty and invalid masks passed.")
