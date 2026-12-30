import assert from "node:assert/strict"
import {afterAdd} from "../app/after-add"
import {rank} from "../app/style"
import {samples,catalogSamples,all,validOutfit,type Piece} from "../app/catalog"

function item(kind:string){
  const found=catalogSamples.find(p=>p.kind===kind)!
  assert(found,kind)
  return {...found,id:"owned-"+found.id,sample:false}
}
const [top,bottom,dress,shoes,bag,layer]=["Camp shirt","Chinos","Midi dress","Sneakers","Watch","Blazer"].map(item)
const check=(piece:Piece,...others:Piece[])=>afterAdd(piece,[piece,...others],samples)
assert.equal(afterAdd(top,[],samples),null)
assert.equal(check(samples[0]),null)
assert.equal(check({...top,unavailable:true}),null)
assert.equal(check({...top,inLaundry:true}),null)
assert.equal(afterAdd(top,[top],[])?.canMix,false)
assert.deepEqual(check(top),{missing:"a bottom",canMix:true})
assert.equal(check(bottom,dress,bag)?.missing,"a top")
assert.equal(check(top,dress,shoes)?.missing,"a bottom")
assert.equal(check(top,{...bottom,inLaundry:true})?.missing,"a bottom")
assert.equal(check(top,{...bottom,unavailable:true})?.missing,"a bottom")
assert.equal(check(dress,top,bottom)?.missing,"shoes")
assert.equal(check(bag,top)?.missing,"a bottom")
for(const extra of [shoes,bag,layer]){
  assert.equal(check(dress,extra)?.missing,"")
  assert.equal(check(extra,dress)?.missing,"")
  assert.equal(check(extra,bottom,top)?.missing,"")
}
for(const pool of [[top,bottom,shoes],[top,...samples],[bottom,...samples],[dress,...catalogSamples],[bag,...samples]]){
  const saved=pool[0]
  const {looks}=rank(pool,all,saved.id,[],0)
  assert(looks.length&&looks.length<=3)
  for(const look of looks){
    assert(look.ids.includes(saved.id))
    assert(validOutfit(look.pieces))
    assert(look.score>=77)
    assert(look.pieces.every(p=>pool.includes(p)))
  }
}
console.log("Upload follow-up passed. Missing slots, dress combinations, hidden samples, clothing availability and five anchored shortlists checked.")
