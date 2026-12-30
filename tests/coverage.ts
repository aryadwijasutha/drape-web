import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {readForm} from "../app/sculpt"
import {defaults,resolve} from "../app/closet"
import {sections,catalogSamples} from "../app/catalog"
import {study} from "../app/size-study"
import {difference,tryPiece} from "../app/try-on"
async function check(){
 const form=await readForm(new Uint8Array(readFileSync("public/model/form-02.glb")).buffer)
 let pairs=0
 for(const section of sections)for(const ids of ["olive denim white","denim rust white","rose wide purse","sage flats","blazer rust denim"]){
   const set=resolve(ids.split(" "),catalogSamples),piece=set.find(p=>p.id===ids.split(" ")[0])!
   const body=defaults(section),copy=JSON.stringify({body,set})
   assert.equal(tryPiece(piece,""),piece)
   assert.equal(tryPiece({...piece,garment:{waistCm:99}},"M","Relaxed").garment,undefined)
   for(const rear of [false,true])for(const mesh of [form,undefined]){
     const view=(cut:"Slim"|"Oversized")=>study(piece,"M",set,body,section,{},rear,"#c89375","#512929",mesh,cut)
     const a=view("Slim"),b=view("Oversized")
     const delta=difference(a,b),flip=difference(b,a)
     assert(delta.added>100,section+" "+ids+" added "+delta.added)
     assert.equal(delta.added,flip.removed)
     assert.equal(difference(a,a).added,0)
     assert(a.mask.some(x=>x===1)&&a.mask.some(x=>x===0))
     for(let i=0;i<b.mask.length;i++)if(b.mask[i])assert.equal(b.data[i*4+3],255)
     pairs++
   }
   assert.equal(JSON.stringify({body,set}),copy)
 }
 console.log(pairs,"cut pairs. Reversible coverage, front and back, flat reference and full form. Originals unchanged.")
}
check().catch(e=>{console.error(e);process.exitCode=1})
