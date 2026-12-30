import assert from "node:assert/strict"
import {estimate} from "../app/measure"
import {defaults,resolve,type Profile} from "../app/closet"
import {catalogSamples,sections} from "../app/catalog"
import {profileShape,shapePanel} from "../app/side-shape"
import {mannequin} from "../app/turn"
import {buildRig} from "../app/rig"
import {study} from "../app/size-study"
import {difference} from "../app/try-on"

let n=0
for(const section of sections){
 const profile={...defaults(section),...estimate({heightCm:170,weightKg:90},section)}
 const copy=JSON.stringify(profile)
 const [shirt,jeans,jacket]=resolve(["rose","denim","blazer"],catalogSamples)
 const outfit=[shirt,jeans,jacket]
 for(const x of [-8,0,8]){
  const contour=profileShape({...profile,seat:x,stomach:x,shoulderSlope:x},62)
  for(let y=101;y<399;y+=3){
    const line:number[]=[]
    for(let z=-80;z<=80;z++)line.push(27,630-y,z)
    shapePanel(contour,"torso",line,0)
    for(let i=5;i<line.length;i+=3)assert(line[i]>line[i-3])
    assert.equal(line[3*80+2],0)
  }
 }
 const model=(p:Profile)=>mannequin(p,section,outfit,{closure:"closed"},"#c48565","#372019",undefined,true)
 for(const field of ["stomach","seat","shoulderSlope"] as const){
  const top=field!=="seat"?shirt:jeans
  const img=(x:number)=>study(top,"M",outfit,{...profile,[field]:x},section,{},field==="shoulderSlope"?false:"side","#c48565","#372019")
  const delta=difference(img(-8),img(8))
  assert(delta.added+delta.removed>120,section+" "+field+" "+(delta.added+delta.removed))
  const prev=buildRig(model({...profile,[field]:-8}),new Map())
  const first=prev.cache.get(top.id)!.mesh
  const next=buildRig(model({...profile,[field]:8}),new Map(),true,undefined,"balanced",prev)
  assert.notEqual(next.cache.get(top.id)!.mesh,first)
  const pos=next.cache.get(top.id)!.mesh.geometry.attributes.position.array
  const old=first.geometry.attributes.position.array
  assert.equal(pos.length,old.length)
  const changes=[0,0,0]
  for(let i=0;i<pos.length;i++)changes[i%3]=Math.max(changes[i%3],Math.abs(pos[i]-old[i]))
  assert.equal(changes[0],0)
  assert.equal(changes[field==="shoulderSlope"?2:1],0)
  assert(Math.max(...changes)>8)
  prev.dispose();next.dispose();n++
 }
 assert.equal(copy,JSON.stringify(profile))
}
console.log(n,"independent profile edits changed fitted silhouettes, refreshed meshes and preserved layer order and measurements.")
