// Run from the project root with npm test. Each test receives a fresh
// process. Account tests use an isolated in-memory database.
import {readdirSync} from "node:fs"
import {availableParallelism} from "node:os"
import {spawn} from "node:child_process"

const concurrency=Math.min(4,Math.max(1,availableParallelism()-1))
const failures=[]
const heavy=["fit.ts","fit-coverage.ts","garment-study.ts","drawing-scale.ts","skirt-motion.ts","turn-fit.ts","waist.ts","accessories.ts","rotation.ts","catalog.ts"]
const rank=name=>heavy.includes(name)?heavy.indexOf(name):heavy.length
const names=readdirSync("tests").filter(n=>n!=="run.mjs"&&/\.(ts|mjs)$/.test(n)).sort((a,b)=>rank(a)-rank(b))
const run=(name,args)=>new Promise(resolve=>{
  let log=""
  const proc=spawn(process.execPath,args,{stdio:["ignore","pipe","pipe"]})
  for(const stream of [proc.stdout,proc.stderr])stream.on("data",chunk=>log+=chunk.toString())
  proc.on("error",err=>{log+=err.message})
  proc.on("close",code=>{
    if(code!==0)failures.push(name)
    console.log(code===0?"PASS":"FAIL",name,log.trim())
    resolve()
  })
})
await run("TypeScript",["node_modules/typescript/bin/tsc","--noEmit"])
const queue=[...names]
await Promise.all(Array.from({length:concurrency},async()=>{
  while(queue.length){
    const name=queue.shift()
    await run(name,["--import","tsx","tests/"+name])
  }
}))
console.log("Ran TypeScript and",names.length,"test files.",failures.length,"failures.")
if(failures.length){console.error("Failed",failures.join(", "));process.exitCode=1}
