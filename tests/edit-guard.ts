import assert from "node:assert/strict"
import {samples} from "../app/catalog"
import {reviewEdit} from "../app/edit-guard"

const original={...samples[0],price:150000}
const copy=structuredClone(original)
const saved={...original,price:180000}
const draft={...original,name:"Weekend shirt"}
const mine={...original,name:"Light shirt",price:200000}
const both={...saved,name:"Olive shirt"}
assert.equal(reviewEdit(original,original,draft).status,"same")
assert.equal(reviewEdit(original,undefined,draft).status,"removed")
assert.equal(reviewEdit(original,{...original,id:"x"},draft).status,"removed")
assert.equal(reviewEdit(original,{...original,inLaundry:true},draft).status,"same")
const merged=reviewEdit(original,saved,draft)
assert.equal(merged.status,"review")
assert.equal(merged.ready,true)
assert.equal(merged.piece?.name,draft.name)
assert.equal(merged.piece?.price,180000)
const p=reviewEdit(original,{...saved,unavailable:true},mine)
assert.equal(p.piece?.unavailable,true)
const conflict=reviewEdit(original,both,mine)
assert.equal(conflict.status,"review")
assert.equal(conflict.ready,false)
const [name,price]=conflict.fields!
assert.equal(name.field,"name")
assert.equal(price.field,"price")
for(const x of ["saved","mine"] as const)for(const y of ["saved","mine"] as const){
  const picks={name:{key:name.key,side:x},price:{key:price.key,side:y}}
  const checked=reviewEdit(original,both,mine,picks)
  assert.equal(checked.ready,true)
  assert.equal(checked.piece?.price,y==="saved"?both.price:mine.price)
  assert.equal(checked.piece?.name,x==="saved"?both.name:mine.name)
  assert.equal(reviewEdit(original,both,{...mine,name:"Different"},picks).ready,false)
  assert.equal(reviewEdit(original,{...both,price:40000},mine,picks).ready,false)
}
for(const change of [{color:"Red" as const},{kind:"T-shirt"},{photo:"new"},{garment:{chestCm:122}},{brand:"A"},{size:"XXL"},{typeExample:true},{imageKey:"changed"}]){
  const result=reviewEdit(original,{...original,...change},mine)
  assert.equal(result.status,"conflict")
  assert.ok(result.fields?.length)
  assert.equal(result.piece,undefined)
}
assert.equal(reviewEdit(original,{...original,price:undefined},draft).piece?.price,undefined)
assert.equal(reviewEdit(original,{...original,price:0},draft).piece?.price,0)
assert.deepEqual(original,copy)
console.log("Edit review passed. Independent updates, all name and price picks, changed drafts, photo conflicts and removed items checked.")
