import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {readForm} from "../app/sculpt"
import {gait,walkingLeg,walkPeriod} from "../app/walk"
import {mannequin} from "../app/turn"
import {raster} from "../app/renderer"
import {buildRig} from "../app/rig"
import {sections,catalogSamples} from "../app/catalog"
import {defaults,resolve} from "../app/closet"

async function run(){
 for(const skirt of [true,false])for(let i=0;i<=240;i++){
  const c=gait(i*walkPeriod/240)
  const pair=[-1,1].map(side=>walkingLeg(c,side,skirt))
  assert.equal(Math.min(...pair.map(p=>p.rise)),0)
  for(const {foot,rise,kneeY,kneeZ,pitch} of pair){
   assert.ok(Math.abs(Math.hypot(kneeZ,c.height-kneeY)-134)<.001)
   assert.ok(Math.abs(Math.hypot(kneeZ-foot,kneeY-25-rise)-153)<.001)
   assert.ok(rise>=Math.sin(Math.abs(pitch))*56)
  }
 }
 const form=await readForm(new Uint8Array(readFileSync("public/model/form-02.glb")).buffer)
 const w=174,h=292,draw=raster(w,h),frame=new Uint8ClampedArray(w*h*4)
 let renders=0
 for(const section of sections)for(const ids of ["rust denim white purse","rose wide heel","maxi heel purse","olive pleat loafer"]){
   const outfit=resolve(ids.split(" "),catalogSamples)
   assert.equal(outfit.length,ids.split(" ").length)
   const body=mannequin({...defaults(section),waist:11,hips:9},section,outfit,{},"#c28764","#241d19",undefined,true)
   const model=buildRig(body,new Map(),true,undefined,"performance",undefined,form)
   model.pose(0,0,0)
   const bind=model.rig.boneMatrices!.slice()
   const seen=new Set<string>()
   for(let i=0;i<8;i++){
     const time=i*walkPeriod/8
     model.pose(time,0,0,0,0,0,false,1)
     const bones=model.rig.boneMatrices!.slice()
     assert.ok(bones.every(Number.isFinite))
     assert.equal(Math.min(model.rig.bones[6].position.y,model.rig.bones[10].position.y),25)
     model.pose(time,0,0,0,0,0,false,1)
     assert.deepEqual(model.rig.boneMatrices, bones)
     for(const angle of [0,Math.PI/2,Math.PI,.88]){
       draw(model,frame,angle,body.scale,0)
       if(angle===Math.PI/2)seen.add(Buffer.from(frame).toString("base64"))
       assert.ok(frame.some(Boolean))
       for(let y=0;y<h;y++)assert.ok(!frame[4*y*w+3]&&!frame[4*((y+1)*w-1)+3])
       renders++
     }
   }
   assert.equal(seen.size,8)
   model.pose(0,0,0)
   assert.deepEqual(model.rig.boneMatrices,bind)
   model.dispose()
 }
 console.log(renders,"walking views, 482 gait samples. Floor, leg lengths, pause, bounds and reset passed.")
}
run().catch(e=>{console.error(e);process.exitCode=1})
