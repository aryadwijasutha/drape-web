import assert from "node:assert/strict"
import {all,combinedSamples as items,type Focus,type Piece,typeScore,occasions} from "../app/catalog"
import {validSelection,resolve} from "../app/closet"
import {signature,weatherFit} from "../app/advisor"
import {rank} from "../app/style"
import {suggest,type RequestLook} from "../app/complete"
const stock=(keys:string)=>{
  const ids=keys.split(" "),ps=resolve(ids,items)
  assert.equal(ids.length,ps.length,keys)
  return ps
}
function job(keys:string,goal:Focus=all,pool=items):RequestLook{
  const chosen=stock(keys)
  return {chosen,pins:chosen.map(p=>p.id),pool,goal,section:"Men",saved:[],data:{favorites:[],calendar:[],votes:[],wishes:[],tastes:{}},shuffle:false,retry:false}
}
const sig=(ps:Piece[])=>signature(ps.map(p=>p.id))
let n=0
for(const [index,keys] of ["gloves watch","watch gloves","ankles white","crews glasses","glasses crews","cap glasses gloves watch crews white","beanie mittens knees glasses","fingerless visor ankles","glasses peci watch tie","glasses crews sandals","gloves boots watch","knees watch bucket","little heel watch glasses"].entries()){
  const req=job(keys)
  const result=suggest(req)
  assert(result.pieces.length,keys+" "+result.reason)
  assert.equal(sig(result.pieces),sig(suggest(job(keys.split(" ").reverse().join(" "))).pieces),"pin order "+index)
  for(const choice of result.alternatives??[]){
    const occasion=choice.occasion!
    assert(occasion!==all&&occasions.includes(occasion))
    assert(req.chosen.every(p=>choice.pieces.includes(p)),keys)
    assert(choice.pieces.every(p=>typeScore(p,occasion)>=3),keys+" "+occasion)
    assert(validSelection(choice.pieces,"Men"))
    n++
  }
}
const only=stock("olive shorts sandals white crews")
const kit=job("crews","Vacation",only)
assert(suggest(kit).pieces.some(p=>p.id==="white"),"favor low shoes")
const locked=job("crews sandals","Vacation",only)
assert(suggest(locked).pieces.some(p=>p.id==="sandals"),"explicit sandals stay")
assert(suggest(job("crews knees")).reason.includes("same spot"))
assert(!suggest(job("tie mittens","Formal")).pieces.length)
assert(!suggest({...job("watch gloves"),chosen:stock("watch gloves").map(p=>p.id==="gloves"?{...p,inLaundry:true}:p)}).pieces.length)
const collision=job("watch gloves")
const top=suggest(collision)
const vote={ids:top.pieces.map(p=>p.id),section:collision.section,like:false}
collision.data.votes=[vote]
assert(!suggest(collision).alternatives?.some(a=>sig(a.pieces)===signature(vote.ids)))
for(const p of stock("gloves mittens beanie")){
  assert(weatherFit(p,"Hot")<0&&weatherFit(p,"Cold")>0)
  const list=[p,...stock("olive shorts white")]
  const hot=rank(list,"Casual",[],[],0,{climate:"Hot"})
  assert(hot.looks.length&&hot.looks.every(l=>!l.pieces.includes(p)))
  assert(rank(list,"Casual",p.id,[],0,{climate:"Hot"}).looks.some(l=>l.pieces.includes(p)))
}
console.log("13 pin combinations and",n,"options passed, including pin order, occasion, weather, shoe preference, explicit sandals, laundry and passes.")
