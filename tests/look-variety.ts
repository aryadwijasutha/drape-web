import assert from "node:assert/strict"
import {all,occasions,samples,women,type Piece,typeScore,sectionOf,validOutfit} from "../app/catalog"
import {suggest} from "../app/complete"
import {slot,validSelection} from "../app/closet"
import {cardPieces,changes,distance,varied,changeText} from "../app/look-variety"

const [top,bottom,shoe]=samples
const copy={...top,id:"another-copy"}
const lean={...top,fit:(top.fit==="Slim"?"Regular":"Slim") as Piece["fit"]}
assert.equal(distance([copy],[top]),0)
assert(distance([top],[lean])>0)
assert.equal(distance([top,bottom],[shoe]),distance([shoe],[bottom,top]))
const base=[top,bottom,shoe]
assert.match(changeText([top,bottom],base),/Leave out/)
assert.equal(cardPieces(base,base,[top.id,bottom.id])[0],shoe)
const best={pieces:base,score:94},weaker={pieces:[copy,shoe],score:78}
const small={pieces:[lean,bottom,shoe],score:91}
assert.deepEqual(varied([best,{...best,pieces:[copy,bottom,shoe]},small,weaker],best),[best,small])
const different={pieces:samples.slice(4,7),score:90}
assert.equal(varied([best,small,different],best)[1],different)
assert.equal(varied([best,small,weaker],best)[1],small)
let n=0,alts=0,sets=0,comparisons=0,vary=0,distinct=0
for(const pool of [samples,women])for(const goal of [...occasions,all] as const){
  const eligible=pool.filter(p=>goal===all||typeScore(p,goal)>=3)
  for(const chosen of [[],...["Tops","Bottoms","One-pieces","Shoes","Layers","Accessories"].map(g=>eligible.filter(p=>p.group===g).slice(0,1)).filter(a=>a.length)]){
    n++
    const job={section:sectionOf(pool[0]),pool,chosen,goal,pins:chosen.map(p=>p.id),saved:[],data:{calendar:[],favorites:[],votes:[],wishes:[],tastes:{}},shuffle:false,retry:false}
    const result=suggest(job)
    const options=result.alternatives??[]
    assert(options.length<=3)
    if(options.length===3)sets++
    distinct+=new Set(options.map(o=>o.reason)).size
    for(const [index,a] of options.entries()){
      alts++
      assert(validSelection(a.pieces,job.section)&&validOutfit(a.pieces)&&chosen.every(p=>a.pieces.includes(p)))
      assert(a.occasion&&a.occasion!==all&&(goal===all||goal===a.occasion))
      assert(a.reason.startsWith(a.occasion))
      const thumbs=cardPieces(a.pieces,result.pieces,job.pins)
      assert(thumbs.length>0&&thumbs.length<=3&&new Set(thumbs).size===thumbs.length)
      assert(thumbs.every(p=>a.pieces.includes(p)))
      if(index){
        const changed=changes(a.pieces,result.pieces)
        if(changed.length)assert.equal(thumbs[0],changed[0])
        assert(a.reason.includes(changeText(a.pieces,result.pieces)))
      }
      for(const b of options.slice(0,index)){
        comparisons++
        assert(distance(a.pieces,b.pieces)>0)
        for(const g of ["Tops","One-pieces","Layers","Bottoms","Shoes"]){
          const key=(ps:Piece[])=>ps.filter(p=>slot(p)===g).map(p=>p.color+"/"+p.kind).join()
          vary+=Number(key(a.pieces)!==key(b.pieces))
        }
      }
    }
  }
}
console.log({n,alts,sets,comparisons,vary,distinct})
assert(n>=110&&sets>=100&&vary/comparisons>1.35&&distinct/alts>.98)
