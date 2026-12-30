import assert from "node:assert/strict"
import {reviewType,trainingOverview} from "../app/example-review"
import {outlines} from "../app/type-outlines"
import {groupOf,combinedSamples,type Piece} from "../app/catalog"
import {supportedTypes} from "../app/item-types"

function sample(kind:string,id:string,marked=false,mirror=false):Piece{
  const [,aspect,grid]=outlines.find(r=>r[0]===kind)!
  const imageKey=Math.round(15*aspect/(1+aspect)).toString(16)+Array.from(grid,(_,i)=>grid[mirror?i^7:i]+(mirror?"000":"fff")).join("")
  return {...combinedSamples[0],sample:false,id,kind,group:groupOf(kind),photo:id,imageKey,typeExample:marked}
}
for(const kind of supportedTypes){
  const item=sample(kind,"first"),dup=sample(kind,"copy",false,true)
  const owned=[item,dup]
  const state=trainingOverview(owned)
  assert.equal(state.missing[0].kind,kind)
  assert.equal(state.missing[0].ready,2)
  assert.deepEqual(reviewType(owned,kind).suggested,owned)
  const chosen={...item,typeExample:true}
  assert.equal(trainingOverview([chosen,dup]).missing.length,0)
  const repeats=reviewType([chosen,dup],kind)
  assert.equal(repeats.similar,1)
  assert.equal(repeats.suggested.length,0)
  const wrong=kind==="Hoodie"?"Polo shirt":"Hoodie"
  const clash={...dup,kind:wrong,typeExample:true}
  assert.equal(reviewType([chosen,clash],kind).conflicts[0]?.other.id,dup.id)
  assert.equal(reviewType([item,clash],kind).unclear,1)
  assert.equal(reviewType([chosen,{...clash,typeExample:false}],kind).conflicts.length,0)
}
const shirt=sample("T-shirt","a",true)
const bad=[{...shirt,photo:undefined},{...shirt,id:"sample",sample:true},{...shirt,id:"invalid",imageKey:"x"}]
assert.deepEqual(trainingOverview(bad).rows,[{kind:"T-shirt",ready:0,chosen:0,total:2}])
assert.equal(reviewType(bad,"T-shirt").ready,0)
const other={...sample("Hoodie","b"),kind:"T-shirt"}
assert.equal(reviewType([shirt,other],"T-shirt").suggested[0].id,other.id)
const full=Array.from({length:600},(_,i)=>({...shirt,id:String(i)}))
assert.equal(reviewType(full,"T-shirt").limited,true)
assert.equal(reviewType(full,"T-shirt").conflicts.length,0)
console.log("Review passed across all",supportedTypes.length,"types, duplicate cuts, conflicting labels, missing outlines and large wardrobes")
