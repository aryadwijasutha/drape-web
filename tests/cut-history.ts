import assert from "node:assert/strict"
import {emptySteps,commitStep,moveStep} from "../app/cut-history"

const snapshot=(n:number)=>({mask:new Uint8ClampedArray([n,255-n,n]),marks:[n],points:[n],ready:n>1})
let steps=emptySteps<ReturnType<typeof snapshot>>(),current=snapshot(0)
function draw(n:number){
  steps=commitStep(steps,structuredClone(current))
  current.mask[0]=255
  current=snapshot(n)
}
function move(direction:"undo"|"redo"){
  const next=moveStep(steps,current,direction)
  if(next){steps=next.steps;current=next.value}
  assert.ok(steps.past.length+steps.future.length<=12)
  return !!next
}
assert.equal(move("redo"),false)
for(let n=1;n<=40;n++)draw(n)
for(let n=39;n>=28;n--){assert.ok(move("undo"));assert.deepEqual(current,snapshot(n))}
assert.equal(move("undo"),false)
for(let n=29;n<=40;n++){assert.ok(move("redo"));assert.deepEqual(current,snapshot(n))}
assert.equal(move("redo"),false)
move("undo");move("undo")
draw(83)
assert.equal(move("redo"),false)
assert.ok(move("undo"));assert.deepEqual(current,snapshot(38))
assert.ok(move("redo"));assert.deepEqual(current,snapshot(83))
console.log("Cutout undo and redo preserved mask pixels and marks, cleared divergent edits and shared one 12-step budget.")
