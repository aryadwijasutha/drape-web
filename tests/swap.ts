import assert from "node:assert/strict"
import {samples,women,combinedSamples,all,occasions,typeScore,type Focus,type Piece,sectionOf} from "../app/catalog"
import {swapPreviews} from "../app/swap"
import {suggest,type RequestLook} from "../app/complete"
import {validSelection,resolve,asLayer,slot,cleanStyle} from "../app/closet"
import {rank} from "../app/style"
import {signature} from "../app/advisor"
import {changes} from "../app/look-variety"
import {looks} from "../app/sample-looks"

function job(pool:Piece[],chosen:Piece[],swapId:string,goal:Focus=all):RequestLook{
  return {pool,chosen,swapId,section:sectionOf(chosen[0]),pins:chosen.filter(p=>p.id!==swapId).map(p=>p.id),goal,shuffle:false,retry:false,saved:[],data:{favorites:[],votes:[],tastes:{},calendar:[],wishes:[]}}
}
let count=0,cases=0
for(const pool of [samples,women])for(const goal of [all,...occasions] as const){
  for(const look of rank(pool,goal,"",[],0).looks){
    for(const original of look.pieces){
      const request=job(pool,look.pieces,original.id,goal)
      const snapshot=JSON.stringify(request)
      const result=suggest(request)
      const options=result.alternatives??[]
      assert(options.length<=3)
      assert.equal(JSON.stringify(request),snapshot)
      assert.equal(!!options.length,!!result.pieces.length)
      assert.equal(new Set(options.map(r=>signature(r.pieces.map(p=>p.id)))).size,options.length)
      const previews=swapPreviews(look.pieces,original.id,options)
      assert.equal(previews.length,1+options.length)
      assert.equal(previews[0].item,original)
      assert.equal(previews[0].choice,-1)
      for(const [i,option] of options.entries()){
        assert.equal(previews[i+1].pieces,option.pieces)
        assert.equal(previews[i+1].choice,i)
        assert(!previews[0].pieces.some(p=>previews[i+1].item.id===p.id))
        assert(option.reason.includes(" instead of "))
      }
      assert.equal(JSON.stringify(request),snapshot)
      cases++
      for(const choice of options){
        const replaced=choice.pieces.find(p=>!look.pieces.includes(p))!
        assert(validSelection(choice.pieces,request.section))
        assert.equal(slot(replaced),slot(original))
        assert.equal(choice.pieces.length,look.pieces.length)
        assert.equal(changes(choice.pieces,look.pieces).length,1)
        assert(!choice.pieces.some(p=>p.id===original.id))
        assert(request.pins.every(id=>choice.pieces.some(p=>p.id===id)))
        assert(choice.occasion&&choice.occasion!==all)
        assert(choice.pieces.every(p=>typeScore(p,choice.occasion as typeof occasions[number])>=3))
        if(goal!==all)assert.equal(choice.occasion,goal)
        count++
      }
    }
  }
}
assert(count>100)
const weekend=resolve(looks[0].pieces,combinedSamples)
const req=job(samples,weekend,"white")
const best=suggest(req)
assert(best.pieces.length)
assert(!suggest({...req,pins:["white"]}).pieces.length)
assert(!suggest({...req,pool:[...weekend,{...weekend[2],id:"copy"}]}).pieces.length)
const alternative=best.pieces.find(p=>p.group==="Shoes")!
for(const flag of [{unavailable:true},{inLaundry:true}]){
  assert(!suggest({...req,pool:[...weekend,{...alternative,...flag}]}).pieces.length)
}
const vote={ids:best.pieces.map(p=>p.id),like:false,section:req.section}
assert(!suggest({...req,pool:[...weekend,alternative],data:{...req.data,votes:[vote]}}).pieces.length)
const stacked=[...weekend,...resolve(["cap","watch"],combinedSamples)]
const multiple=suggest(job(combinedSamples,stacked,"white"))
assert(multiple.pieces.length===stacked.length)
const layer=asLayer(weekend[0])
const outfit=[...resolve(["plain","khaki","white"],combinedSamples),layer]
const layered=suggest(job(combinedSamples,outfit,"olive"))
assert(layered.pieces.length)
for(const look of layered.alternatives!){
  const outer=look.pieces.find(p=>p.group==="Layers")!
  const style=cleanStyle({outerShirt:layer.id},look.pieces)
  assert.equal(resolve(look.pieces.map(p=>p.id),combinedSamples,style).find(p=>p.id===outer.id)?.group,"Layers")
}
console.log(count,"single-item swaps across",cases,"requests. Pins, accessory slots, layer roles, unavailable items and passes verified.")
