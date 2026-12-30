import assert from "node:assert/strict"
import {adjust,handles,locations,fromDrag} from "../app/shape-control"
import {defaults,resolve} from "../app/closet"
import {estimate} from "../app/measure"
import {sections,catalogSamples} from "../app/catalog"
import {mannequin} from "../app/turn"
const items=resolve(["rust","denim","white"],catalogSamples)
for(const section of sections){
  const base={...defaults(section),...estimate({heightCm:170,weightKg:90,waistCm:97},section)}
  const body=(p:typeof base)=>mannequin(p,section,items,{},"#d09977","#393028",undefined,true)
  for(const handle of handles){
    const [field,,lo,hi,side]=handle
    const narrow=adjust(base,handle,fromDrag(0,-300*side,handle))
    const wide=adjust(base,handle,fromDrag(0,300*side,handle))
    assert.equal(narrow[field],lo);assert.equal(wide[field],hi)
    assert.equal(wide.measurements,base.measurements)
    const parts=(p:typeof narrow)=>body(p as typeof base).parts.filter(s=>s.texture==="rust"||s.texture==="denim").map(s=>s.rings)
    assert.notDeepEqual(parts(narrow),parts(wide),field)
  }
  for(const [w,h] of [[332,211],[324,274],[390,323],[492,386],[540,619],[390,618]])for(const three of [true,false]){
    const points=locations(base,section==="Women",w,h,three)
    for(const a of points){
      assert.ok(a.center>=22&&a.center<w-22&&a.top>21&&a.top<h-21)
      for(const b of points)if(a!==b&&a.center===b.center)assert.ok(Math.abs(a.top-b.top)>31)
    }
  }
}
console.log("Six paired shape adjustments affect clothes in both collections. Measurements, bounds and handle spacing passed.")
