import assert from "node:assert/strict"
import {combinedSamples} from "../app/catalog"
import {switchWidths,parseCm,parseMeasure,isGirth,measuresFor,clothingSize,type SizeInput} from "../app/sizing"
import {supportedTypes} from "../app/item-types"
import {trialValue} from "../app/garment-study"
import {reviewQueue,type Row} from "../app/import-queue"

const tee=combinedSamples.find(p=>p.kind==="T-shirt")!
const source:SizeInput={chestCm:"104",waistCm:"93.5",hipsCm:"107.01",shouldersCm:"47",lengthCm:"77",sleeveCm:"20"}
const flat=switchWidths(source)!
assert.deepEqual(flat,{...source,chestCm:"52",waistCm:"46.75",hipsCm:"53.505",flatWidths:true})
assert.deepEqual(switchWidths(flat),source)
assert.deepEqual(parseCm(flat,"Tops",tee.kind),parseCm(source,"Tops",tee.kind))
assert.equal(trialValue(tee,"chestCm","52,5",true),105)
assert.equal(trialValue(tee,"shouldersCm","46",true),46)
for(const bad of ["-2","1.933","nan","2e2","200.01","0","1.2222"]){
  assert.equal(parseMeasure(bad,true),undefined)
  assert.equal(switchWidths({chestCm:bad,flatWidths:true}),undefined)
}
assert.equal(parseMeasure("200",true),400)
assert.equal(parseMeasure("52.005",true),104.01)
let total=0
for(let i=1;i<=40000;i++){
  const value=i/100
  const flat=switchWidths({waistCm:String(value)})!
  assert.equal(parseMeasure(flat.waistCm!,true),value)
  assert.equal(Number(switchWidths(flat)?.waistCm),value)
  total++
}
for(const kind of supportedTypes){
  const p=combinedSamples.find(p=>p.kind===kind)!
  const fields=measuresFor(p.group,p.kind)
  assert.equal(fields.some(isGirth),clothingSize(p))
  const entry:SizeInput={...Object.fromEntries(fields.map(k=>[k,"50"])),flatWidths:true}
  const {garment,errors}=parseCm(entry,p.group,p.kind)
  assert(!errors.length)
  for(const k of fields)assert.equal(garment?.[k],isGirth(k)?100:50)
  assert(!("flatWidths" in garment!))
}
const row=(cm:SizeInput)=>({item:{...tee,sample:false},cm,preview:{},file:{}} as Row)
const result=reviewQueue([row(flat),row({chestCm:"52"}),row({chestCm:"201",flatWidths:true})],[],"Men")
assert.equal(result[0].item.garment?.chestCm,104)
assert.equal(result[1].item.garment?.chestCm,52)
assert(!result[2].ready&&result[2].errors.includes("chestCm"))
console.log(total,"width round trips,",supportedTypes.length,"types, decimal commas and independent bulk rows passed.")
