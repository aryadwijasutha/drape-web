import assert from "node:assert/strict"
import {combinedSamples,groupOf} from "../app/catalog"
import {identify,pictureMatches,type TypeHint} from "../app/identify"
import {typeMenu,supportedTypes} from "../app/item-types"
import {outlines} from "../app/type-outlines"
import {reviewQueue,saveQueue,type Row} from "../app/import-queue"
import {setBatchType,undoBatchType,typeCandidates} from "../app/batch-types"

const base={edge:false,fragments:false,uneven:false,faint:false}
let count=0
for(const section of typeMenu)for(const kind of section.types){
  const [,aspect,grid]=outlines.find(row=>row[0]===kind)!
  const key="4"+Array.from(grid,v=>v+"333").join("")
  const photo={quality:{...base,key,aspect},color:"Gray" as const}
  const hint=identify(photo,"")
  const before=JSON.stringify({hint,photo})
  const guided=pictureMatches(photo,hint,section.types,true)
  assert(guided.includes(kind),kind)
  assert(guided.length<=3&&new Set(guided).size===guided.length)
  assert(guided.every(k=>section.types.includes(k)))
  assert.deepEqual(pictureMatches(photo,hint,supportedTypes,false),[hint.kind,...hint.alternates].filter(Boolean))
  assert(!hint.review)
  assert.equal(JSON.stringify({hint,photo}),before)
  count++
}
assert.equal(count,supportedTypes.length)
const hint:TypeHint={source:"outline",kind:"Gloves",alternates:["Mittens"],review:true}
const preview={quality:base,url:"blob:sample",color:"Blue" as const,blob:new Blob()}
const row:Row={preview,hint,item:{...combinedSamples[0],sample:false,id:"test",group:groupOf(hint.kind),typeExample:true,kind:hint.kind},file:new File([],"a")}
const checked=(item:Row)=>reviewQueue([item],[],"Men")[0]
assert(checked(row).pending&&!checked(row).ready)
assert(checked({...row,accepted:checked(row).token}).pending)
assert(checked({...row,chosen:true}).ready)
assert(checked({...row,mask:new Uint8ClampedArray(1)}).checkType)
assert(checked({...row,hint:{...hint,review:false}}).ready)
assert(!checked({...row,manual:true}).checkType)
assert(checked({...row,manual:true}).pending)
const ids=new Set(["test"])
assert(typeCandidates([row],ids)[0].check)
const confirmed=setBatchType([row],ids,ids,"Gloves")
assert(confirmed.change.before.size===1&&checked(confirmed.rows[0]).ready)
assert(confirmed.rows[0].item.typeExample)
const undone=undoBatchType(confirmed.rows,confirmed.change)[0]
assert(checked(undone).pending&&!checked(undone).ready)
const hidden=setBatchType([row],new Set(),ids,"Gloves")
assert.equal(hidden.rows[0],row)
const corrected=setBatchType([row],ids,ids,"Mittens")
assert(!corrected.rows[0].item.typeExample)
assert(checked(corrected.rows[0]).ready)
const flagged={...row,preview:{...preview,quality:{...base,edge:true}}}
assert(checked({...flagged,chosen:true}).pending)
assert.deepEqual(pictureMatches(preview,hint,["Mittens"],true),["Mittens"])
assert.deepEqual(pictureMatches(preview,hint,["Sunglasses"],true),[])
async function save(){
  const saved:string[]=[]
  await saveQueue([checked(undone),checked(corrected.rows[0])],async p=>{saved.push(p.kind);return true},()=>{})
  assert.deepEqual(saved,["Mittens"])
  console.log(count,"types covered. Manual checks, filtered matches, batch confirmation, undo, warning isolation and save exclusion passed.")
}
void save()
