import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {mannequin} from "../app/turn"
import {readForm} from "../app/sculpt"
import {buildRig} from "../app/rig"
import {raster} from "../app/renderer"
import {defaults,resolve} from "../app/closet"
import {catalogSamples,sections} from "../app/catalog"
import {facial,cuts,beards,shades,families} from "../app/groom"
assert.equal(facial({...defaults("Men"),beard:true}),4)
assert.equal(cuts.length,families.length)
assert.equal(new Set(cuts).size,cuts.length)
async function run(){
 const form=await readForm(new Uint8Array(readFileSync("public/model/form-02.glb")).buffer)
 let count=0
 const draw=raster(148,160)
 for(const section of sections){
  const seen=new Set<string>()
  for(let i=0;i<cuts.length+beards.length;i++){
    const style=i<cuts.length?i:11,jaw=Math.max(0,i-cuts.length)
    const profile={...defaults(section),style,beard:!!jaw,facial:jaw,hair:1,beardTone:0}
    const body=mannequin(profile,section,[],{},"#db9d74",shades[1],undefined,true)
    const rig=buildRig(body,new Map(),true,undefined,"performance",undefined,form)
    rig.pose(0,0,0)
    for(const mesh of rig.meshes)assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
    for(let t=0;t<4;t++){
      const frame=new Uint8ClampedArray(148*160*4)
      draw(rig,frame,t*Math.PI/2,1,false,0,{top:641,range:151})
      assert.ok(frame.filter((v,j)=>j%4===3&&v).length>3450)
      if(t===0&&i!==cuts.length)seen.add(Buffer.from(frame).toString("base64"))
      count++
    }
    rig.dispose()
    const covered=mannequin(profile,section,resolve(["cap","rust"],catalogSamples),{},"#db9d74",shades[1],undefined,true)
    assert.ok(covered.parts.every(s=>s.rings.every(r=>r.every(Number.isFinite))))
  }
  assert.equal(seen.size,cuts.length+beards.length-1)
 }
 console.log(count,"grooming renders. All haircut and beard front views were distinct on both avatars.")
}
run().catch(e=>{console.error(e);process.exitCode=1})
