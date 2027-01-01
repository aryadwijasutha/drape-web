import assert from "node:assert/strict"
import {assetTotals,directTrial,startReading,startupText} from "../app/first-draw"
import {testSummary} from "../app/test-summary"
const origin="https://sample.test",entry=origin+"/demo?look=0&view=rotation"
assert(directTrial(entry,entry))
assert(!directTrial(entry,entry+"#new"))
assert(!directTrial(origin,origin))
assert(!directTrial())
const row=(path:string,start=100,end=200,encoded=20,wire=22)=>({name:origin+path,startTime:start,responseEnd:end,encodedBodySize:encoded,transferSize:wire})
const rows=[row("/_next/a.js?v=private"),row("/model/form-02.glb",100,105,490832,0),row("/pieces/scarf.webp",103,110,0,0),row("/api/photo/private.webp"),row("/api/wardrobe"),row("/wrong.js",0),row("/late.js",100,501),row("/hidden.css",100,NaN),{...row(""),name:"https://remote.test/secret.js"},{...row(""),name:"invalid"}]
const totals=assetTotals(rows,origin,100,500)
assert.deepEqual(totals,{count:3,encoded:490852,transferred:22,missing:1})
assert(!assetTotals([],origin,0,500))
const counter=startReading(100,true)
assert(!counter(99,false,false))
const first=counter(200,false,true,()=>totals)!
assert.deepEqual(first,{first:100,page:200,software:true,assets:totals})
assert(!counter(240,false,true))
const full=counter(310,true,true,()=>totals)!
assert.deepEqual(full,{...first,detailed:210})
assert(!counter(360,true,true))
const plain=startReading(350,false)(412,true,false,()=>{throw Error()})!
assert.deepEqual(plain,{first:62,software:false,detailed:62})
assert.match(startupText(plain),/unavailable/)
assert.match(startupText(full),/1 size unknown/)
assert.match(startupText(full),/200 ms from navigation/)
assert(!startupText(plain).includes("from navigation"))
const report=testSummary([],{...full,...{url:"secret",id:"hidden"}})
assert(report.includes("Detailed model 210 ms")&&!/secret|private|hidden|sample.test|scarf|\.glb/.test(report))
console.log("Activation, navigation, basic and detailed frame timing, private data exclusion, cache hits and missing resource timings passed.")
