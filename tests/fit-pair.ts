import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {readForm} from "../app/sculpt"
import {defaults,resolve,dimensions} from "../app/closet"
import {sections,catalogSamples} from "../app/catalog"
import {study} from "../app/size-study"
import {letters} from "../app/sizing"
import {clothing} from "../app/fit"
async function check(){
 const form=await readForm(new Uint8Array(readFileSync("public/model/form-02.glb")).buffer)
 let seen=0
 for(const section of sections)for(const [id,refs] of [["olive","olive denim white"],["denim","rust denim white"],["rose","rose wide purse"]]){
   const outfit=resolve(refs.split(" "),catalogSamples),item=outfit.find(p=>p.id===id)!
   const body=defaults(section),copy=JSON.stringify({body,outfit})
   const steps=letters.map(size=>clothing({...item,size},dimensions(body,section==="Women"),outfit).steps)
   assert.equal(new Set(steps).size,letters.length)
   for(const back of [false,true])for(const mesh of [form,undefined]){
     const view=(s:string)=>study(item,s,outfit,body,section,{},back,"#c89375","#512929",mesh)
     const a=view("S"),b=view("XXL")
     assert.equal(a.width,b.width);assert.equal(a.height,b.height)
     let change=0
     for(let i=3;i<a.data.length;i+=4)if(a.data[i]!==b.data[i])change++
     assert.ok(change>240,section+" "+id+" changed "+change)
     seen++
   }
   assert.equal(JSON.stringify({body,outfit}),copy)
 }
 console.log(seen,"fixed camera comparisons passed in both views. Preserved stored items and profile.")
}
check().catch(e=>{console.error(e);process.exitCode=1})
