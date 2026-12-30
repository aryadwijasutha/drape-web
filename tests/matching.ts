import { strict as assert } from "node:assert"
import { all, samples, occasions, keyOf, typeScore, kinds, women, validOutfit, sectionOf, type Piece } from "../app/catalog"
import { rank,restore } from "../app/style"

for (const group of Object.values(kinds)) {
  for(const mask of Object.values(group)) assert.match(mask,/^[0-5]{8}$/)
}
let checks=0
assert.equal(sectionOf(samples[0]),"Men")
assert.equal(new Set([...samples,...women].map(p=>p.id)).size,samples.length+women.length)
for(const wardrobe of [samples,women])for (const o of [all,...occasions] as const) {
  for(const pin of ["",...wardrobe.map(x=>x.id)]) {
    for(const round of [0,1,2]){
      const {looks}=rank(wardrobe,o,pin,[],round)
      assert(looks.length<=3)
      if(!pin)assert(looks.length>0)
      assert.equal(looks.length,new Set(looks.map(keyOf)).size)
      for(const l of looks) {
        assert(l.score>=77 && l.score<=100)
        assert(o===all||o===l.occasion)
        if(pin)assert(l.ids.includes(pin))
        assert(validOutfit(l.pieces))
        assert(l.pieces.every(p=>sectionOf(p)===sectionOf(wardrobe[0])))
        assert(!restore(l,wardrobe===women?samples:women))
        assert(l.pieces.every(p=>typeScore(p,l.occasion)>=3))
        assert.equal(restore(l,wardrobe)?.score,l.score)
        assert.equal(restore(l,wardrobe)?.title,l.title)
        assert.equal(restore(l,wardrobe.filter(x=>x!==l.pieces[0])),undefined)
        checks++
      }
    }
  }
}
const test=(items:Piece[])=>rank(items,all,"",[],0).looks
const small=samples.slice(0,2)
const dress=women.find(p=>p.kind==="Midi dress")!
const heels=women.find(p=>p.kind==="Heels")!
assert(test([dress,heels]).length===1)
assert(test([dress,women.find(p=>p.kind==="Handbag")!]).length===1)
assert(test([dress,women.find(p=>p.kind==="Blazer")!]).length===1)
assert(!test([dress]).length)
assert(test([dress,samples[0],samples[2]]).every(l=>l.pieces.includes(dress)&&!l.pieces.includes(samples[0])))
assert.equal(test([samples[0],women[1]]).length,1)
assert.equal(test([]).length,0)
assert.equal(test(small).length,1)
assert.equal(test([small[0],{...small[1],unavailable:true}]).length,0)
assert.equal(test([{...small[0],color:"Purple"},{...small[1],color:"Yellow"}]).length,0)
assert(test(samples).every(l=>l.ids.length>=3))
assert.equal(new Set(test(samples).map(l=>l.ids[0])).size,3)
assert.equal(new Set(test(samples).map(l=>l.ids[1])).size,3)
console.log("Checked",checks,"ranked looks, plus missing, clashing, paused and duplicate items.")
