import {strict as assert} from "node:assert"
import {sections,samples,groups,type Piece} from "../app/catalog"
import {defaults,dimensions} from "../app/closet"
import {clothing,ease} from "../app/fit"
import {parseCm,brandAverage,measuresFor,chartFor,differences,sizeLabel,sizeText} from "../app/sizing"

assert.deepEqual(parseCm({chestCm:"112",shouldersCm:"46,5",lengthCm:""}, "Tops","T-shirt"),{garment:{chestCm:112,shouldersCm:46.5},errors:[]})
assert.equal(parseCm({chestCm:"112",waistCm:"80"}, "Shoes","Sneakers").garment,undefined)
for(const invalid of ["0","-5","NaN","401","10.333","1e2","2,3.4"]){
  assert.deepEqual(parseCm({waistCm:invalid},"Bottoms","Jeans").errors,["waistCm"])
}
assert.equal(sizeLabel(" xl "),"XL")
assert.equal(sizeLabel("W32 L30"),"W32 L30")
assert.equal(sizeText({brand:"A",size:"EU 42"}),"A · EU 42")
assert.equal(sizeText({garment:{lengthCm:72}}),"Length 72 cm")
assert.equal(sizeText(samples[0]),"")
assert.ok(!measuresFor("Bottoms","Pencil skirt").includes("inseamCm"))
assert.ok(measuresFor("One-pieces","Jumpsuit").includes("inseamCm"))

const one:Piece={...samples[0],sample:false,id:"a",brand:"H&M",size:"M",garment:{chestCm:112,lengthCm:75}}
const two:Piece={...one,id:"b",brand:" h&m ",size:"m",garment:{chestCm:116}}
const pieces:Piece[]=[one,two,{...one,sample:true},{...one,kind:"T-shirt"},{...one,section:"Women"},{...one,size:"XL"},{...one,brand:"Nike"}]
assert.deepEqual(brandAverage(pieces,one),[{field:"chestCm",mean:114,count:2}])
assert.deepEqual(brandAverage([one],one),[])
assert.deepEqual(brandAverage(pieces,{...one,brand:undefined}),[])
assert.deepEqual(brandAverage(pieces,{...one,size:undefined}),[])
const body={heightCm:170,weightKg:90,chestCm:106,waistCm:96}
assert.deepEqual(differences(one.garment,body),[{field:"chestCm",delta:6}])
assert.deepEqual(differences({waistCm:92},body),[{field:"waistCm",delta:-4}])
assert.deepEqual(differences(one.garment,{heightCm:170,weightKg:90}),[])
for(const brand of ["H&M","Nike"])for(const section of sections)for(const g of groups){
  const guide=chartFor(brand,section,g)
  if(g==="Accessories"||g==="Shoes"||g==="One-pieces"&&(brand==="Nike"||section==="Men")){
    assert.equal(guide,undefined)
    continue
  }
  assert.ok(guide)
  assert.ok(guide.rows.length>=6)
  for(const row of guide.rows){
    assert.ok(row.ranges.every(r=>r.min<r.max&&!r.text.includes("NaN")))
    assert.equal(row.ranges.length,guide.fields.length)
  }
}
assert.equal(chartFor("Other","Women","Tops"),undefined)
assert.equal(chartFor("H&M","Men","Tops")?.rows.find(r=>r.label==="M")?.ranges[0].text,"94–102")
assert.equal(chartFor("Nike","Men","Tops")?.rows.find(r=>r.label==="M")?.ranges[0].text,"91.4–96.5")
assert.equal(chartFor("H&M","Women","Bottoms")?.rows.find(r=>r.label==="L")?.ranges[0].text,"82.5–93")
for(const section of sections){
  const shape=dimensions({...defaults(section),measurements:body},section==="Women")
  const old=dimensions(defaults(section),section==="Women")
  // A profile without tape measurements falls back to drawing units.
  // A label-only garment must still respect the original cut.
  assert.equal(clothing({...one,garment:undefined},old,[one]).pad,ease(one))
  assert.equal(clothing(one,old,[one]).pad,(112-(section==="Women"?90:98))*.74)
  assert.ok(clothing(one,old,[one]).pad<clothing(two,old,[two]).pad)
  assert.equal(old.body,undefined)
  const chartFit=clothing({...one,garment:undefined},shape,[one])
  assert.ok(chartFit.pad<ease(one),"Body chart compares M to a larger reference")
  assert.equal(clothing({...one,brand:undefined,garment:undefined},shape,[one]).pad,ease(one))
  assert.ok(clothing(one,shape,[one]).under<clothing(two,shape,[two]).under)
  for(const p of [one,samples[1],samples.find(p=>p.id==="outer")!]){
    const fit=(n:number)=>clothing({...p,garment:{waistCm:n,chestCm:n}},shape,[p])
    assert.ok(fit(97).waist<fit(125).waist)
    assert.ok(fit(400).panels.every(v=>!/(NaN|Infinity|undefined)/.test(v.d)))
  }
}
console.log("Verified item dimensions, decimal validation, label handling, brand averages and ranges, and preview sizing.")

import {fitBasis,labelFit} from "../app/sizing"
import {fitReport} from "../app/personal"
import {mannequin} from "../app/turn"
const ref={...defaults("Men"),usualTop:"M",usualBottom:"L",measurements:body}
for(const item of [samples[0],samples[1],samples.find(p=>p.id==="outer")!]){
  const fit=(size:string,garment?:Piece["garment"])=>{
    const p={...item,size,garment}
    return clothing(p,dimensions(ref,false),[p])
  }
  assert(fit("S").pad<fit("M").pad)
  assert(fit("M").pad<fit("XL").pad)
  assert.equal(fit("L",{waistCm:105,chestCm:117}).pad,fit("XXS",{waistCm:105,chestCm:117}).pad)
  if(item.group==="Bottoms")assert.ok(fit("W30").pad<fit("").pad)
  else assert.equal(fit("W30").pad,fit("").pad)
  assert(fit("XL").panels.every(p=>!/(NaN|Infinity|undefined)/.test(p.d)))
  const shell=(size:string)=>mannequin(ref,"Men",[{...item,size}],{},"#d99a6e","#25242a").parts.find(x=>x.texture===item.id)!.rings
  assert.notDeepEqual(shell("S"),shell("XL"))
}
assert.equal(labelFit({...samples[0],size:"L"},ref)?.steps,1)
assert.equal(labelFit({...samples[1],size:"L"},ref)?.steps,0)
assert.equal(labelFit({...samples[2],size:"L"},ref),undefined)
assert.equal(labelFit({...samples[0],size:"2XL"},ref)?.steps,3)
assert.equal(labelFit({...samples[0],size:"M"},{})?.assumed,true)
assert.equal(fitReport({...samples[0],size:"L"},undefined,ref)?.title,"Roomier than usual")
assert.match(fitBasis({...samples[0],size:"S",garment:{chestCm:112}},ref,body),/\+6 cm/)
assert.match(fitBasis({...samples[0],size:"S"},ref,body),/Closer than usual/)
assert.match(fitBasis({...samples[2],size:"EU 42"},ref,body),/reference/)
console.log("Usual labels, separate references, measured overrides and 3D outlines passed")
