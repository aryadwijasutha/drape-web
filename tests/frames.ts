import assert from "node:assert/strict"
import {frameTest,duration} from "../app/frame-test"
assert.equal(duration,30000)
for(const interval of [16,20,33,40,80]){
  const meter=frameTest()
  let result,now=9334
  for(let i=0;i<2400&&!result;i++){
    const phase=meter.phase(now)
    assert(phase>=0&&phase<=1)
    result=meter.submitted(now+5)
    if(!i)assert(!meter.submitted(now+5))
    now+=interval
  }
  assert(result&&result.elapsed>=30000)
  assert.equal(meter.phase(now),1)
  assert.equal(result.average,Math.round(10000/interval)/10)
  assert.equal(result.median,result.average)
  assert.equal(result.p95,interval)
}
const withStalls=frameTest()
withStalls.phase(0)
let report
for(let i=0,t=0;t<=33000&&!report;i++){
  withStalls.phase(t)
  report=withStalls.submitted(t,7.3)
  t+=i%10===7?110:20
}
assert(report&&report.meanWork===7.3&&report.median===50&&report.average<35&&report.p95===110)
console.log("30-second runs, slow frames, p95, duplicate time and median rendering rates passed")
import {comparison,recentRuns,testSummary,verdict,type Run} from "../app/test-summary"
const baseline:Run={mode:"Auto",pieces:5,moving:false,snapshot:{meanWork:7.3,median:32,average:31,frames:931,p95:44,elapsed:30000,software:true,tier:"performance",width:324,height:594}}
const secret={...baseline,photo:"not shared",name:"private",snapshot:{...baseline.snapshot,userId:"secret"}}
let results:Run[]=[]
for(let i=0;i<7;i++)results=recentRuns(results,{...secret,pieces:i})
assert.deepEqual(results.map(r=>r.pieces),[6,5,4])
const copy=testSummary(results)
assert(!/private|not shared|secret/.test(copy))
assert.match(copy,/software · 324 × 594/)
assert.match(copy,/32 FPS median/)
assert.match(copy,/7[.]3 ms average draw call/)
assert.match(copy,/95% of frame intervals within 44 ms/)
assert.match(verdict(baseline.snapshot),/Reached/)
assert.match(verdict({...baseline.snapshot,median:29,meanWork:30}),/2D/)
assert.match(verdict({...baseline.snapshot,median:1.6,average:1.9,meanWork:23.3}),/between draws/)
assert.match(verdict({...baseline.snapshot,median:29,meanWork:30,tier:"high"}),/Performance/)
assert.match(verdict({...baseline.snapshot,average:21}),/slow/)
assert.match(verdict({...baseline.snapshot,p95:110}),/slow/)
console.log("3-run memory limit, copy field allowlist, diagnostics and fallback advice passed.")

const scene=Symbol("not shared")
const first={...baseline,scene}
const next={...first,mode:"Performance" as const,moving:true,snapshot:{...first.snapshot,width:242,median:31.8,average:34.3}}
assert.equal(comparison([first]),"")
assert.match(comparison([next,first]),/Auto → Performance · -0.2 FPS median · \+3.3 FPS average/)
assert.match(comparison([next,first]),/Render size changed. Idle motion changed/)
assert.match(comparison([first,first]),/Same setting · 0 FPS/)
assert.match(comparison([{...first,scene:Symbol()},first]),/Preview changed/)
assert.match(comparison([{...first,pieces:2},first]),/Preview changed/)
assert.match(comparison([baseline,baseline]),/Preview changed/)
assert(!testSummary([next,first]).includes("not shared"))
console.log("Consecutive run comparison, camera change, settings, motion and privacy passed.")
