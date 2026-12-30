import assert from "node:assert/strict"
import {combinedSamples,sections,kinds} from "../app/catalog"
import {defaults} from "../app/closet"
import {mannequin} from "../app/turn"
import {buildRig} from "../app/rig"

const items=Object.keys(kinds.Bottoms).filter(k=>!k.includes("skirt")).map(k=>combinedSamples.find(p=>p.kind===k)!)
let n=0,abrupt=0
for(const section of sections)for(const [waist,hips,thighs] of [[0,0,0],[-8,-8,-4],[10,8,3],[17,11,6],[22,16,8]]){
  const profile={...defaults(section),waist,hips,thighs}
  for(const detailed of [false,true])for(const size of ["S","M","L","XXL"]){
    const paths=new Set<string>()
    for(const item of items){
      const body=mannequin(profile,section,[{...item,fit:"Regular",size}],{},"#124871","#252435",undefined,detailed)
      const legs=body.parts.filter(q=>q.texture===item.id&&q.trousers&&q.joint==="leg")
      assert.equal(legs.length,2)
      const [left,right]=legs
      const radius=right.rings.map(([y,x,z,w,d],i)=>{
        const mirror=left.rings[i]
        assert.deepEqual(mirror,[y,-x,z,w,d])
        assert(w>0&&d>0&&(i===0||y>left.rings[i-1][0]),item.name)
        return [y,x+w,x-w,d]
      })
      // Bound the steepest run from the hip to the knee. A sudden
      // outward jump used to form a corner, especially at high thigh volume.
      if(radius.some(([y,o],i)=>i&&y<=456&&Math.abs(o-radius[i-1][1])/(y-radius[i-1][0])>.57))abrupt++
      paths.add(JSON.stringify(radius))
      n++
    }
    assert.equal(paths.size,items.length,"Every cut has a distinct contour")
  }
}
assert.equal(abrupt,0)
for(const p of items){
  for(const lengthCm of [9,140]){
    const body=mannequin({...defaults("Men"),usualBottom:"XXL"},"Men",[{...p,size:"XS",garment:{lengthCm}},combinedSamples.find(s=>s.kind==="Boots")!],
      {cuffs:"double"},"#124871","#252435",undefined,true)
    const rig=buildRig(body,new Map(),true,undefined,"performance")
    assert(rig.meshes.every(m=>m.geometry.attributes.position.array.every(Number.isFinite)))
    rig.dispose()
  }
}
console.log(n,"lower garment shapes,",abrupt,"steep transitions. Symmetry, distinct cuts, cropped and long hems with boots passed.")
