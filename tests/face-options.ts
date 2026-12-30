import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {defaults} from "../app/closet"
import {sections} from "../app/catalog"
import {iris,eyeNames,faceNames,lowerFace} from "../app/face-options"
import {readForm} from "../app/sculpt"
import {raster} from "../app/renderer"
import {buildRig} from "../app/rig"
import {mannequin} from "../app/turn"

async function run(){
 const form=await readForm(new Uint8Array(readFileSync("public/model/form-02.glb")).buffer)
 const draw=raster(180,180)
 for(const section of sections){
  for(const beard of [false,true]){
   const results=new Set<string>()
   for(const [i,faceShape] of [0,1,2,3,0,0,0,0,0].entries()){
    const eyes=i<4?0:i-3
    const profile={...defaults(section),faceShape,eyes,beard,facial:beard?5:0}
    const body=mannequin(profile,section,[],{},"#da9a70","#392620",undefined,true)
    const rig=buildRig(body,new Map(),true,undefined,"performance",undefined,form)
    rig.pose(.1,0,0)
    const pixels=new Uint8ClampedArray(180*180*4)
    draw(rig,pixels,0,1,0,0,{top:617,range:118})
    results.add(Buffer.from(pixels).toString("base64"))
    rig.dispose()
   }
   assert.equal(results.size,faceNames.length+eyeNames.length-1)
  }
 }
 for(let i=0;i<4;i++){
   assert.deepEqual(lowerFace(i,67),{wide:1,dy:0})
   for(let y=70;y<130;y++){
     const m=lowerFace(i,y),n=lowerFace(i,y+1)
     assert.ok(m.wide>.8&&m.wide<1.19&&1+n.dy>m.dy)
   }
 }
 assert.equal(iris(undefined),iris(0))
 assert.equal(iris(99),iris(0))
 console.log("36 face renders. Every jaw and iris choice distinct with and without facial hair.")
}
run().catch(e=>{console.error(e);process.exitCode=1})
