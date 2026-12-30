import assert from "node:assert/strict"
import {catalogSamples,type Section} from "../app/catalog"
import {resolve,defaults,type Styling} from "../app/closet"
import {buildRig} from "../app/rig"
import {raster} from "../app/renderer"
import {mannequin} from "../app/turn"

import {readFileSync} from "node:fs"
import {readForm} from "../app/sculpt"
const outfits:[Section,string,Styling][]=[
  ["Men","plain olive denim white",{outerShirt:"olive",closure:"open"}],
  ["Men","plain khaki loafer",{tuck:"in"}],
  ["Women","rose pleat heel",{tuck:"out"}],
  ["Women","rib wide purse white",{tuck:"in"}],
]
const width=180,height=330,pixels=new Uint8ClampedArray(width*height*4)
const render=raster(width,height)
async function inspect(){
const form=await readForm(new Uint8Array(readFileSync("public/model/form-02.glb")).buffer)
let frames=0,issues=0,missing=0
for(const detail of [false,true])
for(const [section,ids,style] of outfits)for(const [shoulders,waist,hips] of [[-7,-7,-6],[0,0,0],[9,17,11]]){
  const items=resolve(ids.split(" "),catalogSamples,style)
  const profile={...defaults(section),shoulders,hips,waist}
  // A contrasting skin color makes even narrow gaps visible at the waist.
  const body=mannequin(profile,section,items,style,"#00ff00","#24242a",undefined,detail)
  // A visible forearm passes in front of the waist in profile. Distinguish it from torso and thigh exposure.
  for(const surface of body.parts)if(surface.joint==="arm"&&surface.color[1]===255)surface.color=[190,120,76]
  // The GLB hands are bound to the forearm, but separate from its rings.
  // Tint their mesh like the forearm so a visible thumb is not counted as a waist.
  if(detail)body.form.skin=[190,120,76]
  const model=buildRig(body,new Map(),true,undefined,"balanced",undefined,detail?form:undefined)
  for(const [shift,step,inspect,poise,turn] of [[0,0,0,0,0],[1,0,0,0,0],[0,0,0,1,0],[0,0,1,0,1],[0,1,0,0,-1]]){
    model.pose(1,shift,step,inspect,poise,turn)
    for(let a=0;a<360;a+=45){
      render(model,pixels,a*Math.PI/180,body.scale,false)
      frames++
      let leaks=0,empty=0
      for(let y=85;y<313;y++){
        let visible=0
        for(let x=0;x<width;x++){
          const i=(y*width+x)*4
          if(pixels[i+3])visible++
          if(y>=120&&y<=155&&Math.abs(x-width/2-shift*5)<=11&&pixels[i+1]>140&&pixels[i]<10&&pixels[i+2]<10)leaks++
        }
        if(!visible)empty++
      }
      if(leaks||empty){
        if(process.env.DETAIL)console.log(ids,waist,shift,step,inspect,poise,a,leaks,empty)
        if(leaks)issues++
        if(empty)missing++
      }
    }
  }
  model.dispose()
}
console.log(frames,"layer and fit views,",issues,"waist leak flags,",missing,"frames with a gap above the shoe soles")
assert.equal(missing,0)
assert.equal(issues,0)
}
inspect().catch(e=>{console.error(e);process.exitCode=1})
