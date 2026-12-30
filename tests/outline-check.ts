import assert from "node:assert/strict"
import {auditExamples,checkLimit} from "../app/outline-check"
import {combinedSamples,groupOf,type Piece} from "../app/catalog"
import {supportedTypes} from "../app/item-types"
function testPiece(kind:string,id:string,n:number,color="fff",flip=false):Piece{
  const imageKey="7"+Array.from({length:64},(_,i)=>((flip?i^7:i)<n?"f":"0")+color).join("")
  return {...combinedSamples[0],id,kind,group:groupOf(kind),name:"Wrong filename.jpg",imageKey,sample:false,photo:"local",typeExample:true}
}
for(const kind of supportedTypes){
  const a=testPiece(kind,"a",30),b=testPiece(kind,"b",33,"000"),mirror=testPiece(kind,"c",30,"b23",true)
  const original=JSON.stringify([a,b,mirror])
  const single=auditExamples([a])
  assert.equal(single.tested,0)
  const repeated=auditExamples([a,mirror])
  assert.equal(repeated.tested,0)
  assert.equal(repeated.repeats,1)
  const pair=auditExamples([a,b,mirror])
  assert.equal(pair.tested,2)
  assert.equal(pair.matches,2)
  assert.equal(pair.rows[0].kind,kind)
  assert.equal(JSON.stringify([a,b,mirror]),original)
}
const a=testPiece("T-shirt","a",30),b=testPiece("T-shirt","b",33,"000")
const other=testPiece("Hoodie","c",31,"007"),far=testPiece("T-shirt","d",42,"000")
const ignored=[{...a,typeExample:false},{...a,photo:undefined},{...a,imageKey:"broken"},{...a,sample:true}]
assert.equal(auditExamples(ignored).selected,0)
const wrong=auditExamples([a,b,other,...ignored])
assert.equal(wrong.rows[0].rival,"Hoodie")
assert.equal(wrong.tested,2)
assert.equal(wrong.other,2)
const ambiguous=auditExamples([a,b,testPiece("Hoodie","e",27,"444")])
assert.equal(ambiguous.uncertain,1)
assert.equal(ambiguous.matches,1)
const noNeighbors=auditExamples([a,far])
assert.equal(noNeighbors.uncertain,2)
assert.equal(noNeighbors.matches,0)
const many=Array.from({length:820},(_,i)=>testPiece("T-shirt",String(i),30))
const partial=auditExamples([...many,testPiece("Boots","last",44)])
assert.equal(partial.limited,true)
assert.equal(partial.included,checkLimit)
assert.equal(partial.rows.find(r=>r.kind==="Boots")?.distinct,1)
assert.equal(partial.tested,0)
console.log("Shape checks passed for",supportedTypes.length,"types, isolated duplicates and mirrors, opt-outs, conflicts, ties, no matches and a mixed 821-item library.")
