import assert from "node:assert/strict"
import {combinedSamples as items} from "../app/catalog"
import {trialSave} from "../app/trial-save"
import {clothingSize,measuresFor} from "../app/sizing"
import {supportedTypes} from "../app/item-types"

let n=0
for(const kind of supportedTypes){
  const sample=items.find(p=>p.kind===kind)!
  const snapshot=JSON.stringify(sample)
  const piece={...sample,id:crypto.randomUUID(),photo:crypto.randomUUID(),sample:false}
  assert(!trialSave(sample,{chestCm:100},"knit"))
  assert(!trialSave(piece))
  assert(!trialSave({...piece,photo:undefined},undefined,"woven"))
  assert.equal(!!trialSave(piece,undefined,"knit"),clothingSize(piece))
  assert(!trialSave({...piece,fabricFamily:"knit"},undefined,"knit"))
  const dims=measuresFor(piece.group,piece.kind)
  for(const field of dims){
    n++
    const garment={[field]:92.62}
    const base={...piece,garment}
    const save=trialSave(base,{[field]:90})
    assert.deepEqual(save,{op:"saveTrial",id:piece.id,kind,photo:piece.photo,changes:[{field,from:92.62,to:90}]})
    assert(!trialSave(base,{[field]:92.62}))
    for(const v of [-1,0,401,10.999,NaN,Infinity])assert(!trialSave(base,{[field]:v}))
    assert.equal(garment[field],92.62)
  }
  assert.equal(JSON.stringify(sample),snapshot)
}
const shoe=items.find(p=>p.kind==="Sneakers")!
const pair=trialSave({...shoe,sample:false,garment:{widthCm:9.5}},{insoleCm:27,widthCm:10.25})
assert.deepEqual(pair?.changes,[{field:"insoleCm",from:null,to:27},{field:"widthCm",from:9.5,to:10.25}])
console.log("Reviewed edits for",supportedTypes.length,"types and",n,"fields. Samples, invalid fields, no-ops and shoe pairs covered.")
