import assert from "node:assert/strict"
import {turnBudget,turnBuffer} from "../app/graphics"
import {comparison,testSummary,type Run} from "../app/test-summary"
import {frameTest} from "../app/frame-test"

const pass=(intervals:number[])=>{
  const budget=turnBudget()
  let now=0
  assert.equal(budget.next(now,true),false)
  return intervals.map(n=>budget.next(now+=n,true))
}
const repeated=(dt:number,count:number)=>Array(count).fill(dt)
for(const n of [8,16,20,30,33.334,36])assert(!pass(repeated(n,1000)).some(Boolean))
assert(!pass([100,20,70,16,62,62,320,16,320,90,62,19]).some(Boolean))
const light=pass([...repeated(42,8),...repeated(18,100)])
assert(!light.slice(0,5).some(Boolean))
assert(light.slice(5).every(Boolean))
const b=turnBudget()
for(let i=0;i<10;i++)b.next(55*i,true)
assert(b.next(550,true))
assert(!b.next(580,false))
assert(!b.next(590,true))
b.reset()
assert(!b.next(710,true))
let n=0,min=1,max=0
for(const tier of ["performance","balanced","high"] as const)for(const h of [185,240,390,500,844,960])for(const ratio of [1,1.5,2,3,4]){
  const full=turnBuffer(tier,h,ratio,false,false)
  const auto=turnBuffer(tier,h,ratio,false,true,true)
  assert.deepEqual(turnBuffer(tier,h,ratio,false,false,true),full)
  assert.deepEqual(turnBuffer(tier,h,ratio,false,true,false),full)
  assert.deepEqual(turnBuffer(tier,h,ratio,true,true,true),turnBuffer(tier,h,ratio,true,true))
  assert.equal(auto.width*11,auto.height*6)
  if(tier==="high")assert.deepEqual(auto,full)
  else{
    const fraction=1-auto.width*auto.height/(full.width*full.height)
    assert(fraction>.31&&fraction<.41)
    min=Math.min(min,fraction);max=Math.max(max,fraction)
  }
  n++
}
const meter=frameTest()
const turn=turnBudget()
let adaptiveFrames=0,result
for(let t=0;t<=30500&&!result;t+=50){
  meter.phase(t)
  if(turn.next(t,true))adaptiveFrames++
  result=meter.submitted(t+2,2)
}
assert(result&&result.median===20&&result.frames===601)
assert(adaptiveFrames===595)
const scene=Symbol()
const run:Run={scene,mode:"Auto",pieces:4,moving:false,snapshot:{...result,tier:"balanced",software:false,width:492,height:902,adaptiveFrames}}
assert.match(testSummary([run]),/595 frames at reduced resolution/)
assert.match(comparison([run,run]),/Auto adjusted resolution/)
console.log(n,"render sizes. Reduced pixels",Math.floor(min*100),"to",Math.ceil(max*100),"percent. Hitch rejection, 30-second timing, full-size return and reporting passed.")

for(const h of [185,390,440,540,900])for(const dpr of [1,1.5,2,4]){
  const normal=turnBuffer("performance",h,dpr,true,true,true)
  const light=turnBuffer("performance",h,dpr,true,true,true,true)
  const still=turnBuffer("performance",h,dpr,true,false)
  assert.equal(light.width*11,light.height*6)
  assert(light.width>=144&&light.height>=264)
  assert(light.width*light.height<.7*normal.width*normal.height)
  assert.deepEqual(turnBuffer("performance",h,dpr,true,false,true,true),still)
  assert.deepEqual(turnBuffer("performance",h,dpr,true,true,false,true),normal)
}
console.log("Software Auto reduces the work area only under sustained pressure and restores full detail at rest.")
