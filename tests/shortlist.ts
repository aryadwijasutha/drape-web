import {extraWords} from "../app/extra-types"
import assert from "node:assert/strict"
import {samples,women,catalogSamples,all,sectionOf,validOutfit,type Focus,type Piece} from "../app/catalog"
import {suggest,type RequestLook} from "../app/complete"
import {resolve,validSelection,asLayer} from "../app/closet"
import {signature} from "../app/advisor"
import {quickFinish} from "../app/finish"
import {applyDemo,samples as start} from "../app/demo/session"
import {looks} from "../app/sample-looks"

const requests:[string,Focus][]=[
  ["olive","Casual"],["oxford","Office"],["navy loafer","Office"],["white","Casual"],["active","Workout"],
  ["shades","Vacation"],["cap","Streetwear"],["jacket","Formal"],["plain denim","Casual"],["knit","Smart casual"],
  ["rose","Office"],["wide","Casual"],["rib","Smart casual"],["little","Date night"],["purse","Date night"],
  ["sport","Workout"],["sage","Vacation"],["boxy","Streetwear"],["flats","Office"],["blazer","Office"]
]
function job(pool:Piece[],chosen:Piece[],goal:Focus=all):RequestLook{
  return {section:sectionOf(pool[0]),pool,chosen,goal,pins:chosen.map(p=>p.id),saved:[],data:{favorites:[],calendar:[],votes:[],wishes:[],tastes:{}},shuffle:false,retry:false}
}
async function run(){
  const baseline=process.env.DRAPE_42?(await import(process.env.DRAPE_42)).suggest:undefined
  let total=0,original=0,same=0,extras=0
  // Independently count distinct recurring color pairs in each option.
  const pairs=(ps:Piece[])=>{
    let main=ps.filter(p=>["Tops","Bottoms","One-pieces","Layers"].includes(p.group))
    if(main.length<2)main=ps.filter(p=>p.group!=="Accessories")
    if(main.length<2)main=ps
    const keys=new Set<string>()
    for(let i=0;i<main.length;i++)for(let j=0;j<i;j++)keys.add([main[i].color,main[j].color].sort().join("~"))
    return keys
  }
  let compared=0,lower=0,equal=0,higher=0,noAlternative=0,changed=0
  for(const [i,[ids,goal]] of requests.entries()){
    // Keep the baseline fixture identical across versions. The old
    // ranker has no occasion scores for newly added accessory families.
    const stock=(i<10?samples:women).filter(p=>!Object.hasOwn(extraWords,p.kind))
    const req=job(stock,resolve(ids.split(" "),stock),goal)
    assert.equal(req.chosen.length,ids.split(" ").length)
    const result=suggest(req)
    const options=result.alternatives??[]
    assert.ok(options.length>0&&options.length<=3,ids+" "+result.reason)
    assert.equal(new Set(options.map(o=>signature(o.pieces.map(p=>p.id)))).size,options.length)
    const check=(pieces:Piece[])=>{
      assert.ok(validSelection(pieces,req.section)&&validOutfit(pieces))
      assert(req.pins.every(id=>pieces.some(p=>p.id===id)))
      assert(pieces.every(p=>!p.unavailable))
    }
    for(const o of options){
      check(o.pieces);total++
      assert.ok(o.reason.length>10)
      assert.equal(o.occasion,goal)
      if(quickFinish(o.pieces,goal))extras++
    }
    const passed={ids:result.pieces.map(p=>p.id),section:req.section,like:false}
    const after=(reason?:"Colors clash")=>({...req,data:{...req.data,votes:[{...passed,reason}]}})
    const old=suggest(after()),newer=suggest(after("Colors clash"))
    if(!old.pieces.length||!newer.pieces.length){assert.equal(old.pieces.length,newer.pieces.length);noAlternative++}
    else{
      for(const look of [old,newer]){
        check(look.pieces)
        assert.notEqual(signature(look.pieces.map(p=>p.id)),signature(passed.ids))
      }
      const previous=pairs(result.pieces)
      const repeats=(ps:Piece[])=>[...pairs(ps)].filter(k=>previous.has(k)).length
      const delta=repeats(old.pieces)-repeats(newer.pieces)
      if(delta>0)lower++
      else if(delta<0)higher++
      else equal++
      if(signature(old.pieces.map(p=>p.id))!==signature(newer.pieces.map(p=>p.id)))changed++
      compared++
    }
    if(baseline){
      const before=baseline(req)
      check(before.pieces)
      original++
      if(signature(before.pieces.map((p:Piece)=>p.id))===signature(result.pieces.map(p=>p.id)))same++
    }
  }
  console.log("Generic pass vs color reason, first replacement", {compared,lower,equal,higher,noAlternative,changed})
  assert(compared>0&&compared+noAlternative===requests.length)
  assert(lower>0&&lower>=higher)
  if(baseline)console.log("4.2 valid requests",original,"of 20, same first choice",same)
  console.log("4.5 valid requests",requests.length,"options",total,"with styling change",extras)
  const pin=resolve(["rose","khaki"],catalogSamples)
  const req=job(catalogSamples,pin,"Smart casual")
  const choice=suggest(req)
  assert(choice.pieces.length&&pin.every(p=>choice.pieces.includes(p)))
  const vote={section:req.section,ids:choice.pieces.map(p=>p.id),like:false}
  const demo=start(req.section,looks[0])
  const passed=applyDemo(demo,{op:"vote",vote})!
  assert(passed.data.votes.length===1)
  assert(!(suggest({...req,data:passed.data}).alternatives??[]).some(o=>signature(o.pieces.map(p=>p.id))===signature(vote.ids)))
  const reasoned=applyDemo(passed,{op:"vote",vote:{...vote,reason:"Colors clash"}})!
  assert.equal(reasoned.data.votes.length,1)
  assert.equal(reasoned.data.votes[0].reason,"Colors clash")
  assert.equal(applyDemo(passed,{op:"vote",vote:{...vote,reason:"Colors clash",like:true}}),undefined)
  const undone=applyDemo(reasoned,{op:"vote",vote,undo:true})!
  assert.deepEqual(undone.data.votes,[])
  const layered=resolve(["plain","olive","watch","shades"],catalogSamples).map(p=>p.id==="olive"?asLayer(p):p)
  const outfit=suggest(job(catalogSamples,layered))
  assert(layered.every(p=>outfit.pieces.includes(p)))
  const limited=job([samples[0]],[samples[0]])
  const failed=suggest(limited)
  assert.match(failed.reason,/bottoms/)
  assert.deepEqual(limited.chosen,[samples[0]])
  assert.equal(suggest({...limited,pins:["missing"]}).pieces.length,0)
  const copy={...samples[1],id:"copy"}
  const repeated=suggest(job([samples[0],samples[1],copy],[samples[0]]))
  assert.equal(repeated.alternatives?.length,1)
  console.log("Cross-collection, layered shirt, multiple accessory pins, missing slots, passes, undo and duplicate styling passed")
}
void run()
