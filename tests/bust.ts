import assert from "node:assert/strict"
import {combinedSamples} from "../app/catalog"
import {defaults,dimensions,resolve,type Profile} from "../app/closet"
import {bustPanel,bustRise,frontOffset} from "../app/bust"
import {clothing} from "../app/fit"
import {drawingScale} from "../app/drawing-scale"
import {readValues} from "../app/measurements"
import {buildRig} from "../app/rig"
import {mannequin} from "../app/turn"
import {finishPanel} from "../app/sewing"

const base=defaults("Women")
const chest={heightCm:165,weightKg:62,chestCm:94}
const estimate=(underbustCm:number)=>dimensions({...base,measurements:{...chest,underbustCm}},true)
assert(estimate(74).bust!.depth>estimate(87).bust!.depth+7)
assert(estimate(74).chest<estimate(87).chest)
assert.equal(estimate(74).shoulder,estimate(87).shoulder)
assert.equal(estimate(74).waist,estimate(87).waist)
assert.equal(estimate(74).hip,estimate(87).hip)
assert.equal(estimate(80).chest,dimensions({...base,measurements:chest},true).chest)
const blouse={...resolve(["rose"],combinedSamples)[0],garment:{chestCm:100}}
for(const width of [64,69,74,79,84,89,94]){
  const frame=estimate(width)
  assert.equal(drawingScale(frame).chestCm,94)
  const cut=clothing(blouse,frame,[blouse])
  assert.equal(cut.pad,clothing(blouse,estimate(79),[blouse]).pad)
  if(width>64){
    const prev=estimate(width-5)
    assert(frame.chest>=prev.chest)
    assert(frame.bust!.depth<prev.bust!.depth)
  }
}
const broadMale=dimensions({...defaults("Men"),measurements:{...chest,underbustCm:85}},false)
assert.equal(broadMale.chest,dimensions({...defaults("Men"),measurements:chest},false).chest)
assert.equal(dimensions({...defaults("Men"),bustDepth:7},false).bust,undefined)
const input={heightCm:"165",weightKg:"62",underbustCm:"78,5"}
assert(readValues(input).errors.chestCm)
assert(readValues({...input,chestCm:"77"}).errors.underbustCm)
assert.equal(readValues({...input,chestCm:"88"}).metrics?.underbustCm,78.5)
assert(!readValues({...input,underbustCm:""}).invalid)
const adjusted=(bustDepth:number,bustLift=0):Profile=>({...base,bustDepth,bustLift})
const {bust:low,...rest}=dimensions(adjusted(-7,-6),true)
const {bust:high,...same}=dimensions(adjusted(7,6),true)
assert.deepEqual(rest,same)
assert(high!.level<low!.level)
const inner=bustPanel(high!),jacket=bustPanel(high!,12,true)
for(const y of [116,129,133,252,260,345])assert.equal(bustRise(inner,y),0)
for(let y=134;y<252;y+=2){
  const rise=bustRise(inner,y)
  assert.equal(frontOffset(inner,rise,0,-1),0)
  assert.equal(frontOffset(inner,rise,54,0),0)
  for(let x=0;x<=47;x++){
    const cos=Math.sqrt(1-(x/50)**2)
    const raised=frontOffset(inner,rise,x,cos)
    assert.equal(raised,frontOffset(inner,rise,-x,cos))
    assert(raised<=frontOffset(jacket,bustRise(jacket,y),x,cos))
  }
}
const model=(p:Profile,items:typeof combinedSamples)=>mannequin(p,"Women",items,{},"#b18974","#272423",undefined,true)
let count=0
for(const piece of combinedSamples.filter(p=>["Tops","One-pieces","Layers"].includes(p.group))){
  for(const [size,bustDepth,bustLift] of [["XS",-7,7],["M",0,0],["XXL",8,-8]] as const){
    const p={...adjusted(bustDepth,bustLift),usualTop:"M" as const}
    const item={...piece,size}
    const body=model(p,item.group==="Layers"?[...resolve(["rib"],combinedSamples),item]:[item])
    const front=body.parts.find(s=>s.bodice&&s.texture===item.id)
    assert(front?.bust,piece.kind)
    assert.equal(front.bust.depth,dimensions(p,true).bust?.depth)
    if(piece.group==="Layers")assert.equal(front.bust.ease,1)
    count++
  }
}
// The short top should not flare to its full hip width just below the waist.
// A second layer still clears the changes at every shared seam.
const tank=resolve(["tank","leggings"],combinedSamples)
const bodyCut=clothing(tank[0],dimensions(base,true),tank)
assert(bodyCut.hemSide<bodyCut.hip)
const torso=model(base,tank).parts.find(x=>x.bodice)!
const waist=torso.rings.find(r=>r[0]===256)!
assert(torso.rings.at(-1)![3]-waist[3]<18)
let clearances=0
for(const width of [68,80,92])for(const size of ["XS","M","XXL"])for(const coat of ["blazer","cardi"]){
  const outfit=resolve(["rib","wide",coat],combinedSamples).map(piece=>piece.id==="rib"?{...piece,size}:piece)
  const paired=model({...base,usualTop:"M",measurements:{...chest,underbustCm:width}},outfit)
  const [top,outer]=paired.parts.filter(p=>p.bodice)
  assert(top&&outer)
  for(const ring of top.rings){
    const target=outer.rings.find(t=>t[0]===ring[0])
    if(!target||ring[0]<155||ring[0]>285)continue
    assert(target[3]>=ring[3]+3.9&&target[4]>=ring[4]+3.9,coat+" clearance at "+ring[0])
    clearances++
  }
}
assert(clearances>=108)
console.log(clearances,"layer clearance checks and seven paired underbust measurements passed")
// Measure the actual garment vertices after rig construction, including trims.
function extent(ids:string,id:string,d:number){
  const body=model(adjusted(d),resolve(ids.split(" "),combinedSamples))
  const rig=buildRig(body,new Map(),true,undefined,"balanced")
  const pos=rig.cache.get(id)!.mesh.geometry.getAttribute("position")
  let front=0,back=0,width=0,n=0
  for(let i=0;i<pos.count;i++){
    const y=630-pos.getY(i)
    if(y<176||y>201)continue
    front=Math.max(front,pos.getZ(i))
    back=Math.min(back,pos.getZ(i))
    width=Math.max(width,Math.abs(pos.getX(i)))
    n++
  }
  const panel=body.parts.find(s=>s.texture===id&&s.bodice)!
  let trim=0,index=0
  finishPanel(panel,([x,y,z])=>{
    if(y>=176&&y<=201&&Math.abs(x)<6)trim=Math.max(trim,z)
    return index++
  },()=>{})
  rig.dispose()
  assert(n>15&&front>10&&back<0)
  return {front,back,width,trim}
}
for(const [ids,id] of [["rib wide","rib"],["rose wide","rose"],["little","little"],["rib wide blazer","blazer"]]){
  const a=extent(ids,id,-7),b=extent(ids,id,7)
  assert(b.front>a.front+14,id+" silhouette")
  assert.equal(a.back,b.back,id+" back change")
  assert.equal(a.width,b.width,id+" width change")
  if(id==="rose")assert(b.trim>a.trim+13,"buttons must travel with the front")
}
console.log(count,"graded bodices. Independent depth, height, measurement pairs, inner and outer layers, seams and unchanged back passed.")
