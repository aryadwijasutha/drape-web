import assert from "node:assert/strict"
import {combinedSamples,type Piece} from "../app/catalog"
import {outlines} from "../app/type-outlines"
import {compareTest,scoreTrials,type Trial} from "../app/type-check"

const base={edge:false,fragments:false,uneven:false,faint:false}
const [,aspect,grid]=outlines.find(([k])=>k==="Camp shirt")!
const key=(color:string)=>Math.round(15*aspect/(1+aspect)).toString(16)+Array.from(grid,d=>d+color).join("")
const item:Piece={...combinedSamples[0],sample:false,typeExample:true,kind:"Batik shirt",photo:crypto.randomUUID(),imageKey:key("222")}
const trial=(color:string):Trial=>({quality:{...base,aspect,key:key(color)},color:"Pink"})
const target=trial("ebe")
const before=JSON.stringify({item,target})
const valid=compareTest(target,[item],[])
assert.equal(valid.known,false)
assert.equal(valid.repeated,false)
assert.equal(valid.catalog.kind,"Camp shirt")
assert.equal(valid.personal.kind,"Batik shirt")
assert.equal(valid.personal.source,"example")
const repeat=compareTest(target,[item],[target])
assert.equal(repeat.repeated,true)
const same=compareTest(trial("222"),[item],[])
assert.equal(same.known,true)
assert.equal(same.personal.source,"outline")
assert.equal(same.personal.kind,"Camp shirt")
const rows=[valid,repeat,same]
assert.deepEqual(scoreTrials(rows,"Batik shirt"),{total:1,catalog:0,personal:1,offered:1,review:0})
assert.deepEqual(scoreTrials(rows,"Camp shirt"),{total:1,catalog:1,personal:0,offered:1,review:0})
assert.equal(scoreTrials([same,repeat],"Batik shirt").total,0)
const uncertain=compareTest(target,[item,{...item,kind:"Blouse"}],[])
assert.equal(scoreTrials([uncertain],"Blouse").review,1)
assert.equal(scoreTrials([uncertain],"Blouse").offered,1)
assert.deepEqual(compareTest(target,[{...item,typeExample:false}],[]).personal,valid.catalog)
assert.equal(JSON.stringify({item,target}),before)
console.log("Held-out comparison, review, first choice, shortlist, duplicate skips, opt-out and no wardrobe changes passed")
