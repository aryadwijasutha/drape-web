import {finishPanel} from "../app/sewing"
import assert from "node:assert/strict"
import {combinedSamples} from "../app/catalog"
import {bustPanel,bustRise,frontOffset} from "../app/bust"
import {hasYoke,panelEase,fabricFor} from "../app/cloth-response"
import {defaults,dimensions} from "../app/closet"
import {mannequin} from "../app/turn"

for(const k of ["Knit top","Blouse","T-shirt","Tank top","Jumpsuit","Hoodie","Coat","Midi dress","Cardigan"])assert.equal(hasYoke(k),false)
for(const k of ["Oxford shirt","Overshirt","Denim jacket","Dress shirt","Batik shirt","Camp shirt"])assert.equal(hasYoke(k),true)
assert.equal(fabricFor("toString"),"woven")
assert.equal(fabricFor("Athletic top"),"sport")
assert.equal(fabricFor("Knit top"),"knit")
const types=[...new Set(combinedSamples.filter(p=>["One-pieces","Tops","Layers"].includes(p.group)).map(p=>p.kind))]
const p={...defaults("Women"),measurements:{heightCm:165,weightKg:62,chestCm:94,underbustCm:76,waistCm:76}}
const shape=dimensions(p,true).bust!
const max=bustPanel(shape,0,true)
const base=bustPanel(shape)
const project=(panel:typeof base,y:number,x=0,cos=1)=>frontOffset(panel,bustRise(panel,y),x,cos)
const samples=["Athletic top","Knit top","Blouse","Oxford shirt","Suit & tie"]
const row=samples.map(kind=>project(bustPanel(shape,5,false,kind),shape.level+23))
for(let i=1;i<row.length;i++)assert(row[i]>row[i-1])
let checks=0
for(const kind of types){
  let last=-1
  for(let i=0;i<=90;i++){
    const n=panelEase(kind,i/100)
    assert(n>=0&&n>last&&n<1)
    last=n
  }
  const item={...combinedSamples.find(p=>p.kind===kind)!,garment:{chestCm:102}}
  for(const detailed of [false,true]){
    const rig=mannequin(p,"Women",[item],{},"#c38354","#483132",undefined,detailed)
    const part=rig.parts.find(s=>s.bodice&&s.texture===item.id)!
    if(detailed&&part.sewn?.collar){
      let rear=0,seq=0
      finishPanel(part,([x,y,z])=>{
        if(z<0&&y>=155&&y<=161&&Math.abs(x)<20)rear++
        return seq++
      },()=>{})
      assert.equal(rear>0,hasYoke(kind),kind+" back yoke")
    }
    const panel=part.bust!
    assert.equal(panel.depth,shape.depth)
    assert.equal(panel.level,shape.level)
    assert.equal(panel.span,shape.span)
    assert.equal(part.response?.family,fabricFor(kind))
    assert.equal(panel.ease,bustPanel(shape,5.92,item.group==="Layers",kind).ease)
    for(let y=137;y<=251;y+=3)for(const x of [0,10,20,35]){
      const val=project(panel,y,x)
      assert(val>=project(base,y,x)&&val<=project(max,y,x))
      assert.equal(project(panel,y,x,-1),0)
      assert.equal(project(panel,y,-x),val)
      checks++
    }
  }
}
console.log(types.length,"garment types,",checks,"front profile bounds. Same body, different fabric projections:",row.map(n=>n.toFixed(2)).join(", "))
