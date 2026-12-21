import assert from "node:assert/strict"
import {afterRemoval,describeRemoval,togglePieces,itemTitle,countRemoved} from "../app/calendar-actions"
import {samples} from "../app/catalog"
import type {Entry} from "../app/personal"
const ids=["plain","denim","olive"]
const layout={"ai-olive":{x:3,y:0,r:0,w:104,h:110},"pf-plain":{x:0,y:1,r:2,w:100,h:99}}
const first:Entry={id:"first",day:"2026-01-01",worn:true,section:"Men",ids,view:"Item photos",layout,title:itemTitle(ids,samples),styling:{outerShirt:"olive",cuffs:"single",closure:"open"},rating:{appearance:4,comfort:3,confidence:5}}
const second:Entry={...first,id:"second",title:"At work",worn:false,rating:undefined}
const row=[first,second]
const pick=togglePieces([],row,"olive")
assert.equal(pick.length,2)
assert.deepEqual(countRemoved(pick),{pieces:2,outfits:0,worn:1})
assert.equal(describeRemoval(pick),"2 pieces")
const reduced=afterRemoval(pick[0],samples)!
assert.equal(reduced.title,itemTitle(["plain","denim"],samples))
assert.equal(afterRemoval(pick[1],samples)?.title,"At work")
assert.ok(!reduced.styling?.outerShirt)
assert.deepEqual(reduced.layout,{"pf-plain":layout["pf-plain"]})
assert.equal(first.styling?.outerShirt,"olive")
assert.ok(first.layout["ai-olive"])
const mixed=togglePieces(pick,[second])
assert.equal(describeRemoval(mixed),"1 outfit and 1 piece")
const whole=togglePieces(mixed,row)
assert.equal(describeRemoval(whole),"2 outfits")
assert.equal(afterRemoval(whole[0],samples),undefined)
assert.deepEqual(togglePieces(whole,row),[])
assert.deepEqual(togglePieces(pick,row,"olive"),[])
assert.equal(afterRemoval({entry:{...first,ids:["plain"]},remove:["plain"]},samples),undefined)
console.log("Calendar partial, full, day selection, titles, layouts and isolated snapshots passed.")
