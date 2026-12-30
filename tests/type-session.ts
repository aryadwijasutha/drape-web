import assert from "node:assert/strict"
import {addTrials,sessionReport,compareTest,type ScoredPhoto} from "../app/type-check"
const row=(key:string,expected:string,first:string,next:string,alt:string[]=[]):ScoredPhoto=>({
  key:key.repeat(257),expected,comparison:{known:false,repeated:false,
    catalog:{kind:first,alternates:[],source:"outline"},
    personal:{kind:next,alternates:alt,source:next?"example":"uncertain"}}
})
const samples=[
 row("1","Gloves","Mittens","Gloves"),row("4","Gloves","Gloves","",["Gloves"]),
 row("7","Beanie","Hat","Cap",["Beanie"]),row("a","Beanie","Beanie","Cap"),
 row("d","Crew socks","Crew socks","Crew socks")
]
const known=row("f","Cap","Cap","Cap")
known.comparison.known=true
const kept=addTrials(samples.slice(0,2),[...samples,known,row("7","Hat","Cap","Cap")])
assert.deepEqual(kept,samples)
const report=sessionReport(kept)
assert.deepEqual(report.groups.map(g=>g.expected),["Beanie","Gloves","Crew socks"])
assert.deepEqual(report.groups[0].errors,[["Cap",2]])
assert.deepEqual([report.total,report.catalog,report.personal,report.wrong,report.review,report.offered],[5,3,2,2,1,4])
assert.equal(sessionReport([]).total,0)
assert.equal(sessionReport(kept.filter(p=>p.expected!=="Beanie")).total,3)
const quality={key:samples[0].key,edge:false,fragments:false,uneven:false,faint:false}
const seen=compareTest({quality,color:"Black"},[],[],kept.map(p=>p.key))
assert.equal(seen.repeated,true)
assert.equal(compareTest({quality,color:"Black"},[],[]).repeated,false)
console.log("Session totals, first choices, shortlists, reviews, per-type mistakes, removals and cross-batch repeats passed.")



import {accessoryOptions} from "../app/identify"
import {outlines} from "../app/type-outlines"
import {groupOf,kinds} from "../app/catalog"
for(const kind of Object.keys(kinds.Accessories)){
  const [,aspect,grid]=outlines.find(([k])=>k===kind)!
  const key="4"+Array.from(grid,v=>v+"333").join("")
  const photo={...quality,key,aspect}
  const choices=accessoryOptions(photo)
  assert(choices.includes(kind),kind)
  assert(choices.every(k=>groupOf(k)==="Accessories")&&choices.length<=3)
  assert.equal(photo.key,key)
}
assert.deepEqual(accessoryOptions(undefined),[])
console.log("Restricted suggestions cover all 28 reference accessories and return at most three candidates.")
