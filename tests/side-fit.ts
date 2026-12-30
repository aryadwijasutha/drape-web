import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {combinedSamples,sections} from "../app/catalog"
import {defaults,type Profile} from "../app/closet"
import {study} from "../app/size-study"
import {readForm} from "../app/sculpt"
import {difference} from "../app/try-on"
import {measurementPlans} from "../app/garment-study"
async function run(){
 const mesh=await readForm(new Uint8Array(readFileSync("public/model/form-02.glb")).buffer)
 let count=0,min=Infinity
 const checked=["Blouse","Jeans","Jacket","Coat","Midi dress","Satin skirt","T-shirt","Blazer"]
 for(const section of sections)for(const kind of checked){
  const item=combinedSamples.find(p=>p.kind===kind)!
  const p:Profile={...defaults(section)}
  if(section==="Women")p.measurements={heightCm:165,weightKg:64,chestCm:96,underbustCm:76,waistCm:73,hipsCm:97}
  const before=JSON.stringify([item,p])
  const plans=measurementPlans(item,p,section,[item])
  for(const plan of plans.filter(q=>["waistCm","hipsCm","chestCm"].includes(q.key))){
   for(const form of [mesh,undefined]){
    const draw=(n:number)=>study(item,{[plan.key]:n},[item],p,section,{},"side","#c38354","#483132",form)
    const a=draw(plan.start),b=draw(plan.example)
    assert.equal(a.width,b.width);assert.equal(a.height,b.height)
    const delta=difference(a,b),area=delta.added+delta.removed
    if(area<10)console.log("Weak side comparison",section,kind,plan.key,area)
    min=Math.min(min,area)
    count++
   }
  }
  assert.equal(before,JSON.stringify([item,p]))
 }
 console.log(count,"side comparisons. Minimum change",min,"pixels")
 assert.equal(count,68)
 assert(min>=100)
}
run()
