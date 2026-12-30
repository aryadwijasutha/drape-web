import assert from "node:assert/strict"
import {asLayer,defaults,dimensions} from "../app/closet"
import {catalogSamples,sections,shirtKind,type Piece} from "../app/catalog"
import {clothing} from "../app/fit"
import {mannequin,type Ring} from "../app/turn"
import {sectionAt} from "../app/sleeve-fit"

const tops=catalogSamples.filter(p=>["Tops","Layers","One-pieces"].includes(p.group))
const outers=catalogSamples.filter(p=>p.group==="Tops"&&shirtKind(p.kind)).map(asLayer)
const long=tops.find(p=>p.kind==="Dress shirt")!
const short=tops.find(p=>p.kind==="T-shirt")!
let checked=0,layers=0,minimum=Infinity
function clearance(outer:Ring[],inside:Ring[]){
 const start=Math.max(outer[0][0],inside[0][0]),stop=Math.min(outer.at(-1)![0],inside.at(-1)![0])
 for(let y=start;y<=stop;y+=1.5){
  const [,x,z,w,d]=sectionAt(outer,y)!,[,a,b,c,h]=sectionAt(inside,y)!
  for(let i=0;i<16;i++){
    const t=i*Math.PI/8
    const r=Math.hypot((a-x+c*Math.sin(t))/w,(b-z+h*Math.cos(t))/d)
    minimum=Math.min(minimum,(1-r)*Math.min(w,d))
  }
 }
}
for(const section of sections)for(const detail of [true,false])for(const arms of [-4,6]){
 const profile={...defaults(section),arms,waist:arms>0?21:0,hips:arms>0?16:0}
 const body=(items:Piece[])=>mannequin(profile,section,items,{},"#bc855b","#302d27",undefined,detail)
 const skin=body([]).parts.filter(p=>p.joint==="arm"&&p.rings[0][0]===134)
 assert.equal(skin.length,2)
 for(const base of [...tops,...outers])for(const size of ["XS","XXL"]){
   const p={...base,size}
   const m=clothing(p,dimensions(profile,section==="Women"),[p])
   const sleeves=body([p]).parts.filter(s=>s.joint==="arm"&&s.texture===p.id)
   assert.equal(sleeves.length,m.cuff?2:0)
   for(const [k,s] of sleeves.entries()){
     assert.ok(s.rings.every((r,i)=>!i||r[0]>s.rings[i-1][0]),p.kind+" crossed rings")
     clearance(s.rings,skin[k].rings)
     checked++
   }
 }
 for(const outer of outers)for(const top of [short,long]){
   if(top.id===outer.id)continue
   const items=[top,outer]
   const [a,b]=items.map(p=>clothing(p,dimensions(profile,section==="Women"),items).cuff)
   const parts=body(items).parts.filter(p=>p.joint==="arm"&&p.texture)
   const inside=parts.filter(p=>p.texture===top.id),outside=parts.filter(p=>p.texture===outer.id)
   assert.equal(outside.length,2)
   assert.equal(inside.length,a>b+2?2:0)
   inside.forEach((p,i)=>{
     assert.ok(p.rings[0][0]<b&&p.rings.at(-1)![0]===a)
     clearance(outside[i].rings,p.rings)
     layers++
   })
 }
}
assert.ok(layers>=16)
assert.ok(minimum>.5,"minimum clearance "+minimum)
console.log(checked,"sleeve shapes,",layers,"visible inner sleeves. Smallest sampled clearance",minimum.toFixed(2),"model units.")
