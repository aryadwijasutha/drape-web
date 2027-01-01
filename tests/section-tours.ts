import assert from "node:assert/strict"
import {guides,guideFlags,destinations,demoPages,matching,type Topic} from "../app/section-guides"
import {tourPlacement} from "../app/tour-placement"

const ids=Object.keys(guides) as Topic[]
assert.equal(Object.keys(destinations).length,7)
assert.equal(Object.keys(matching).length,5)
assert.equal(Object.keys(demoPages).length,4)
for(const key of [...Object.values(destinations),...Object.values(matching),...Object.values(demoPages)])assert(guides[key])
const entries=new Map<string,string>()
const storage={getItem:(k:string)=>entries.get(k)??null,setItem:(k:string,v:string)=>{entries.set(k,v)}}
const user=guideFlags("first",storage,new Map())
const other=guideFlags("other",storage,new Map())
const demo=guideFlags("demo",storage,new Map())
let count=0
for(const key of ids){
  const guide=guides[key]
  assert(guide.steps.length>=2&&guide.steps.length<=4)
  assert.equal(new Set(guide.steps.map(([title])=>title)).size,guide.steps.length)
  for(const [title,body] of guide.steps){
    assert(title.trim()&&body.length>35&&body.length<=180,key)
    count++
  }
  assert(user.first(key))
  user.seen(key)
  assert(!user.first(key))
  assert(other.first(key)&&demo.first(key))
}
const reopened=guideFlags("first",storage,new Map())
for(const id of ids)assert.equal(reopened.first(id),false)
assert.equal(entries.size,ids.length)
other.seen("room")
other.enable(false)
assert(!other.first("flat")&&demo.first("flat"))
const resumed=guideFlags("other",storage,new Map())
assert(!resumed.automatic())
resumed.seen("avatar") // Replayed manually during opt-out
resumed.enable(true)
assert(resumed.first("flat")&&!resumed.first("avatar")&&!resumed.first("room"))
assert([...entries.values()].every(s=>["seen","off","on"].includes(s)))

const blocked=()=>{throw new Error("storage disabled")}
for(const store of [undefined,{getItem:blocked,setItem:blocked}]){
  const memory=new Map<string,string>()
  const safe=guideFlags("demo",store,memory)
  assert(safe.first("room"))
  safe.seen("room")
  const again=guideFlags("demo",store,memory)
  assert(!again.first("room")&&again.first("trip"))
  safe.enable(false)
  assert(!again.first("trip"))
  assert(guideFlags("first",store,memory).first("room"))
}

let layouts=0
for(const width of [305,320,360,375,390,428,640,691,768,920,1280,1440]){
  for(const height of [260,330,470,548,595,667,728,900]){
    for(const top of [-120,0,55,125,205,263,390,height-60,height+14]){
      for(const h of [217,255,294,355,475]){
        const card={width:Math.min(370,width-24),height:Math.min(h,height-24)}
        const anchor={left:width-134,right:width-90,top:20,bottom:64}
        const target={left:10,right:width-10,top,bottom:top+42}
        const p=tourPlacement({width,height},card,anchor,target)
        assert(p.x>=11&&p.x+card.width<=width-11&&p.y>=11&&p.height>0&&p.y+p.height<=height-11)
        if(Math.max(target.top,height-target.bottom)>=214)assert(p.y+p.height<=target.top||p.y>=target.bottom)
        layouts++
      }
    }
  }
}
console.log(ids.length,"guides,",count,"steps,",layouts,"layouts. Account separation, opt-out, replay tracking, reload and blocked storage passed.")
