import assert from "node:assert/strict"
import {combinedSamples as items} from "../app/catalog"
import {typeExamples,typeMenu,browseIndex,supportedTypes} from "../app/item-types"

const types=(term:string,scope="")=>browseIndex(typeExamples,term,scope,true).options.flatMap(s=>s.rows.map(r=>r.kind))
assert.deepEqual(types(""),typeMenu.flatMap(g=>g.types))
assert.equal(typeExamples.length,88)
assert(typeExamples.every(p=>p.sample&&p.photo))
assert.deepEqual(types("kemeja batik"),["Batik shirt"])
assert.deepEqual(types("sarung tangan gym"),["Fingerless gloves"])
assert.deepEqual(types("topi","Hands"),[])
assert.deepEqual(types("kaus kaki panjang"),["Knee-high socks"])
assert.deepEqual(types("olive"),[])
assert(types("kemeja").includes("Camp shirt"))
const full=browseIndex(items)
const names=(scope="",term="")=>browseIndex(items,term,scope).options.flatMap(s=>s.rows.map(r=>r.kind))
assert.equal(new Set(names()).size,88)
assert.deepEqual(names(),typeMenu.flatMap(g=>g.types))
assert.deepEqual([...names()].sort(),[...supportedTypes].sort())
assert.equal(full.filters[0].count,88)
assert.equal(full.accessorySections.length,8)
assert.equal(names("Accessories").length,28)
assert.deepEqual(names("Hands"),["Gloves","Fingerless gloves","Mittens"])
assert.deepEqual(names("Socks","kaus kaki"),["Ankle socks","Crew socks","Knee-high socks"])
assert.deepEqual(names("Headwear","songkok"),["Peci"])
assert.equal(names("Headwear","kacamata").length,0)
assert.deepEqual(names("Eyewear","kacamata"),["Sunglasses","Eyeglasses"])
assert.deepEqual(names("Wrists","gelang"),["Other accessory"])
assert.deepEqual(names("","wrists"),names("Wrists"))
assert.deepEqual(names("","All types"),[])
assert.deepEqual(names("All"),names())
assert.deepEqual(names("Unknown"),names())
for(const group of full.filters){
  assert.equal(names(group.group).length,group.count,group.group)
  const search=browseIndex(items,"not a real type",group.group)
  assert.equal(search.options.length,0)
  assert.equal(search.selected,group.group)
  assert.deepEqual(search.filters,full.filters)
}
const socks=items.filter(i=>i.kind==="Crew socks")
const solo=browseIndex(socks,"","Accessories")
assert.equal(solo.accessorySections.length,1)
assert.equal(solo.options[0].rows[0].count,socks.length)
assert.equal(browseIndex(socks,"","Headwear").selected,"")
assert.equal(browseIndex([],"","Socks").options.length,0)
console.log("88 unique types, 28 accessories in 8 groups, scoped bilingual search, empty and changing wardrobes passed.")


import {accessoryChoices,accessoryGroups} from "../app/item-types"
import {existsSync} from "node:fs"
const initial=["Hat","Hat","Jeans","Bag","Watch","Gloves"]
assert.deepEqual(accessoryChoices("",initial),["Hat","Bag","Watch"])
assert.deepEqual(accessoryChoices("",[]),[])
const manual=accessoryGroups.flatMap(group=>{
  const offered=accessoryChoices(group.group,[])
  assert.deepEqual(offered,accessoryChoices(group.group,initial))
  for(const kind of offered){
    const photo=items.find(p=>p.kind===kind)?.photo
    assert(photo?.startsWith("/pieces/")&&existsSync("public"+photo),kind)
  }
  return offered
})
assert.deepEqual(manual,names("Accessories"))
assert.equal(new Set(manual).size,28)
assert.deepEqual(accessoryChoices("Hands",["Belt","Watch"]),["Gloves","Fingerless gloves","Mittens"])
console.log("All 28 manual accessory corrections have a local picture and remain accessible without hints.")
