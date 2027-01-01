import assert from "node:assert/strict"
import {catalogSamples,combinedSamples,sections,sampleSet} from "../app/catalog"
import {extraWords,headTypes,handTypes,sockTypes,eyeTypes} from "../app/extra-types"
import {validSelection,wear,resolve,slot,defaults} from "../app/closet"
import {matchesSearch} from "../app/item-types"
import {namedType} from "../app/identify"
import {mannequin} from "../app/turn"
import {zIndex} from "../app/fit"
for(const kind of Object.keys(extraWords)){
  for(const section of sections)assert.equal(sampleSet(section).filter(p=>p.kind===kind).length,2,kind+" missing in "+section)
  assert.equal(combinedSamples.filter(p=>p.kind===kind).length,2)
  const p=combinedSamples.find(p=>p.kind===kind)!
  for(const alias of extraWords[kind].split("|")){
    assert.equal(namedType(alias.replaceAll(" ","_")+".webp"),kind,alias)
    assert(matchesSearch(p,alias),alias)
  }
}
for(const family of [headTypes,eyeTypes,handTypes,sockTypes]){
  const opts=combinedSamples.filter(p=>family.includes(p.kind))
  assert.equal(new Set(opts.map(slot)).size,1)
  for(const a of opts)for(const b of opts){
    assert.deepEqual(wear([a],b),a===b?[]:[b])
    assert(!validSelection([a,b],"Men"))
  }
}
const items=resolve("plain denim white outer watch chain belt snapback sling scarf glasses gloves crews".split(" "),catalogSamples)
assert.equal(items.length,13)
assert.equal(new Set(items.map(slot)).size,13)
for(const section of sections){
  assert(validSelection(items,section))
  const body=mannequin(defaults(section),section,items,{},"#be8a70","#17161a")
  // A full-length denim hem covers crew socks in sneakers. Verify
  // bilateral leg anchors on the same outfit with a visible sock cuff.
  assert.equal(body.parts.filter(p=>p.accessoryId==="crews").length,0)
  const shorts=wear(items,catalogSamples.find(p=>p.id==="shorts")!)
  assert.equal(shorts.length,13)
  assert(validSelection(shorts,section))
  const uncovered=mannequin(defaults(section),section,shorts,{},"#be8a70","#17161a")
  for(const [id,joint] of [["crews","leg"],["gloves","arm"],["snapback","head"],["glasses","head"]]){
    const surfaces=(id==="crews"?uncovered:body).parts.filter(p=>p.accessoryId===id)
    assert(surfaces.length&&surfaces.every(s=>s.joint===joint),id)
    if(joint==="leg"||joint==="arm")assert.equal(new Set(surfaces.map(p=>Math.sign(p.rings[0][1]))).size,2)
  }
}
assert(zIndex(items.at(-1)!)<zIndex(items[2]))
console.log("32 shared samples across 16 types, all aliases, single-slot replacement, bilateral anchors and a 13-piece outfit passed.")
