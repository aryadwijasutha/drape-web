import assert from "node:assert/strict"
import {combinedSamples} from "../app/catalog"
import {outlines} from "../app/type-outlines"
import {compareTest,impactReport,type Trial,type Judged} from "../app/type-check"

const [,aspect,grid]=outlines.find(([k])=>k==="Camp shirt")!
const key=(color:string)=>Math.round(15*aspect/(1+aspect)).toString(16)+Array.from(grid,d=>d+color).join("")
const reference={...combinedSamples[0],kind:"Batik shirt",typeExample:true,sample:false,photo:"private-url",imageKey:key("222")}
const trial:Trial={quality:{edge:false,fragments:false,uneven:false,faint:false,aspect,key:key("ebe")},color:"Pink"}
const inventory=[reference]
const before=JSON.stringify({trial,inventory})
const prediction=compareTest(trial,inventory,[])
assert.equal(prediction.catalog.kind,"Camp shirt")
assert.equal(prediction.personal.kind,"Batik shirt")
assert.deepEqual(prediction.without?.map(a=>a.kind),["Batik shirt"])
assert.deepEqual(prediction.without?.[0].hint,prediction.catalog)
const helped={expected:"Batik shirt",comparison:prediction}
const hurt={expected:"Camp shirt",comparison:prediction}
assert.equal(impactReport([helped]).helped,1)
assert.equal(impactReport([hurt]).lost,1)
const repeated=compareTest(trial,inventory,[trial])
const known=compareTest({...trial,quality:{...trial.quality!,key:key("222")}},inventory,[])
const rows:Judged[]=[helped,hurt,{expected:"Camp shirt",comparison:repeated},{expected:"Batik shirt",comparison:known}]
const summary=impactReport(rows)
assert.equal(summary.total,2)
assert.equal(summary.helped,1)
assert.equal(summary.lost,1)
assert.equal(summary.exact,1)
assert.equal(summary.variants[0].correct,1)
assert.equal(summary.variants[0].regained,1)
assert.equal(summary.variants[0].lost,1)
assert(!JSON.stringify(summary).includes("private-url"))
assert(!JSON.stringify(summary).includes(key("ebe")))
const two=[reference,{...reference,id:"other",kind:"Blouse"}]
const ambiguous=compareTest(trial,two,[])
assert.equal(ambiguous.personal.kind,"")
const simulate=impactReport([{comparison:ambiguous,expected:"Blouse"}])
assert.equal(simulate.missing,1)
assert.equal(simulate.variants.length,2)
for(const v of simulate.variants){
  const again=compareTest(trial,two.filter(p=>p.kind!==v.kind),[])
  assert.equal(v.correct,Number(again.personal.kind==="Blouse"))
  assert.equal(v.missing,Number(!again.personal.kind))
}
assert.equal(simulate.variants[0].kind,"Batik shirt")
assert.equal(simulate.variants[0].correct,1)
assert.equal(impactReport([{...helped,comparison:{...prediction,personal:{...prediction.personal,review:true}}}]).confirm,1)
assert.equal(impactReport([]).variants.length,0)
assert.equal(JSON.stringify({trial,inventory}),before)
console.log("Personal example gains, lost matches, removals, tie resolution, skipped trials and no wardrobe changes passed.")

// Use recolored silhouettes to exercise representative effects for all
// reference types. This is a replay consistency test, not an accuracy score.
let cases=0
for(const [label,ratio,mask] of outlines){
  const prefix=Math.max(1,Math.min(14,Math.round(15*ratio/(1+ratio)))).toString(16)
  const sampleKey=(rgb:string)=>prefix+Array.from(mask,v=>v+rgb).join("")
  const q={...trial.quality!,key:sampleKey("eee"),aspect:ratio}
  const input={quality:q,color:trial.color}
  const alternate=label==="Batik shirt"?"Camp shirt":"Batik shirt"
  const examples=[{...reference,id:"left",kind:label,imageKey:sampleKey("111")},{...reference,id:"right",kind:alternate,imageKey:sampleKey("444")}]
  const result=compareTest(input,examples,[])
  const s=impactReport([{expected:label,comparison:result}])
  for(const v of s.variants){
    const again=compareTest(input,examples.filter(p=>p.kind!==v.kind),[])
    assert.equal(v.correct,Number(again.personal.kind===label))
    assert.equal(v.missing,Number(!again.personal.kind))
    assert.equal(v.confirm,Number(!!again.personal.review))
    assert.equal(v.regained-v.lost,v.correct-s.exact)
    cases++
  }
}
assert(cases>=120)
console.log(cases,"removal previews matched rerunning the same test.")
