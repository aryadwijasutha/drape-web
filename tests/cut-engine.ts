import assert from "node:assert/strict"
import {createSelectionEngine,selectionProcessor,type SelectJob,type SelectResult} from "../app/cut-engine"
import {isolate,type Mark} from "../app/selection"

const width=62,height=84,data=new Uint8ClampedArray(width*height*4)
for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const fabric=Math.abs(x-31)<15&&y>=9&&y<70
  data.set(fabric?[52,64,191,255]:[236,232,226,255],4*(y*width+x))
}
const source={width,height,data},original=data.slice()
const keep:Mark={keep:true,radius:3,points:[{x:31,y:25},{x:31,y:51}]}
const remove:Mark={keep:false,radius:2,points:[{x:5,y:22}]}
const one=[keep],two=[keep,remove]
const expected=[isolate(source,one),isolate(source,two)]

class MockWorker{
  queue:SelectJob[]=[]
  ended=false
  handler=selectionProcessor()
  onmessage=(e:{data:SelectResult})=>{void e}
  onerror=(e:{preventDefault:()=>void})=>{void e}
  postMessage(job:SelectJob){this.queue.push(structuredClone(job))}
  terminate(){this.ended=true}
  flush(){this.onmessage({data:this.handler(this.queue.shift()!)})}
}
const fail=()=>assert.fail("Selection failed")
const pool:MockWorker[]=[]
const spawn=()=>{
  const w=new MockWorker()
  pool.push(w)
  return w as unknown as Worker
}
const engine=createSelectionEngine(source,spawn)
const results:Uint8ClampedArray[]=[]
const save=(mask:Uint8ClampedArray)=>results.push(mask)
engine.select(one,save,fail)
const first=pool[0]
assert.deepEqual(first.queue[0].source,source)
first.flush()
engine.select(two,save,fail)
assert.equal(first.queue[0].source,undefined)
first.onmessage({data:{id:1,mask:new Uint8ClampedArray(width*height)}})
assert.equal(results.length,1)
first.flush()
assert.deepEqual(results,expected)
engine.select(one,save,fail)
engine.cancel()
assert(first.ended)
first.flush()
assert.equal(results.length,2)
engine.select(one,save,fail)
engine.select(two,save,fail)
assert(pool[1].ended)
pool[1].flush()
pool[2].flush()
assert.equal(results.length,3)
assert.deepEqual(results[2],expected[1])
engine.cancel()
assert(pool[2].ended)
assert.deepEqual(data,original)
assert.throws(()=>selectionProcessor()({id:35,marks:one}))
async function fallback(){
  for(const reason of ["blocked","error","timeout","bad mask","cancel"]){
    const w=new MockWorker()
    const fallbackEngine=createSelectionEngine(source,()=>{
      if(reason==="blocked"||reason==="cancel")throw Error("Restricted")
      return w as unknown as Worker
    },reason==="timeout"?2:500)
    const masks:Uint8ClampedArray[]=[]
    const completed=new Promise<void>((resolve,reject)=>{
      fallbackEngine.select(two,m=>{masks.push(m);resolve()},()=>reject(Error(reason)))
      if(reason==="error")w.onerror({preventDefault(){}})
      if(reason==="bad mask")w.onmessage({data:{id:1,mask:new Uint8ClampedArray(1)}})
      if(reason==="cancel"){fallbackEngine.cancel();setTimeout(resolve,12)}
    })
    await completed
    if(w.queue.length)w.flush()
    assert.equal(masks.length,reason==="cancel"?0:1)
    if(masks.length)assert.deepEqual(masks[0],expected[1])
    fallbackEngine.cancel()
  }
  assert.deepEqual(data,original)
  console.log("Cutout selection matched pixel-for-pixel, sent one source per worker, discarded cancelled and superseded jobs, and recovered from blocked, failed, delayed and malformed responses.")
}
fallback().catch(error=>{console.error(error);process.exitCode=1})
