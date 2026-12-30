import assert from "node:assert/strict"
import {combinedSamples,kinds,sections} from "../app/catalog"
import {defaults,dimensions,asLayer,canLayer} from "../app/closet"
import {clothing} from "../app/fit"
import {topCut,neckLine,armOpening} from "../app/top-pattern"
import {mannequin} from "../app/turn"
import {buildRig} from "../app/rig"

const types=Object.keys({...kinds.Tops,...kinds.Layers})
const all=types.map(k=>combinedSamples.find(p=>p.kind===k)!)
const jeans=combinedSamples.find(p=>p.kind==="Jeans")!
const tee=combinedSamples.find(p=>p.kind==="T-shirt")!
assert(armOpening("Camisole",30,140))
assert(!armOpening("Tank top",30,140))
assert(neckLine("Camisole",0)>neckLine("Tank top",0))
assert(neckLine("Tank top",0)>neckLine("T-shirt",0))
let count=0,clasp=0
for(const section of sections)for(const wide of [true,false]){
  const profile={...defaults(section),...(wide?{waist:16,hips:11,shoulders:10,arms:4}:{})}
  const shape=dimensions(profile,section==="Women")
  const results=new Set<string>()
  for(const p of all){
    assert(topCut(p.kind))
    const item={...p,fit:"Regular" as const,size:"M"}
    const set=item.group==="Layers"?[item,tee,jeans]:[item,jeans]
    const cut=clothing(item,shape,set)
    results.add(JSON.stringify([cut.panels,cut.neckline,cut.halfCuff]))
    const measured={...item,garment:{lengthCm:68,chestCm:104,waistCm:88}}
    const measuredShape={...shape,body:{heightCm:170,weightKg:90,chestCm:100,waistCm:86}}
    const bySize=(size:string)=>clothing({...measured,size},measuredShape,set)
    assert.deepEqual(bySize("S").panels,bySize("XXL").panels)
    for(const size of ["XS","XXL"]){
      const items=set.map(v=>v===item?{...item,size}:v)
      const drawn=mannequin(profile,section,items,{},"#c78464","#473538",undefined,true)
      const panel=drawn.parts.find(s=>s.texture===item.id&&s.bodice)!
      assert(panel)
      const rows=panel.rings
      assert(rows.every((r,i)=>r.every(Number.isFinite)&&(!i||rows[i-1][0]<r[0])),item.kind+" "+size)
      const pattern=clothing(items[0],shape,items)
      assert.equal(rows.at(-1)![0],pattern.hem)
      if(size==="XS"&&!wide){
        const rig=buildRig(drawn,new Map(),true,undefined,"performance")
        const mesh=rig.cache.get(item.id)!.mesh
        assert(mesh.geometry.attributes.position.array.every(Number.isFinite))
        rig.dispose()
      }
      count++
    }
    if(canLayer(item)||item.group==="Layers"){
      const outer=asLayer(item)
      const worn=[tee,jeans,outer]
      for(const closure of ["open","half","closed"] as const){
        const body=mannequin(profile,section,worn,{closure},"#c78464","#473538",undefined,true)
        const layer=body.parts.find(s=>s.texture===outer.id&&s.bodice)!
        assert.equal(layer.cut!(0,195,40),closure!=="closed")
        assert.equal(layer.cut!(0,236,40),closure==="open")
        assert.equal(layer.cut!(0,170,-40),false)
        clasp++
      }
    }
  }
  assert.equal(results.size,types.length)
}
console.log(count,"top and outerwear patterns,",clasp,"closure cases. Cut distinction, measurement priority and fitted blanks passed.")
