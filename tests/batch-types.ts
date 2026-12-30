import assert from "node:assert/strict"
import {combinedSamples,groupOf} from "../app/catalog"
import {reviewQueue,type Row} from "../app/import-queue"
import {canUndoType,setBatchType,typeCandidates,undoBatchType} from "../app/batch-types"
const seed=combinedSamples[0]
const make=(id:string,kind:string,extra:Partial<Row>={}):Row=>({
  item:{...seed,id,kind,group:groupOf(kind),sample:false,name:""},
  file:new File([],id),preview:{url:"blob:test"+id,color:"Blue",blob:new Blob()},...extra
})
const saved=make("saved","Cap",{saved:true})
const hidden=make("hidden","Gloves")
const typed=make("edit","Blouse",{chosen:true,accepted:"old"})
typed.item.typeExample=true
const blank=make("blank","")
const fail=make("failed","",{problem:"Unreadable"})
const same=make("same","Crew socks")
const rows:Row[]=[hidden,saved,typed,blank,fail,same,make("last","Cap"),make("no-photo","",{preview:undefined})]
const all=new Set(rows.map(r=>r.item.id))
const shown=new Set([...all].filter(k=>k!=="hidden"))
assert.deepEqual(typeCandidates(rows,shown).map(c=>[c.id,c.number]),[["edit",3],["blank",4],["same",6],["last",7]])
const before=JSON.stringify(rows)
const selected=new Set([...all].filter(k=>k!=="last"))
const {rows:next,change}=setBatchType(rows,shown,selected,"Crew socks")
assert.equal(JSON.stringify(rows),before)
assert.equal(change.before.size,2)
for(const i of [0,1,4,5,6,7])assert.equal(next[i],rows[i])
assert(next[2].chosen&&!next[2].accepted&&!next[2].item.typeExample)
assert.equal(next[3].item.kind,"Crew socks")
assert.equal(reviewQueue(next,[],"Women")[3].item.group,"Accessories")
assert.equal(setBatchType(rows,shown,selected,"__proto__").change.before.size,0)
assert.equal(setBatchType(rows,shown,new Set(),"T-shirt").change.before.size,0)
assert.equal(setBatchType(rows,new Set(),all,"T-shirt").change.before.size,0)
assert(canUndoType(next[2],change))
const edited=next.map(r=>({...r,item:{...r.item,size:"XL"}}))
const undo=undoBatchType(edited,change)
assert(undo[2].chosen&&undo[2].item.typeExample&&undo[2].accepted==="old")
assert.equal(undo[2].item.kind,"Blouse")
assert.equal(undo[3].item.kind,"")
assert.equal(undo[3].chosen,undefined)
assert.equal(undo[2].item.size,"XL")
assert(!canUndoType(undo[2],change))
for(const changed of [{...next[2],saved:true},{...next[2],typeBatch:undefined},{...next[2],item:{...next[2].item,kind:"Cap"}}]){
  assert.equal(undoBatchType([changed],change)[0],changed)
}
const latest=setBatchType(next,shown,all,"Cap")
assert(!canUndoType(latest.rows[2],change))
assert.equal(undoBatchType(latest.rows,latest.change)[2].item.kind,"Crew socks")
console.log("Filtered type selection, stable item IDs, example and warning reset, isolated undo and later edits passed.")
