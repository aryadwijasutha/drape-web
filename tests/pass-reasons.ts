import assert from "node:assert/strict"
import {samples, type Piece} from "../app/catalog"
import {asLayer,resolve} from "../app/closet"
import {applicableReasons} from "../app/reason-model"
import {learn,preferences,signature,type ClosetData} from "../app/advisor"
import {passReasons,type PassReason,type Vote} from "../app/personal"

const [shirt,khaki,shoe,oxford]=resolve(["olive","khaki","white","oxford"],samples)
const copy=(p:Piece,id:string,edits:Partial<Piece>={}):Piece=>({...p,id,...edits})
const jeans=copy(khaki,"new-jeans",{kind:"Jeans",color:"Blue"})
const slacks=copy(khaki,"slacks",{kind:"Dress trousers",color:"Black"})
const check=copy(jeans,"check",{pattern:"Checked"})
const clone=copy(khaki,"same")
const stock=samples.concat([jeans,slacks,check,clone])
const vote=(reason:PassReason|undefined,ps=[shirt,khaki,shoe]):Vote=>({reason,section:"Men",like:false,ids:ps.map(p=>p.id)})
const data=(...votes:Vote[]):ClosetData=>({calendar:[],favorites:[],wishes:[],votes,tastes:{}})
const model=(...votes:Vote[])=>learn(stock,data(...votes),"Men")
const basic=[shirt,khaki,shoe]
const newPair=[shirt,clone,shoe]
assert.equal(applicableReasons(basic,passReasons).length,4)
assert.equal(applicableReasons(basic.concat(asLayer(oxford)),passReasons).length,6)
assert(applicableReasons(basic,passReasons,"Too many layers").includes("Too many layers"))
for(const reason of passReasons){
  const v=vote(reason)
  const profile=model(v)
  for(const p of stock)assert.equal(profile.bias(p),0)
  assert(preferences(stock,data(v),"Men","Top picks").excluded?.has(signature(v.ids)))
  assert(!preferences(stock,data(v),"Women","Top picks").excluded?.has(signature(v.ids)))
  assert.equal(learn(stock,data(v),"Women").pair(newPair),0)
  assert.equal(model({...v,ids:[...v.ids,"removed"]}).pair(newPair),0)
}
assert(model(vote(undefined)).bias(shirt)<0)
assert(model({...vote(undefined),like:true}).bias(shirt)>0)
assert.equal(model(vote("Just this combination")).pair(newPair),0)
const clash=model(vote("Colors clash"))
assert.equal(clash.pair([shirt,jeans,shoe]),0)
assert(clash.pair(newPair)<0)
assert.equal(clash.pair(newPair),clash.pair([clone,shirt,shoe]))
assert.equal(model().pair(newPair),0)
const layer=model({...vote("Too many layers",basic.concat(oxford)),outerShirt:oxford.id})
assert(layer.pair(newPair.concat(asLayer(oxford)))<0)
assert.equal(layer.pair([oxford,clone,shoe]),0)
const prints=model(vote("Too many patterns",[oxford,check,shoe]))
assert(prints.pair([oxford,check])<0)
assert.equal(prints.pair([oxford,jeans]),0)
const formal=model(vote("Too formal")),casual=model(vote("Too casual"))
assert(formal.pair([shirt,jeans])>formal.pair([shirt,slacks]))
assert(casual.pair([shirt,jeans])<casual.pair([shirt,slacks]))
assert.equal(casual.pair([oxford,jeans]),0)
assert.equal(model(vote("Too formal"),vote("Too casual",[shirt,jeans])).pair([shirt,slacks]),0)
assert(model(...Array(100).fill(vote("Colors clash")),vote("Too casual")).pair(newPair)>=-10)
console.log("Pass effects scoped to outfits, color pairs, pattern counts, overshirts and formality. Opposing votes, old votes, missing pieces, undo and section isolation passed.")
