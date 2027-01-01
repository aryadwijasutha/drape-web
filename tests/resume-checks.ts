import assert from "node:assert/strict"
import {resumeChecks} from "../app/resume-checks"

let time=0,online=true,visible=true,saving=false
const reads:{at:number;full:boolean}[]=[]
const replies:{finish:()=>void;reject:()=>void}[]=[]
const timers=new Map<number,()=>void>()
const queue=resumeChecks({
  allowed:()=>online&&visible&&!saving,now:()=>time,
  delay:(cb,ms)=>{const key=time+ms;assert(!timers.has(key));timers.set(key,cb);return ()=>{timers.delete(key)}},
  read:full=>new Promise<void>((finish,reject)=>{reads.push({at:time,full});replies.push({finish,reject})})
})
const advance=(n:number)=>{
  time+=n
  for(const [end,run] of timers)if(end<=time){timers.delete(end);run()}
}
async function main(){
  queue.request()
  advance(10)
  for(let i=0;i<18;i++)queue.request()
  assert.equal(reads.length,1)
  replies.shift()!.finish()
  await Promise.resolve()
  assert.equal(timers.size,1)
  advance(789);assert.equal(reads.length,1)
  saving=true;advance(1)
  assert.equal(reads.length,1)
  queue.request()
  saving=false;queue.flush()
  assert.deepEqual(reads,[{at:0,full:false},{at:800,full:false}])
  queue.request();queue.request(true);queue.request()
  advance(15);replies.shift()!.reject();await Promise.resolve()
  assert.deepEqual(reads[2],{at:815,full:true})
  replies.shift()!.finish();await Promise.resolve()
  visible=false;queue.request();advance(1000)
  assert.equal(reads.length,3)
  online=false;visible=true;queue.flush();assert.equal(reads.length,3)
  online=true;queue.request();assert.equal(reads.length,4)
  queue.request();queue.reset();queue.request()
  assert.equal(reads.length,5)
  // A delayed completion in an earlier session cannot unlock the new one.
  replies.shift()!.finish();await Promise.resolve()
  advance(900);queue.request();assert.equal(reads.length,5)
  replies.shift()!.finish();await Promise.resolve()
  assert.equal(reads.length,6)
  replies.shift()!.finish();await Promise.resolve()
  queue.request();assert.equal(timers.size,1);queue.reset()
  advance(1500);assert.equal(reads.length,6)
  queue.request();queue.request();queue.dispose()
  replies.shift()!.finish();await Promise.resolve()
  queue.request();advance(1500)
  assert.equal(reads.length,7)
  assert.equal(timers.size,0)
  console.log("Bursts, mid-save refresh, hidden tabs, offline recovery, slow requests, session changes, forced refresh and disposal passed.")
}
void main()
