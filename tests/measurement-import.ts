import assert from "node:assert/strict"
import {readMeasurements,fillMeasurements,undoMeasurements} from "../app/measurement-import"
import {dimensionsCm,measuresFor,parseCm,switchWidths,type Dimension,type SizeInput} from "../app/sizing"
import {combinedSamples} from "../app/catalog"
import {supportedTypes} from "../app/item-types"

const tee=combinedSamples.find(p=>p.kind==="T-shirt")!
const jeans=combinedSamples.find(p=>p.kind==="Jeans")??combinedSamples.find(p=>p.group==="Bottoms"&&!/skirt/i.test(p.kind))!
const everything=new Set(Object.keys(dimensionsCm) as Dimension[])
function paste(text:string,raw:SizeInput={}){
  return fillMeasurements(text,tee,raw,everything)
}
const source="LD 104, PB 71,5 cm\nBahu 45 | Sleeve length 8 in"
assert.deepEqual(paste(source).next,{chestCm:"104",lengthCm:"71.5",shouldersCm:"45",sleeveCm:"20.32"})
const half=paste(source,{flatWidths:true})
assert.equal(half.next.chestCm,"52")
assert.equal(paste("Chest 52",{flatWidths:true}).next.chestCm,"52")
assert.equal(paste("chest width 52").next.chestCm,"104")
assert.equal(paste("Pit-to-pit 20.5″").next.chestCm,"104.14")
assert.equal(paste("Length 27 in.").next.lengthCm,"68.58")
const other=fillMeasurements("Lingkar pinggang 82 cm; hip width 19.5 inches; inseam 30\"; panjang celana 99",jeans,{},everything)
assert.deepEqual(other.next,{waistCm:"82",hipsCm:"99.06",inseamCm:"76.2",lengthCm:"99"})
for(const line of ["LD -60","Length -2","Chest 86–96","Length 5.123","length 200 in","L 40 45 50","W32 L30","PB 99 mm","LD 18 kg","LD 0","Inseam 20","LD "+" ".repeat(1400)+"80","Chest 100-102 cm"]){
  assert.deepEqual(paste(line).next,{},line)
}
const conflict=readMeasurements("LD 100, chest width 55, PB 70, PB 70",tee,{})
assert.deepEqual(conflict.conflicts,["chestCm"])
assert.equal(conflict.values.length,1)
const protectedInput={chestCm:"107",sleeveCm:"?"}
const result=paste(source,protectedInput)
assert.equal(result.next.chestCm,"107")
assert.equal(result.next.sleeveCm,"?")
assert.equal(result.filled.length,2)
assert.deepEqual(undoMeasurements(result.next,result.filled),protectedInput)
assert.deepEqual(fillMeasurements(source,tee,{},new Set(["lengthCm"])).next,{lengthCm:"71.5"})
assert.deepEqual(undoMeasurements({...switchWidths(half.next)!,lengthCm:"72"},half.filled),{lengthCm:"72"})
let count=0
for(const kind of supportedTypes){
  const p=combinedSamples.find(x=>x.kind===kind)!
  const keys=measuresFor(p.group,kind)
  for(const flat of [false,true]){
    const line=keys.map(k=>dimensionsCm[k]+" 40.5 cm").join(" | ")
    const reading=fillMeasurements(line,p,flat?{flatWidths:true}:{},everything)
    assert.equal(reading.filled.length,keys.length,kind+" "+line)
    const {garment,errors}=parseCm(reading.next,p.group,p.kind)
    assert(!errors.length)
    for(const v of reading.filled)assert.equal(garment?.[v.key],v.cm)
    count++
  }
}
console.log("Measurement paste verified on",count,"type and width combinations, units, decimal commas, conflicts and undo.")
