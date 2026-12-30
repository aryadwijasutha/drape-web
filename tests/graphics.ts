import assert from "node:assert/strict"
import {animate,turnBuffer,bufferSize,slowFrames,tierFor} from "../app/graphics"
import {defaults,resolve} from "../app/closet"
import {catalogSamples} from "../app/catalog"
import {looks} from "../app/sample-looks"
import {mannequin} from "../app/turn"
import {buildRig} from "../app/rig"

assert.equal(tierFor("Auto",true,false),"performance")
assert.equal(tierFor("Auto",false,false),"balanced")
assert.equal(tierFor("High quality",true,false),"high")
assert.equal(tierFor("High quality",false,true),"performance")
assert.equal(animate("Auto","balanced",false,true),false)
assert.equal(animate("Auto","balanced",false,false),true)
assert.equal(animate("Performance","performance",false,false),false)
assert.equal(animate("Performance","performance",false,false,true),true)
assert.equal(animate("High quality","high",true,false),false)
assert.equal(animate("High quality","high",false,true),true)
assert.equal(animate("Auto","performance",false,false),false)
assert.equal([70,72,80,32,33,34].reduce(slowFrames,0),0)
assert.equal([90,100,440].reduce(slowFrames,0),0)
assert.equal(Array(10).fill(68).reduce(slowFrames,0),10)
for(const tier of ["performance","balanced","high"] as const){
  for(const h of [160,400,1000,8000]){
    for(const software of [true,false]){
      const still=bufferSize(tier,h,3,software)
      const turning=turnBuffer(tier,h,3,software,true)
      assert.deepEqual(turnBuffer(tier,h,3,software,false),still)
      assert.equal(turning.width*11,turning.height*6)
      if(software){
        assert(turning.width<still.width&&turning.height<still.height)
        assert(turning.height>=330)
      }else assert.deepEqual(turning,still)
    }
    const {width,height}=bufferSize(tier,h,3,false)
    assert.equal(width*11,height*6)
    assert(height<={performance:704,balanced:1122,high:1584}[tier])
    assert(bufferSize(tier,h,4,true).height<=594)
  }
}
const pose=(pieces:string[],section=looks[0].section,closed=false)=>mannequin(defaults(section),section,
  resolve(pieces,catalogSamples),{buttons:closed?"closed":"one"},"#d99a6e","#25242a")
const triangles=[]
for(const l of looks){
  const body=pose(l.pieces,l.section)
  const counts=[]
  for(const tier of ["performance","balanced","high"] as const){
    const model=buildRig(body,new Map(),true,undefined,tier)
    counts.push(model.meshes.reduce((n,m)=>n+m.geometry.index!.count/3,0))
    model.dispose()
  }
  assert(counts[0]<counts[1]&&counts[1]<counts[2])
  assert(counts[0]<25000&&counts[1]<47000&&counts[2]<76000)
  triangles.push(counts)
}
const {pieces}=looks[0]
const first=pose(pieces),others=pieces.map(id=>id==="white"?"runner":id)
const img={width:1,height:1,data:new Uint8ClampedArray(4)}
const cloth=new Map([["olive",img]])
const old=buildRig(first,cloth)
const shirt=old.cache.get("olive")!.mesh
let disposed=0
shirt.geometry.addEventListener("dispose",()=>disposed++)
const swap=buildRig(pose(others),cloth,true,undefined,"balanced",old)
old.dispose()
assert.equal(swap.cache.get("olive")!.mesh,shirt)
assert.equal(disposed,0)
assert.equal(shirt.skeleton,swap.rig)
assert(!swap.cache.has("white"))
const styled=buildRig(pose(others,"Men",true),cloth,true,undefined,"balanced",swap)
swap.dispose()
assert.equal(disposed,1)
const changed=buildRig(pose(others,"Men",true),new Map([["olive",{...img}]]),true,undefined,"balanced",styled)
assert.notEqual(changed.cache.get("olive")!.mesh,styled.cache.get("olive")!.mesh)
styled.dispose()
changed.dispose()
console.log("Preview settings, frame limits, cache invalidation and mesh budgets passed",triangles)
