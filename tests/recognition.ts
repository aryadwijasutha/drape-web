import assert from "node:assert/strict"
import {combinedSamples} from "../app/catalog"
import {namedType} from "../app/identify"
import {supportedTypes} from "../app/item-types"
import {evaluate} from "../scripts/check-recognition"

async function test(){
  for(const kind of supportedTypes)assert.equal(namedType(kind.replace(/\W+/g,"_")+".webp"),kind)
  for(const [name,kind] of Object.entries({
    "rok-panjang-abu":"Maxi skirt","kaos_olahraga":"Athletic top","jaket_angin":"Windbreaker","kemeja_flanel":"Overshirt",
    "celana-kulot":"Wide-leg trousers","topi_pantai":"Hat","tas_selempang":"Bag","gelang":"Other accessory",
    "celana_pendek_olahraga":"Athletic shorts","sepatu_hak_tinggi":"Heels","gamis":"Abaya","kemeja-lengan-pendek":"Camp shirt"
  }))assert.equal(namedType("https://shop.example/jeans/"+name+".webp?ref=skirt"),kind)
  const {all,byView,byType,failures}=await evaluate()
  console.log("Reprocessed reference photos",all,failures)
  assert.equal(all.total,7*combinedSamples.length)
  assert.equal(byView.upright.exact,combinedSamples.length)
  assert.deepEqual(Object.keys(byType),supportedTypes)
  for(const [kind,n] of Object.entries(byType)){
    assert(n.total>=7&&n.exact>=n.total*.55,kind+" recognition")
    assert(n.shortlist>=n.total*.8,kind+" suggestions")
  }
  assert(all.exact>=.90*all.total)
  assert(all.shortlist>=.975*all.total)
  assert(all.wrongGroup<=7)
}
void test()
