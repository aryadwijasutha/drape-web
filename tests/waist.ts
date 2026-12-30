import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {catalogSamples,sections} from "../app/catalog"
import {defaults} from "../app/closet"
import {buildRig} from "../app/rig"
import {raster} from "../app/renderer"
import {mannequin} from "../app/turn"
import {readForm} from "../app/sculpt"
async function test(){
 const form=await readForm(new Uint8Array(readFileSync("public/model/form-02.glb")).buffer)
 const pieces=catalogSamples.filter(p=>p.group==="One-pieces")
 const width=124,height=64,draw=raster(width,height)
 const pixels=new Uint8ClampedArray(width*height*4),mask=new Uint8Array(width*height)
 let n=0
 const issues:string[]=[]
 for(const tier of ["performance","balanced","high"] as const)
 for(const section of sections)for(const item of pieces){
   const large=tier==="high"
   const profile={...defaults(section),waist:large?17:tier==="performance"?-6:0,hips:large?13:0}
   const body=mannequin(profile,section,[item],{},"#deb07d","#211d1b",undefined,true)
   // Exclude arm occlusion in side views. Keep the base layer in place.
   body.parts=body.parts.filter(s=>s.joint!=="arm")
   const rig=buildRig(body,new Map(),true,undefined,tier,undefined,form)
   for(const [shift,step,poise,drag] of [[0,0,0,0],[1,0,0,1],[0,1,0,-1],[0,0,1,1]]){
     rig.pose(.6,shift,step,0,poise,drag)
     for(const angle of [0,.71,1.61,Math.PI]){
       draw(rig,pixels,angle,1,false,0,{range:42,top:395},{id:item.id,mask})
       // Inspect a 22-unit central section at the waist. Use the garment
       // mask so the undershirt cannot accidentally pass a coverage test.
       let gaps=0
       for(let y=12;y<height-12;y++)for(let x=width/2-16;x<width/2+16;x++)if(!mask[y*width+x])gaps++
       n++
       if(gaps)issues.push([tier,section,item.kind,shift,step,poise,angle,gaps].join(" "))
     }
   }
   rig.dispose()
 }
 console.log(n,"waist views,",issues.length,"with visible gaps",issues.slice(0,3))
 assert.equal(issues.length,0)
}
test()
