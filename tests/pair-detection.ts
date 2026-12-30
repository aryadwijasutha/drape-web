import assert from "node:assert/strict"
import {concerns,inspectPhoto} from "../app/photo-review"
import {identify} from "../app/identify"
function photo(draw:(x:number,y:number)=>boolean){
  const width=240,height=240,data=new Uint8ClampedArray(4*width*height)
  const mask=Uint8ClampedArray.from({length:width*height},(_,i)=>draw(i%width,Math.floor(i/width))?255:0)
  return inspectPhoto({width,height,data},mask)
}
function pair(length:number,gap:boolean){
  return photo((x,y)=>{
    const dx=Math.abs(x-120)-52
    if(y<28||y>28+length)return false
    if(y<28+length*.30&&gap)return Math.abs(dx)<34&&Math.abs(dx)%17<13
    if(y<28+length*.68)return Math.abs(dx)<35
    return Math.abs(dx)<27
  })
}
const separated=pair(153,true),plain=pair(153,false)
assert(separated.pair&&separated.pair.fingers>=6)
assert.equal(plain.pair?.fingers,2)
for(const kind of ["Fingerless gloves","Gloves","Mittens","Crew socks","Ankle socks","Knee-high socks"]){
  assert(!concerns(plain,kind,true).some(s=>s.includes("Separate shapes")))
  assert(concerns({...plain,edge:true},kind,true).some(s=>s.includes("edge")))
  assert(concerns({...plain,pair:undefined},kind,true).some(s=>s.includes("Separate shapes")))
}
assert(concerns(plain,"Camp shirt",true).some(s=>s.includes("Separate shapes")))
const hint=identify({quality:separated,color:"Gray"},"")
assert([hint.kind,...hint.alternates].includes("Gloves"))
const single=photo((x,y)=>x>39&&y>18&&x<181&&y<201||x>=209&&y>90&&y<134)
assert(single.fragments&&!single.pair)
const joined=photo((x,y)=>y<215&&y>25&&x>40&&x<201&&(y<78||x<90||x>150))
assert(!joined.pair)
assert(!identify({quality:joined,color:"Blue"},"").kind.includes("glove"))
assert.equal(identify({quality:separated,color:"Gray"},"").source,hint.source)
console.log("Two matching palms, finger gaps, isolated residue and joined legs checked.")
