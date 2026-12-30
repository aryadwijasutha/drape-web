import {strict as assert} from "node:assert"
import {all,samples,women} from "../app/catalog"
import {rank,versatility} from "../app/style"
import {dayKey,validDay,wearInfo,fitReport,rupiah,type Entry} from "../app/personal"

const ids=["olive","white","khaki","shades"]
for(let n=1;n<=4;n++)for(let round=0;round<4;round++){
  const locks=ids.slice(0,n)
  const res=rank(samples,all,locks,[],round,{styles:["Sporty"],favorites:["watch"]})
  assert.ok(res.total>=res.looks.length&&res.looks.length>0)
  assert.ok(res.looks.every(l=>locks.every(id=>l.ids.includes(id))&&l.score>=77))
  assert.ok(!locks.some(id=>res.partners.includes(id)))
  assert.equal(new Set(res.partners).size,res.partners.length)
}
const blocked=samples.map(p=>p.id==="khaki"?{...p,unavailable:true}:p)
assert.equal(rank(blocked,all,ids,[],0).looks.length,0)
assert.equal(rank(samples,all,["white","loafer"],[],0).total,0)
const dress=women.find(p=>p.group==="One-pieces")!
assert.equal(rank(women,all,[dress.id,women.find(p=>p.group==="Bottoms")!.id],[],0).total,0)
const regular=rank(samples,all,[],[],0)
assert.notDeepEqual(rank(samples,all,[],[],0,{styles:["Sporty"]}).looks,regular.looks)
const twin={...samples[0],id:"twin"}
assert.equal(rank([...samples.slice(0,2),twin],all,[],[],0,{favorites:["twin"]}).looks[0].ids[0],"twin")
for(const stock of [samples,women]){
  const result=versatility(stock)
  for(const [id,partners] of result){
    assert.deepEqual(versatility(stock,id).get(id),partners)
    for(const other of partners)if(id<other)assert.ok(rank(stock,all,[id,other],[],0).total>0)
  }
}
const pairs=versatility([...samples.slice(0,3),...women,{...twin,id:"off",unavailable:true}])
assert.ok(["white","khaki","wide"].every(id=>pairs.get("olive")?.has(id)))
assert.ok(!pairs.get("olive")?.has("rose")&&!pairs.get("olive")?.has("little"))
assert.equal(pairs.get("off")?.size,0)
for(const [id,matches] of pairs)for(const other of matches)assert.ok(pairs.get(other)?.has(id))
assert.equal(dayKey(new Date(2028,1,29)),"2028-02-29")
assert.ok(validDay("2028-02-29"))
for(const day of ["2026-02-29","2025-01-32","2026-99-20","2026-1-1",""])assert.ok(!validDay(day))
const top={...samples[0],price:600000}
const entry:Entry={id:"a",title:"Day",day:"2026-02-20",worn:true,ids,section:"Men",view:"Illustrated",layout:{}}
const events:Entry[]=[entry,{...entry,day:"2026-03-01"},{...entry,worn:false},{...entry,section:"Women"},{...entry,day:"2027-01-02"}]
assert.deepEqual(wearInfo(top,events,"2026-12-20"),{count:3,last:"2026-03-01",cost:200000})
assert.equal(wearInfo(top,events,"2026-01-01").cost,undefined)
assert.equal(rupiah(300000),"Rp300.000")
const body={heightCm:170,weightKg:90,chestCm:106,waistCm:96}
assert.equal(fitReport(top,body),undefined)
for(const [chestCm,text] of [[100,"May be tight"],[108,"Close fit"],[115,"Likely comfortable"],[129,"Roomy"]] as const){
 const result=fitReport({...top,garment:{chestCm}},body)
 assert.ok(result?.title.startsWith(text))
 assert.equal(result?.caution,chestCm<106)
}
assert.equal(fitReport({...top,size:"M",brand:"H&M"},body)?.caution,true)
console.log("Personalization, calendar, wardrobe insights and fit checks passed")
