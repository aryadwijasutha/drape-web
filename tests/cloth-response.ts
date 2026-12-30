import assert from "node:assert/strict"
import {catalogSamples,sections,type Piece} from "../app/catalog"
import {dimensions,defaults} from "../app/closet"
import {clothing} from "../app/fit"
import {clothResponse,relief} from "../app/cloth-response"
import {mannequin} from "../app/turn"
import {buildRig} from "../app/rig"

const body={heightCm:170,weightKg:90,chestCm:108,waistCm:98,hipsCm:102}
const jeans=catalogSamples.find(p=>p.kind==="Jeans")!
const shirt=catalogSamples.find(p=>p.kind==="Dress shirt")!
const families=new Set<string>()
let n=0
for(const section of sections){
 const profile={...defaults(section),measurements:body}
 for(const p of catalogSamples){
  if(p.group==="Shoes"||p.group==="Accessories")continue
  const shape=dimensions(profile,section==="Women",{tuck:"in"})
  const sample=(d:number)=>{
   const piece:Piece={...p,garment:{chestCm:body.chestCm+d,waistCm:body.waistCm+d,hipsCm:body.hipsCm+d,sleeveCm:60+d}}
   return clothResponse(piece,shape,clothing(piece,shape,p.group==="Tops"?[piece,jeans]:[piece]))
  }
  const tight=sample(-11),loose=sample(15)
  families.add(tight.family)
  assert.ok(tight.chest>loose.chest&&tight.hip>loose.hip&&tight.waist>loose.waist)
  if(p.kind==="Dress shirt")assert.ok(loose.bunch>tight.bunch&&loose.gather>tight.gather)
  for(const r of [tight,loose]){
   for(let k=0;k<=48;k++){
    const a=k*Math.PI/24
    for(const zone of ["body","seat","arm"] as const)for(let y=118;y<354;y+=5){
     const v=relief(r,zone,y,Math.sin(a),Math.cos(a),a,311,false)
     assert.ok(Number.isFinite(v)&&Math.abs(v)<5)
     if(y===258&&zone!=="arm")assert.equal(Math.abs(v),0)
    }
   }
   n++
  }
 }
 // Very tight shirts share a minimum shell radius. Different measured
 // tensions should still be visible, even with no high-detail asset.
 const compare=(delta:number)=>{
   const p={...shirt,garment:{chestCm:body.chestCm+delta,waistCm:98}}
   const m=mannequin(profile,section,[p],{},"#bb7555","#442211")
   const rig=buildRig(m,new Map())
   const a=rig.cache.get(p.id)!.mesh.geometry.attributes
   const result={pos:a.position.array.slice(),uv:a.uv.array.slice()}
   rig.dispose()
   return result
 }
 const a=compare(-9),b=compare(0)
 assert.equal(a.pos.length,b.pos.length)
 assert.ok(a.pos.filter((v,i)=>Math.abs(v-b.pos[i])>.16).length>32)
}
assert.equal(families.size,7)
console.log(n,"garment responses in seven fabric families. Measured tension, tuck, cuffs and minimum-shell changes passed.")
