import assert from "node:assert/strict"
import {combinedSamples,sections} from "../app/catalog"
import {drawingScale} from "../app/drawing-scale"
import {defaults,dimensions} from "../app/closet"
import {clothing} from "../app/fit"
import {clothingSize,fitBasis} from "../app/sizing"
import {estimate} from "../app/measure"
import {study} from "../app/size-study"
import {difference} from "../app/try-on"
import {supportedTypes} from "../app/item-types"

let count=0,checks=0,fewest=Infinity
const items=supportedTypes.map(k=>combinedSamples.find(p=>p.kind===k)!).filter(clothingSize)
for(const section of sections){
  const start=defaults(section),woman=section==="Women"
  const actual={heightCm:170,weightKg:90,chestCm:105.5,waistCm:96,hipsCm:102,shouldersCm:44.5}
  const known=dimensions({...start,...estimate(actual,section)},woman)
  const {weightKg,...saved}=actual
  assert.deepEqual(drawingScale(known),saved)
  const partial={...start,...estimate({heightCm:170,weightKg},section)}
  for(const profile of [start,partial]){
    const copy=JSON.stringify(profile)
    const shape=dimensions(profile,woman),scale=drawingScale(shape)
    for(const item of items){
      const lower=item.group==="Bottoms",key=lower?"waistCm":"chestCm"
      const at=(offset:number)=>({...item,garment:{[key]:scale[key]+offset}})
      const small=at(1),large=at(22)
      const a=clothing(small,shape,[small]),b=clothing(large,shape,[large])
      assert(a.pad<b.pad,item.kind+" ignored a width")
      assert.match(fitBasis(small,profile,profile.measurements),/drawing reference/)
      if(a.pants){
        for(const label of ["lengthCm","inseamCm"]){
          const lo=label==="lengthCm"?(a.short?a.one?.44:.22:a.one?.75:.53):(a.short?.07:.39)
          const hem=(cm:number)=>clothing({...item,size:"W32 L32",garment:{[label]:cm}},shape,[item]).hem
          assert(hem(lo*scale.heightCm)<hem((lo+.10)*scale.heightCm),item.kind+" ignored "+label)
        }
        const both=(lengthCm:number)=>clothing({...item,garment:{lengthCm,inseamCm:a.short?16:73}},shape,[item]).hem
        assert.equal(both(74),both(116))
      }
      const draw=(item:typeof small)=>study(item,"",[item],profile,section,{},false,"#c48354","#322525")
      const delta=difference(draw(small),draw(large)),changed=delta.added+delta.removed
      fewest=Math.min(fewest,changed)
      if(changed<25)console.log(section,profile.measurements?.heightCm,item.kind,changed)
      count++
      checks+=a.pants?4:1
    }
    assert.equal(copy,JSON.stringify(profile))
  }
}
assert(fewest>=25,"Every width comparison should affect the visible garment")
console.log(items.length,"clothing types,",count,"width pairs,",checks,"pattern checks, smallest coverage change",fewest,"pixels.")
