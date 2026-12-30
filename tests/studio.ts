import assert from "node:assert/strict"
import {all,occasions,samples,women,sectionOf,typeScore,type Piece} from "../app/catalog"
import {validSelection,defaults} from "../app/closet"
import {signature} from "../app/advisor"
import {suggest,type RequestLook} from "../app/complete"
import {renderTurn,mannequin} from "../app/turn"
import {isolate,outline} from "../app/selection"
import {usable} from "../app/silhouette"

function job(pool:Piece[],chosen:Piece[]):RequestLook{
  return {pool,chosen,pins:chosen.map(p=>p.id),section:sectionOf(pool[0]),data:{votes:[],calendar:[],wishes:[],favorites:[],tastes:{}},saved:[],goal:all,retry:false,shuffle:false}
}
const ids=(ps:Piece[])=>signature(ps.map(p=>p.id))
let singles=0,frames=0
for(const pool of [samples,women]){
  const section=sectionOf(pool[0])
  for(const item of pool){
    const req=job(pool,[item])
    const {pieces}=suggest(req)
    assert.ok(pieces.length>1&&pieces.some(p=>p.id===item.id),item.name)
    assert.ok(validSelection(pieces,section))
    assert.ok(pieces.some(p=>p.group==="Shoes"))
    singles++
    const other=suggest({...req,chosen:pieces,retry:true},()=>0)
    if(other.pieces.length){
      assert.ok(other.pieces.some(p=>p.id===item.id))
      assert.notEqual(ids(other.pieces),ids(pieces))
    }
    const shuffle=suggest({...req,chosen:pieces,shuffle:true},()=>0)
    assert.ok(shuffle.pieces.length>1&&ids(shuffle.pieces)!==ids(pieces))
    assert.ok(validSelection(shuffle.pieces,section))
    const shape=mannequin(defaults(section),section,pieces,{tuck:"front",cuffs:"single",closure:"half"},"#d09271","#342e2e")
    for(const deg of [45,90,180,270]){
      const w=150,h=330,data=new Uint8ClampedArray(w*h*4),z=new Float32Array(w*h)
      renderTurn(shape,deg,new Map(),{width:w,height:h,data},z)
      let n=0
      for(let i=0;i<z.length;i++){
        if(data[4*i+3]){assert(Number.isFinite(z[i]));n++}
      }
      assert.ok(n>4000&&n<30000)
      frames++
    }
  }
  for(const goal of occasions){
    const {pieces}=suggest({...job(pool,[]),goal,shuffle:true},()=>.4)
    assert.ok(pieces.length>1&&pieces.every(p=>typeScore(p,goal)>=3))
  }
}
const get=(id:string)=>samples.find(p=>p.id===id)!
const olive=get("olive"),pants=get("khaki"),lenses=get("shades"),cap=get("cap")
const combo=suggest(job(samples,[olive,pants,lenses,cap]))
assert([olive,pants,lenses,cap].every(p=>combo.pieces.includes(p))&&combo.pieces.some(p=>p.group==="Shoes"))
const small=suggest(job([olive],[olive]))
assert(!small.pieces.length&&small.reason.length>0)
const mixed=suggest(job([olive,{...pants,unavailable:true},...women],[olive]))
assert(mixed.pieces.includes(olive)&&mixed.pieces.some(p=>p.section==="Women"))
assert(mixed.alternatives?.length===3)
assert(mixed.alternatives.every(o=>o.pieces.includes(olive)&&!o.pieces.some(p=>p.unavailable)))
assert.equal(new Set(mixed.alternatives.map(o=>ids(o.pieces))).size,3)
assert.equal(suggest(job(samples,[{...olive,unavailable:true}])).pieces.length,0)
assert.equal(suggest(job([olive,pants],[olive,pants])).pieces.length,0)
const two=suggest(job([olive,pants],[olive]))
assert.equal(ids(two.pieces),ids([olive,pants]))
console.log("Dressing room passed",singles,"starting items,",frames,"rotations, occasion filters, retries, shuffle, locked accessories and limited wardrobes")

// Opaque test raster with a head, sleeves, visible arms and trousers.
// Marking the shirt alone must not retain the entire connected subject.
for(const scale of [1,7]){
  const width=80*scale,height=110*scale
  const data=new Uint8ClampedArray(width*height*4)
  const rect=(x:number,y:number,w:number,h:number,color:number[])=>{
    for(let j=y*scale;j<(y+h)*scale;j++)for(let i=x*scale;i<(x+w)*scale;i++)data.set([...color,255],4*(j*width+i))
  }
  const skin=[214,141,92],green=[15,113,68]
  rect(0,0,80,110,[225,223,219])
  rect(33,5,14,17,skin)
  rect(14,22,52,14,green)
  rect(23,36,34,24,green)
  rect(30,29,9,8,[253,250,249])
  rect(14,36,9,21,skin)
  rect(57,36,9,21,skin)
  rect(23,60,34,43,[20,55,101])
  // A second matching piece without its own Keep stroke stays out.
  rect(2,65,10,10,green)
  const src={width,height,data}
  const pt=(x:number,y:number)=>({x:x*scale,y:y*scale})
  const mask=isolate(src,[[40,40],[38,14],[17,44],[62,41],[44,84]].map(([x,y],i)=>({points:[pt(x,y)],keep:!i,radius:scale*2})))
  const at=(x:number,y:number)=>mask[(y*width+x)*scale]
  assert.ok(usable(mask,width,height))
  assert.equal(at(30,40),255)
  assert.equal(at(63,29),255)
  assert.equal(at(34,33),255,"Keep a contrasting chest print")
  for(const [x,y] of [[7,70],[4,2],[38,16],[19,50],[61,44],[39,69]])assert.equal(at(x,y),0)
  const recovered=isolate(src,[[40,40],[7,70],[17,44],[62,41],[44,84]].map(([x,y],i)=>({points:[pt(x,y)],keep:i<2,radius:2*scale})))
  assert.equal(recovered[(70*width+7)*scale],255,"Separate Keep marks should retain both parts")
  const traced=outline(src,[pt(23,22),pt(57,22),pt(57,60),pt(23,60)])
  assert.equal(traced.filter(n=>n===255).length,34*38*scale*scale)
}
console.log("Worn photo selection passed opaque and downsampled test rasters, arm, face and trouser removal, and manual outline")
