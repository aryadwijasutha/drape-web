import assert from "node:assert/strict"
import {buildRig} from "../app/rig"
import {mannequin} from "../app/turn"
import {defaults,resolve} from "../app/closet"
import {catalogSamples,sections} from "../app/catalog"
import type {FlexPoint} from "../app/sleeve-motion"

let count=0
for(const section of sections)for(const items of ["rose","oxford","hoodie","formal","rust bomber","rose blazer","knit coat","oxford cardi","flannel","rust","rose rolled"]){
  const ids=items.split(" ").filter(id=>id!=="rolled")
  const set=resolve([...ids,"denim"],catalogSamples)
  const rolled=items.includes("rolled")
  const body=mannequin({...defaults(section),stomach:4,waist:10},section,set,{sleeves:rolled?"rolled":"down",tuck:"in"},"#d99a6e","#25242a",undefined,true)
  const model=buildRig(body,new Map(),true,undefined,"balanced")
  const id=ids.at(-1)!
  const mesh=model.cache.get(id)!.mesh
  const pos=mesh.geometry.attributes.position
  model.pose(0,0,0)
  const rest=pos.array.slice()
  const field:FlexPoint[]=mesh.userData.flex??[]
  if(rolled||id==="rust")assert.equal(field.length,0)
  else {
    assert(field.length>38,id)
    assert(field.some(v=>v.right)&&field.some(v=>!v.right))
    const range=(n:number)=>{
      model.pose(.7,0,0,0,n)
      let sum=0
      for(const {i} of field){
        const d=Math.hypot(pos.getX(i)-rest[3*i],pos.getZ(i)-rest[3*i+2])
        assert(d<2.451)
        sum+=d
      }
      return sum
    }
    const half=range(.5),full=range(1)
    assert(half>0&&full>half)
    const fullMesh=pos.array.slice()
    for(let i=0;i<20;i++)model.pose(.17*i,1,0,0,.2,.6,true,.7)
    range(1)
    assert.deepEqual(pos.array,fullMesh)
    model.pose(0,0,0)
    assert.deepEqual(pos.array,rest)
    range(1)
    const next=buildRig(body,new Map(),true,undefined,"balanced",model)
    next.pose(0,0,0)
    assert.deepEqual(pos.array,rest)
    next.dispose()
    count++
  }
  model.dispose()
}
console.log(count,"long sleeve fits. Bend response, layered outfits, movement, mesh reuse and exact reset passed.")
