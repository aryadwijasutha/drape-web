import assert from "node:assert/strict"
import {buildRig} from "../app/rig"
import {framing,raster} from "../app/renderer"
import {mannequin} from "../app/turn"
import {defaults,resolve} from "../app/closet"
import {catalogSamples,sections} from "../app/catalog"

for(const scale of [.89,1,1.09]){
  const {top,range}=framing(scale,1,1)
  assert.ok(top>=374*scale&&top-range<=-8*scale)
  const head=framing(scale,1,0)
  assert.ok(head.top>620*scale&&head.top-head.range<260*scale)
}
let count=0
const draw=raster(210,385),frame=new Uint8ClampedArray(210*385*4)
for(const section of sections)for(const tuck of ["in","out","front"] as const){
  const refs=resolve(["rust","denim","white","purse"],catalogSamples)
  const body=mannequin(defaults(section),section,refs,{tuck},"#d99a6e","#25242a",undefined,true)
  const rig=buildRig(body,new Map(),true,undefined,"performance")
  const pos=rig.cache.get("rust")!.mesh.geometry.attributes.position
  rig.pose(0,0,0)
  const rest=pos.array.slice()
  rig.pose(0,0,0,1,0,1)
  assert.equal(pos.array.some((n,i)=>n!==rest[i]),tuck!=="in")
  if(tuck==="front"){
    let movingBack=0,heldFront=0
    for(let i=0;i<rest.length;i+=3){
      if(630-rest[i+1]<245)continue
      const changed=rest[i]!==pos.array[i]||rest[i+2]!==pos.array[i+2]
      if(rest[i+2]<-10&&changed)movingBack++
      if(rest[i+2]>Math.abs(rest[i])&&rest[i+2]>10){
        assert(!changed)
        heldFront++
      }
    }
    assert(heldFront>4&&movingBack>15)
  }
  for(let i=0;i<20;i++)rig.pose(i,1,0,0,0,Math.sin(i))
  rig.pose(0,0,0)
  assert.deepEqual(rest,pos.array)
  for(const p of [0,1]){
    rig.pose(.45,0,0,p,1-p)
    for(let a=0;a<360;a+=45){
      draw(rig,frame,a*Math.PI/180,body.scale,false)
      for(let y=0;y<385;y++)for(const x of [0,209])assert.ok(!frame[4*(210*y+x)+3],"Clipped pose "+section+" "+p+" "+a)
      count++
    }
  }
  rig.dispose()
}
console.log(count,"pose frames. No clipped hands or bags. Camera, fixed tucks and hem return passed.")
