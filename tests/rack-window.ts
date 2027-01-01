import assert from "node:assert/strict"
import {nearRack} from "../app/rack-window"
const root={} as Element,cards=Array.from({length:185},()=>({} as Element))
let created=0,closed=0,seen=0
const waiting=new Set<Element>()
let notify!:(items:{target:Element;isIntersecting:boolean}[])=>void
Object.assign(globalThis,{IntersectionObserver:class {
  constructor(fn:typeof notify,opts:IntersectionObserverInit){assert.equal(opts.root,null);assert.equal(opts.rootMargin,"160px 0px");created++;notify=fn}
  observe(e:Element){waiting.add(e)}
  unobserve(e:Element){waiting.delete(e)}
  disconnect(){closed++}
}})
const stop=cards.map(e=>nearRack(root,e,()=>seen++))
assert.equal(created,1)
notify(cards.map((target,i)=>({target,isIntersecting:i<8})))
assert.equal(seen,8)
stop[12]?.()
notify([0,12,125].map(i=>({target:cards[i],isIntersecting:true})))
assert.equal(seen,9)
stop.forEach(fn=>fn?.())
assert.equal(waiting.size,0)
assert.equal(closed,1)
Reflect.deleteProperty(globalThis,"IntersectionObserver")
nearRack(root,cards[0],()=>seen++)
assert.equal(seen,10)
console.log("Rack visibility, deep scroll, filter teardown and fallback passed")
