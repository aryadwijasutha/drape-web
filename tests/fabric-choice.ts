import assert from "node:assert/strict"
import {catalogSamples,previewCopy} from "../app/catalog"
import {fabricFor,fabricFamilies,type FabricFamily} from "../app/cloth-response"
import {defaults} from "../app/closet"
import {mannequin} from "../app/turn"
import {study} from "../app/size-study"
import {difference,tryPiece} from "../app/try-on"

const source=catalogSamples.find(p=>p.id==="rose")!,profile=defaults("Women")
const before=JSON.stringify([source,profile])
assert.equal(fabricFor("Blouse"),"fluid")
assert.equal(fabricFor("Blouse","unknown" as FabricFamily),"fluid")
const draw=(fabricFamily?:FabricFamily)=>{
 const piece={...source,fabricFamily,garment:{chestCm:96},size:"M"}
 const preview=previewCopy(piece)
 assert.equal(preview.fabricFamily,fabricFamily)
 assert.equal(tryPiece(piece,"L").fabricFamily,fabricFamily)
 assert.equal(tryPiece(piece,{waistCm:92}).fabricFamily,fabricFamily)
 return study(piece,"",[piece],profile,"Women",{},"side","#b18974","#272423")
}
const original=draw()
assert.deepEqual(draw("fluid"),original)
for(const family of fabricFamilies){
 const piece={...source,fabricFamily:family}
 const model=mannequin(profile,"Women",[piece],{},"#b18974","#272423",undefined,true)
 const panels=model.parts.filter(s=>s.texture===source.id&&s.response)
 assert(panels.length>0)
 assert(panels.every(part=>part.response?.family===family))
}
const knit=draw("knit"),denim=draw("denim")
const delta=difference(knit,denim)
assert(delta.added+delta.removed>10)
assert.equal(JSON.stringify([source,profile]),before)
console.log("All seven fabric choices survived try-on, preview and model generation. Same blouse and label,",delta.added+delta.removed,"side-view pixels changed.")
