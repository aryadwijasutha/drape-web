import {strict as assert} from "node:assert"
import {samples} from "../app/catalog"
import {confirmedDays,usage,wearInfo,type Entry} from "../app/personal"
import {neglected} from "../app/advisor"

const coat={...samples[0],id:"coat",price:480000}
const plain={...samples[1],id:"plain",price:undefined}
const free={...plain,price:0}
const today="2024-03-01"
const morning:Entry={id:"am",day:"2024-02-29",worn:true,ids:["coat","plain"],section:"Men",title:"Morning",view:"Illustrated",layout:{}}
const night:Entry={...morning,id:"pm",ids:["coat","coat"],tripId:"travel",section:"Women"}
const second:Entry={...morning,id:"next",day:today,ids:["coat"]}
const ignored=[{...morning,worn:false,day:"2024-02-28"},{...morning,day:"2023-02-29"},{...morning,day:"2024-03-02"}]
const calendar=[second,...ignored,morning,night]
const copy=structuredClone(calendar)
const days=confirmedDays(calendar,today)
assert.deepEqual([...days.get("coat")!],[[today,1],[morning.day,2]])
assert.deepEqual(usage(coat,days),{count:2,last:today,cost:240000})
assert.deepEqual(usage(plain,days),{count:1,last:morning.day,cost:undefined})
assert.equal(usage(free,days).cost,0)
assert.deepEqual(wearInfo(coat,ignored,today),{count:0,last:undefined,cost:undefined})
assert.deepEqual(wearInfo(coat,[morning,second],today),usage(coat,days))
assert.deepEqual(wearInfo(coat,[night,second],today),usage(coat,days))
assert.deepEqual(wearInfo(coat,[second],today),{count:1,last:today,cost:480000})
assert.equal(confirmedDays(calendar,morning.day).get("coat")?.size,1)
assert.deepEqual(calendar,copy)
assert.equal(neglected([coat],{calendar:[morning,night],tastes:{},favorites:[]})[0].count,1)

// Compare an indexed calendar to independent per-item scans with repeat days.
const stock=Array.from({length:200},(_,i)=>({...coat,id:"p"+i}))
const big=Array.from({length:3000},(_,i)=>({...morning,id:"outfit"+i,
  day:new Date(Date.UTC(2023,0,1+Math.floor(i/10))).toISOString().slice(0,10),
  ids:Array.from({length:5},(_,j)=>stock[(i+7*j)%stock.length].id),worn:i%6!==0}))
const index=confirmedDays(big,today)
for(const item of stock){
  const expected=[...new Set(big.filter(e=>e.worn&&e.ids.includes(item.id)).map(e=>e.day))].sort()
  assert.deepEqual(usage(item,index),{count:expected.length,last:expected.at(-1),cost:item.price/expected.length})
}
console.log("Wear days passed. 3,000 outfits, 200 pieces, repeats, trip days, calendar removals, invalid dates and prices checked.")
