import assert from "node:assert/strict"
import {combinedSamples,type Piece} from "../app/catalog"
import {wardrobeReferences,referenceInputs} from "../app/wardrobe-reference"
import {trialValue} from "../app/garment-study"
import {tryPiece} from "../app/try-on"

const top=combinedSamples.find(p=>p.kind==="Dress shirt")!
const garment={chestCm:106,waistCm:96,sleeveCm:59}
const chosen:Piece={...top,id:"target",brand:"My shirts",section:"Men",sample:false,garment}
const make=(id:string,patch:Partial<Piece>={}):Piece=>({...chosen,name:id,id,brand:"Other",...patch})
const items=[chosen,make("label",{garment:undefined,size:"L"}),make("other",{kind:"T-shirt"}),
  make("other section",{section:"Women"}),make("sample",{sample:true}),make("bad",{garment:{chestCm:NaN}}),
  make("only length",{garment:{lengthCm:70}}),make("out of range",{garment:{chestCm:410}}),
  make("plain"),make("favorite"),make("same brand",{brand:" MY   SHIRTS "}),
  make("comfortable",{fitNote:"Just right",garment:{chestCm:103.01,waistCm:102}}),
  make("in laundry",{inLaundry:true}),make("also favorite",{fitNote:"Just right"})]
const stars=["favorite","also favorite","other section"]
const original=JSON.stringify(items)
const pick=wardrobeReferences(chosen,"chestCm",items,stars)
assert.deepEqual(pick.map(p=>p.name),["also favorite","comfortable","favorite","same brand","in laundry","plain"])
assert.match(pick[0].label,/Just right · Favorite/)
assert.deepEqual(wardrobeReferences(chosen,"lengthCm",items,stars).map(p=>p.id),["only length"])
assert.deepEqual(wardrobeReferences(chosen,"chestCm",[],stars),[])
assert.deepEqual(wardrobeReferences(chosen,"hipsCm",items,stars),[])
for(const flat of [false,true]){
  const [v,keep]=referenceInputs(pick[1].cm,"80,5",flat)
  assert.equal(keep,"80,5")
  const cm=trialValue(chosen,"chestCm",v,flat)
  assert.equal(cm,103.01)
  assert.deepEqual(tryPiece(chosen,{chestCm:cm}).garment,{...garment,chestCm:103.01})
}
assert.equal(JSON.stringify(items),original)
console.log("Wardrobe references passed measured values, filters, fit priority, favorites, brand, decimal conversion and mutation checks.")
