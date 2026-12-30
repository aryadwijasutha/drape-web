import {strict as assert} from "node:assert"
import {samples, women, type Piece, type Section, all} from "../app/catalog"
import {wear, slot, validSelection, resolve, layerOrder, defaults, dimensions, transformKey} from "../app/closet"
import {rank} from "../app/style"

const [top,bottom,blouse,,flat,dress,bag,heel] = women
const dressed=[top,bottom,flat,bag]
assert.deepEqual(wear(dressed,dress),[flat,bag,dress])
assert.deepEqual(wear([dress,bag,heel],bottom),[bag,heel,bottom])
assert.deepEqual(wear([dress,bag,heel],top),[bag,heel,top])
assert.deepEqual(wear(dressed,blouse),[bottom,flat,bag,blouse])
assert.deepEqual(wear(dressed,top),[bottom,flat,bag])
assert.deepEqual(wear(dressed,heel),[top,bottom,bag,heel])
assert(!validSelection([top,dress],"Women"))
assert(!validSelection([bottom,dress],"Women"))
assert(!validSelection([dress,dress],"Women"))
assert(!validSelection([], "Men"))
assert(validSelection([top,samples[1]], "Men"))
assert(validSelection([top,samples[1]], "Women"))
assert(validSelection([top], "Women"))
const accessories=samples.filter(p=>p.group==="Accessories")
assert(!validSelection(accessories,"Men"))
const oneOfEach=accessories.filter((p,i)=>accessories.findIndex(q=>slot(q)===slot(p))===i)
assert(validSelection(oneOfEach,"Men"))
for(const p of accessories){
  assert(validSelection(wear(oneOfEach,p),"Men"))
  assert.equal(wear(oneOfEach,p).filter(q=>slot(q)===slot(p)).length,oneOfEach.includes(p)?0:1)
}
assert.equal(slot({...bag,kind:"Bag"}),slot(bag))
assert(layerOrder(bottom)<layerOrder(top))
assert(layerOrder(top)<layerOrder(bag))
const unusual:Piece[]=[{...samples[0],color:"Purple"},{...samples[1],color:"Yellow"}]
assert(!rank(unusual,all,"",[],0).looks.length)
assert(validSelection(unusual,"Men"))
assert.deepEqual(resolve(["missing",dress.id,bag.id],women),[dress,bag])
assert.equal(new Set([true,false].flatMap(photo=>[transformKey("abc","Illustrated",photo),transformKey("abc","Item photos",photo)])).size,4)
let tested=0
for(const section of ["Men","Women"] as Section[]){
  const pieces=section==="Men"?samples:women
  const p=defaults(section)
  assert(dimensions({...p,waist:15},section==="Women").waist>dimensions(p,section==="Women").waist)
  for(const a of pieces)for(const b of pieces)for(const c of pieces){
    const outfit=wear(wear([a],b),c)
    if(!outfit.length)assert( a.id!==b.id && b.id===c.id && wear([a],b).length===1 )
    else assert(validSelection(outfit,section))
    assert.equal(outfit.length,new Set(outfit.map(slot)).size)
    tested++
  }
}
console.log("Verified",tested,"swap sequences plus accessory, dress, section, position, and manual selection checks.")

