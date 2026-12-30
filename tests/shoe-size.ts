import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {catalogSamples,kinds,sections} from "../app/catalog"
import {defaults} from "../app/closet"
import {readForm} from "../app/sculpt"
import {study} from "../app/size-study"
import {tryPiece,difference} from "../app/try-on"
import {shoeLabel,shoeFit,gradeRing,type ShoeTrial} from "../app/shoe-size"
import {fitBasis} from "../app/sizing"

const measurements={heightCm:170,weightKg:90,footLengthCm:26.5,footWidthCm:10.2}
const pair={...catalogSamples.find(p=>p.group==="Shoes")!,size:"EU 42",garment:{insoleCm:26.5,widthCm:10.2}}
assert.equal(shoeLabel({insoleCm:26.5}),"26.5 cm long")
assert.equal(shoeLabel({widthCm:10.5}),"10.5 cm wide")
assert.equal(shoeLabel({insoleCm:26,widthCm:10}),"26 × 10 cm")
const current=shoeFit(pair.garment,measurements)
assert.equal(current.long,1)
assert.equal(current.wide,1)
const large=shoeFit({insoleCm:28,widthCm:10.7},measurements)
assert.match(large.note,/\+1.5 cm vs your foot/)
assert.match(large.note,/\+0.5 cm vs your foot/)
assert.equal(shoeFit({insoleCm:26},measurements).wide,1)
assert.equal(shoeFit({widthCm:9},measurements).long,1)
assert.equal(shoeFit({insoleCm:40,widthCm:8},measurements).capped,true)
assert.match(fitBasis({...pair,garment:undefined}),/reference/)
assert.equal(tryPiece(pair,"XL"),pair)
assert.deepEqual(tryPiece(pair,{insoleCm:27}).garment,{insoleCm:27,widthCm:10.2})
assert.deepEqual(gradeRing([555,29,0,13,18],1,large),[555,29,0,13,18])

async function check(){
  const full=await readForm(new Uint8Array(readFileSync("public/model/form-02.glb")).buffer)
  let n=0,least=Infinity
  for(const section of sections)for(const form of [full,undefined])for(const kind of Object.keys(kinds.Shoes)){
    const profile={...defaults(section),measurements},item={...pair,kind}
    const copy=JSON.stringify({profile,item})
    for(const side of [true,false]){
      const render=(v:ShoeTrial)=>study(item,v,[item],profile,section,{},side,"#ba8669","#342822",form)
      const first=render(side?{insoleCm:25}:{widthCm:9.4})
      const next=render(side?{insoleCm:29}:{widthCm:11.6})
      const delta=difference(first,next)
      const name=[kind,section,form?"detail":"basic",side?"side":"front"].join(" ")
      assert.ok(delta.added>50,name+" changed "+delta.added)
      least=Math.min(least,delta.added)
      for(const view of [first,next]){
        const {mask,width,height}=view
        for(let y=0;y<height;y++)assert.ok(!mask[width*y]&&!mask[width*y+width-1],name+" at the edge")
        assert.ok(!mask.slice(-width).some(x=>x),name+" below frame")
      }
      n++
    }
    assert.equal(copy,JSON.stringify({profile,item}))
  }
  console.log(n,"shoe dimension comparisons across both renderers and avatars, at least",least,"new pixels each.")
}
check().catch(e=>{console.error(e);process.exitCode=1})
