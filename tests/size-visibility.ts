import {strict as assert} from "node:assert"
import {catalogSamples,sections} from "../app/catalog"
import {mannequin} from "../app/turn"
import {buildRig} from "../app/rig"
import {defaults,dimensions} from "../app/closet"
import {raster} from "../app/renderer"
import {clothing} from "../app/fit"
import {jeansSize} from "../app/sizing"
const w=240,h=440,render=raster(w,h)
const pieces=["rust","denim","white"].map(id=>catalogSamples.find(p=>p.id===id)!)
for(const section of sections){
  const profile=defaults(section)
  for(const [index,piece] of pieces.slice(0,2).entries()){
    const views=["S","M","XL","XXL"].map(size=>{
      const items=pieces.map(p=>p===piece?{...piece,size}:p)
      const body=mannequin(profile,section,items,{},"#ce8860","#292420")
      const model=buildRig(body,new Map(),true,undefined,"performance")
      const img=new Uint8ClampedArray(w*h*4)
      model.pose(0,0,0)
      render(model,img,0,body.scale,false)
      model.dispose()
      const count=(y:number)=>Array.from({length:w},(_,x)=>img[(w*y+x)*4+3]>0).filter(Boolean).length
      return {size,n:count(index?330:117),img}
    })
    for(let i=1;i<views.length;i++){
      const a=views[i-1],b=views[i]
      const changed=b.img.filter((v,j)=>j%4===3&&v!==a.img[j]).length
      assert.ok(changed>160,"Silhouette must visibly change for "+piece.name+" "+b.size+" · "+changed)
    }
    assert.ok(views[2].n>=views[0].n+6)
    console.log(section,piece.name,views.map(v=>v.size+"="+v.n+"px").join(" "))
  }
}
const [shirt,pants]=pieces
const prof={...defaults("Men"),measurements:{heightCm:170,weightKg:90,shouldersCm:45,chestCm:105,waistCm:96}}
const shape=dimensions(prof,false)
assert.equal(jeansSize({...pants,size:"W34 L30"})?.waist,34*2.54)
assert.ok(clothing({...pants,size:"W34 L30"},shape,[pants]).hem<clothing({...pants,size:"W34 L34"},shape,[pants]).hem)
assert.ok(clothing({...shirt,garment:{shouldersCm:42}},shape,[shirt]).shoulder<clothing({...shirt,garment:{shouldersCm:48}},shape,[shirt]).shoulder)
for(const p of [shirt,pants]){
  const measured=(size:string)=>clothing({...p,size,garment:{waistCm:100,chestCm:110}},shape,[p])
  assert.deepEqual(measured("S").panels,measured("XL").panels)
}
