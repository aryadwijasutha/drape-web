import assert from "node:assert/strict"
import {samples,women,availableForMatching,occasions,typeScore,type Piece} from "../app/catalog"
import {outfitScan,restore,versatility} from "../app/style"

function count(items:Piece[]){
  const scan=outfitScan(items)
  for(;;){
    const result=scan.next()
    if(result.done){
      assert.equal(result.value.pairs.size,0)
      return result.value.counts
    }
  }
}
const example=(id:string)=>samples.find(p=>p.id===id)!
const top=example("olive"),bottom=example("khaki"),shoe=example("white")
const clone=(p:Piece,id:string)=>({...p,id})
const closet=[top,bottom,shoe,example("shades"),clone(shoe,"second")]
const n=count(closet)
assert.equal(n.get(top.id),1)
assert.equal(n.get(bottom.id),1)
assert.equal(n.get(shoe.id),1)
assert.equal(n.get("second"),1)
assert.equal(n.get("shades"),1)
assert.equal(versatility(closet,top.id).get(top.id)!.size,4)
assert.equal(count([...closet,clone(bottom,"another")]).get(top.id),2)
assert.equal(count([top,bottom,{...clone(bottom,"off"),inLaundry:true}]).get(top.id),1)
assert.equal(count([top,{...bottom,unavailable:true},shoe]).get(top.id),0)
assert.equal(count([top,top,bottom]).get(bottom.id),1)
assert.equal(count([top,shoe]).get(top.id),0)
assert.deepEqual(count([]),new Map())

// Independent enumeration via the saved-look validator and scorer.
let checked=0
function reference(items:Piece[]){
  const pool=items.filter(availableForMatching)
  const result=new Map(items.map(p=>[p.id,new Set<string>()]))
  const matches=new Map(items.map(p=>[p.id,new Set<string>()]))
  const extras=pool.filter(p=>["Shoes","Layers","Accessories"].includes(p.group))
  const check=(pieces:Piece[])=>{
    const ids=pieces.map(p=>p.id)
    checked++
    if(!occasions.some(occasion=>pieces.every(p=>typeScore(p,occasion)>=3)&&(restore({ids,occasion},pieces)?.score??0)>=77))return
    for(const p of pieces){
      result.get(p.id)!.add(JSON.stringify(ids.slice(0,2)))
      for(const q of pieces)if(q!==p)matches.get(p.id)!.add(q.id)
    }
  }
  for(const p of pool){
    if(p.group==="One-pieces")for(const x of extras)check([p,x])
    if(p.group==="Tops")for(const b of pool)if(b.group==="Bottoms"){
      check([p,b])
      for(const x of extras)check([p,b,x])
    }
  }
  const actual=count(items)
  assert.deepEqual(versatility(items),matches)
  for(const p of items)assert.equal(actual.get(p.id),result.get(p.id)!.size,p.id)
  assert.deepEqual(count(items.slice().reverse()),actual)
}
const pool=[...samples,...women]
for(let i=0;i<12;i++){
  const items=pool.filter((_,j)=>(i*11+j*7)%17<5)
  reference([...items,clone(top,"copy1"),clone(top,"copy2"),{...clone(shoe,"pause"),unavailable:true}])
}
const repeat=(p:Piece,n:number)=>Array.from({length:n},(_,i)=>clone(p,p.id+"-"+i))
const large=count([...repeat(top,180),...repeat(bottom,140),...repeat(shoe,180)])
assert.equal(large.get("olive-0"),140)
assert.equal(large.get("khaki-101"),180)
assert.equal(large.get("white-179"),25200)
console.log("Versatility checked against",checked,"candidate combinations and a 500-piece wardrobe with repeated styles.")
