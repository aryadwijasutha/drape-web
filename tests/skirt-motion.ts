import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {catalogSamples,sections} from "../app/catalog"
import {defaults} from "../app/closet"
import {buildRig} from "../app/rig"
import {raster} from "../app/renderer"
import {mannequin} from "../app/turn"
import {readForm} from "../app/sculpt"
async function run(){
 const form=await readForm(new Uint8Array(readFileSync("public/model/form-02.glb")).buffer)
 const width=162,height=206,draw=raster(width,height)
 const pixels=new Uint8ClampedArray(width*height*4),mask=new Uint8Array(width*height)
 let count=0
 const fails:[string,string,number,number,number,number,number,number,number,number][]=[]
 for(const section of sections)for(const item of catalogSamples.filter(p=>p.group==="One-pieces"||p.kind.includes("skirt"))){
   if(["Jumpsuit","Romper"].includes(item.kind))continue
   for(const [waist,hips] of [[-6,-7],[0,0],[17,13]]){
     const profile={...defaults(section),waist,hips}
     const body=mannequin(profile,section,[item],{},"#00ff00","#2f2336",undefined,true)
     // Render only the garment and the legs behind it, excluding hands.
     body.parts=body.parts.filter(s=>s.texture===item.id||s.inner==="leg")
     const tier=waist===17?"high":waist===0?"balanced":"performance"
     const rig=buildRig(body,new Map(),true,undefined,tier,undefined,form)
     rig.meshes=rig.meshes.filter(mesh=>mesh!==rig.cache.get("@form")?.mesh)
     const pos=rig.cache.get(item.id)!.mesh.geometry.attributes.position
     rig.pose(.6,0,0)
     const rest=pos.array.slice()
     for(const [shift,step,poise,drag,time] of [[0,0,0,0],[1,0,0,1],[0,1,0,-1],[0,0,1,1],[0,0,0,0,.325],[0,0,0,0,.7]]){
       rig.pose(time??.6,shift,step,0,poise,drag,false,time?1:0)
       if(poise)assert(pos.array.some((value,i)=>value!==rest[i]),item.id+" responds to pose")
       for(const angle of [0,.71,1.62,2.37,Math.PI,-1.21]){
         draw(rig,pixels,angle,1,false,0,{range:412,top:400},{id:item.id,mask})
         let gaps=0,highest=999,lowest=0
         for(let y=38;y<(body.hem!-230-16)*.5;y++)for(let x=0;x<width;x++){
           const i=y*width+x
           if(!mask[i]&&pixels[i*4+3]){
             gaps++
             highest=Math.min(highest,y*2+230)
             lowest=Math.max(lowest,y*2+230)
           }
         }
         count++
         if(gaps)fails.push([section,item.kind,waist,shift,step,poise,angle,gaps,highest,lowest])
       }
     }
     rig.pose(.6,0,0)
     assert.deepEqual(pos.array,rest,item.id+" should return to its original cut")
     rig.dispose()
   }
 }
 console.log(count,"skirt and dress views,",fails.length,"with exposed leg above the hem")
 const keys=new Set(fails.map(([_,k])=>k))
 for(const id of keys){
   const section=fails.filter(x=>x[1]===id)
   console.log(id,section.length,Math.min(...section.map(x=>x[8])),Math.max(...section.map(x=>x[9])),section.sort((a,b)=>b[7]-a[7])[0].join(" "))
 }
 assert.equal(fails.length,0)
}
run()
