import assert from "node:assert/strict"
import {defaults,dimensions,limbShape,type Profile} from "../app/closet"
import {mannequin} from "../app/turn"
import {estimate} from "../app/measure"
import {sections} from "../app/catalog"
import {handles,adjust} from "../app/shape-control"

for(const section of sections){
 const base=defaults(section)
 const series=[{...base,shoulders:-7,hips:-6,waist:-7},base,{...base,shoulders:9,waist:17,hips:11}]
 const [slim,regular,full]=series.map(limbShape)
 assert.deepEqual(regular,{arms:0,thighs:0})
 assert.ok(slim.arms<0&&slim.thighs<0&&full.arms>0&&full.thighs>0)
 const h=handles.find(x=>x[0]==="arms")!
 const fixed=adjust(series[2],h,0)
 assert.equal(limbShape(fixed).arms,0)
 assert.equal(limbShape(fixed).thighs,full.thighs)
 assert.equal(adjust(series[2],h,full.arms),series[2])
 const people=[45,60,75,90,110,140].map(weightKg=>({...base,...estimate({heightCm:170,weightKg},section)}))
 const keep=JSON.stringify(people)
 for(const detailed of [true,false]){
   const form=(p:Profile)=>mannequin(p,section,[],{},"#cc936c","#28181e",undefined,detailed)
   const shapes=people.map(p=>dimensions(p,section==="Women"))
   const models=people.map(form)
   let arm=0,calf=0,prev=-Infinity
   for(const [i,model] of models.entries()){
     const rows=model.parts.find(s=>s.joint==="arm"&&s.rings[0][0]===134)!.rings
     const legs=model.parts.find(s=>s.inner==="leg")!.rings
     const a=rows.find(r=>r[0]===(detailed?158:150))!
     const c=legs.find(r=>r[0]===(detailed?501:494))!
     assert.ok(a[3]>=arm&&c[3]>=calf&&shapes[i].thigh>=prev)
     arm=a[3];calf=c[3];prev=shapes[i].thigh
     assert.equal(legs.at(-1)![3],10)
     assert.ok(model.parts.every(s=>s.rings.every(r=>r.every(Number.isFinite)&&r[3]>0&&r[4]>0)))
   }
   assert.ok(arm>16&&calf>15)
 }
 assert.equal(keep,JSON.stringify(people))
}
console.log("Two avatars, two models, six measured builds, manual zero, calf and arm progression, stable ankles passed.")
