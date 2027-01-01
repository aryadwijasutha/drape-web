import assert from "node:assert/strict"
import {visibleSamples,combinedSamples,catalogSamples,secondSample} from "../app/catalog"
import {supportedTypes} from "../app/item-types"
import {outlines} from "../app/type-outlines"
const fresh=combinedSamples.filter(secondSample)
assert.equal(fresh.length,88)
assert.equal(combinedSamples.length,185)
assert.equal(new Set(combinedSamples.map(p=>p.name)).size,185)
assert.equal(new Set(combinedSamples.map(p=>p.photo)).size,185)
assert.equal(outlines.length,combinedSamples.length)
for(const kind of supportedTypes){
  assert.equal(fresh.filter(p=>p.kind===kind).length,1,kind)
  assert(combinedSamples.some(p=>!secondSample(p)&&p.kind===kind))
  assert(outlines.filter(([k])=>k===kind).length>=2,kind)
}
for(const p of catalogSamples.filter(secondSample)){
  assert(fresh.some(q=>q.photo===p.photo&&q.kind===p.kind))
  assert(!secondSample({...p,sample:false}))
}
for(const group of ["Men","Women","Both"] as const){
  const pieces=visibleSamples(group).filter(secondSample)
  assert(pieces.length>0)
  assert.equal(new Set(pieces.map(p=>p.photo)).size,pieces.length)
}
console.log("One new public cutout per type across both collections, 185 unique photos. Personal pieces excluded.")
