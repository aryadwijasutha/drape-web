import assert from "node:assert/strict"
import {asLayout,layoutNames,nextLayout,dragLayout} from "../app/stage-layout"

for(const raw of [null,"","invalid","__proto__","constructor","balanced"])assert.equal(asLayout(raw),"balanced")
for(const layout of (Object.keys(layoutNames) as (keyof typeof layoutNames)[])){
  assert.equal(asLayout(layout),layout)
  assert.equal(nextLayout(nextLayout(nextLayout(layout))),layout)
  assert.equal(dragLayout(layout,-150),"clothes")
  assert.equal(dragLayout(layout,150),"avatar")
  for(const n of [-20,-1,0,4,20])assert.equal(dragLayout(layout,n),layout)
}
assert.equal(nextLayout("balanced"),"clothes")
assert.equal(dragLayout("clothes",35),"balanced")
assert.equal(dragLayout("avatar",-30),"balanced")
assert.equal(dragLayout("balanced",-34),"clothes")
assert.equal(dragLayout("balanced",34),"avatar")
console.log("Phone stage layouts, taps, small and large swipes and preference recovery passed.")
