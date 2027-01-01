import assert from "node:assert/strict"
import {combinedSamples,sections} from "../app/catalog"
import {defaults} from "../app/closet"
import {mannequin} from "../app/turn"
import {buildRig} from "../app/rig"
import {inspectionFrame,raster} from "../app/renderer"
let views=0
const pieces=["Oxford shirt","Jeans","Watch"].map(k=>combinedSamples.find(p=>p.kind===k)!)
for(const section of sections){
  const body=mannequin(defaults(section),section,pieces,{},"#ce966e","#282535",undefined,true)
  const model=buildRig(body,new Map(),true,undefined,"performance")
  for(const pose of [[1,0,0,0],[0,0,0,1],[0,0,1,0],[0,1,0,0]]){
    model.pose(.5,pose[0],pose[1],pose[2],pose[3])
    for(const area of ["Left cuff","Right cuff","Waist"] as const){
      for(const angle of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
        const width=88,height=135,aspect=width/height
        const crop=inspectionFrame(model,area,angle,body.scale,aspect)
        assert.equal(Math.round(crop.center+inspectionFrame(model,area,angle+Math.PI,body.scale,aspect).center+1),1)
        if(angle===0&&area!=="Waist")assert.equal(crop.center>0,area==="Left cuff")
        assert(crop.range<403*body.scale)
        const pixels=new Uint8ClampedArray(width*height*4)
        raster(width,height)(model,pixels,angle,body.scale,true,0,crop)
        let visible=0
        for(let x=30;x<58;x++)for(let y=55;y<80;y++)if(pixels[(y*width+x)*4+3])visible++
        assert(visible>100,area+" lost the active feature")
        model.group.scale.y=.82
        model.pose(.5,pose[0],pose[1],pose[2],pose[3])
        assert(Math.abs(inspectionFrame(model,area,angle,body.scale,aspect).top-crop.top)<.01)
        model.group.scale.y=1
        model.pose(.5,pose[0],pose[1],pose[2],pose[3])
        views++
      }
    }
  }
  model.dispose()
}
console.log(views,"tracked close-ups with both avatars, four poses, four angles and matching scaled camera positions.")
