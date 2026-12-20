import {strict as assert} from "node:assert"
import {samples,women,kinds,sections,groupOf,type Piece} from "../app/catalog"
import {defaults,dimensions,type Styling} from "../app/closet"
import {estimate} from "../app/measure"
import {clothing,styleOptions} from "../app/fit"
import {inventory} from "../app/inventory"

const mine:Piece[]=[
  {...samples[0],sample:false,id:"shirt"},
  {...samples[0],sample:false,id:"extra",unavailable:true},
  {...women[0],sample:false,id:"third"}
]
const stock=[...mine,...samples,...women]
assert.equal(inventory([], "Both").count,0)
assert.equal(inventory(stock,"Men").count,2)
assert.equal(inventory(stock,"Women").count,1)
const all=inventory(stock,"Both")
assert.deepEqual([all.count,all.ready,all.paused],[3,2,1])
assert.equal(inventory(stock,"Both",true).count,samples.length+women.length)
assert.equal(all.categories.reduce((sum,v)=>sum+v.count,0),3)
assert.equal(all.shades.reduce((sum,v)=>sum+v.count,0),3)
assert.equal(inventory(stock,"Men").categories.find(x=>x.group==="Tops")?.types,1)
assert.equal(inventory(stock,"Men").shades[0].count,2)

function item(kind:string):Piece {
  return {id:kind,name:kind,kind,group:groupOf(kind),pattern:"Solid",color:"Blue",fit:"Regular"}
}
const shirt=item("Dress shirt"),pants=item("Jeans"),belt=item("Belt")
const topLook=[shirt,pants]
assert.equal(styleOptions([shirt],{tuck:"in"}).canTuck,false)
assert.equal(styleOptions([item("Crop top"),pants]).canTuck,false)
assert.equal(styleOptions([...topLook,belt]).tuck,"in")
assert.equal(styleOptions([...topLook,belt],{tuck:"out"}).tuck,"out")
assert.equal(styleOptions([...topLook,item("Jacket")],{sleeves:"rolled"}).rolled,false)

let checks=0
for(const section of sections){
  const input={heightCm:170,weightKg:90}
  const shape=(m:Parameters<typeof estimate>[0],styling:Styling={})=>
    dimensions({...defaults(section),...estimate(m,section)},section==="Women",styling)
  assert.ok(shape(input).scale<shape({...input,heightCm:182}).scale)
  assert.ok(shape(input).waist>shape({...input,weightKg:55}).waist)
  for(const [key,prop,lo,hi] of [
    ["waistCm","waist",80,106],["chestCm","chest",93,113],
    ["shouldersCm","shoulder",39,49],["hipsCm","hip",89,108]
  ] as const){
    assert.ok(shape({...input,[key]:lo})[prop]<shape({...input,[key]:hi})[prop],key)
  }
  for(const m of [input,{heightCm:160,weightKg:50},{heightCm:190,weightKg:99},
    {...input,shouldersCm:46,chestCm:106,waistCm:96,hipsCm:105}]){
    const top=(styling:Styling)=>clothing(shirt,shape(m,styling),topLook)
    assert.ok(top({tuck:"in"}).hem<top({tuck:"out"}).hem)
    assert.ok(top({sleeves:"rolled"}).cuff<top({sleeves:"down"}).cuff)
    const hems=(["out","front","in"] as const).map(tuck=>top({tuck}).panels.find(v=>v.region==="torso")?.d)
    assert.ok(hems.every(Boolean))
    assert.equal(new Set(hems).size,3)
    for(const kind of Object.keys(kinds.Layers)){
      const layer=item(kind)
      const worn=[...topLook,layer]
      const cuts=(["open","half","closed"] as const).map(closure=>clothing(layer,shape(m,{closure}),worn))
      assert.equal(new Set(cuts.map(c=>c.panels.find(v=>v.region==="jacket")?.d)).size,3)
      for(const c of cuts){
        assert.equal(c.zip,["Denim jacket","Windbreaker","Jacket"].includes(kind))
        assert.equal(c.panels.filter(v=>v.region==="jacket").length,2)
        assert.ok(c.panels.every(v=>!/(NaN|Infinity|undefined)/.test(v.d)))
        checks++
      }
    }
  }
}
console.log("Inventory, body measurements, tucks, cuffs and "+checks+" jacket closure cases passed.")
