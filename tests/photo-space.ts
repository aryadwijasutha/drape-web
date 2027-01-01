import assert from "node:assert/strict"
import {photoIds,transferTotals} from "../app/photo-space"
import type {Piece} from "../app/catalog"
const data={pieces:[{photo:"a",rear:{image:"b"}},{sample:true,photo:"ignored"}] as Piece[],trash:[{photo:"c"} as Piece],wishes:[{item:{photo:"b"} as Piece}]}
assert.deepEqual([...photoIds(data)],["a","b","c"])
const origin="https://example.invalid"
const img=(id:string,transferSize=340,initiatorType="img",base=origin)=>({name:base+"/api/wardrobe?image="+id,initiatorType,transferSize})
assert.deepEqual(transferTotals(data,origin,[img("a"),img("a"),img("c",0),img("b",45,"fetch"),img("b",88,"img","https://other.invalid"),img("other"),img("ignored")]),{reads:3,bytes:680,distinct:2,unknown:1})
console.log("Private image timing totals exclude downloads, other origins, previous accounts and samples.")
