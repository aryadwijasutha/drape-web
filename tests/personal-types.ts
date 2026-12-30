import assert from "node:assert/strict"
import {combinedSamples,groupOf,type Piece} from "../app/catalog"
import {identify} from "../app/identify"
import {outlines} from "../app/type-outlines"
import {reviewQueue} from "../app/import-queue"
import {supportedTypes} from "../app/item-types"
import {personalMatches,usableExample,markedExample} from "../app/personal-types"

const base={edge:false,fragments:false,uneven:false,faint:false}
const label="IMG_0022.png"
function example(kind:string){
  const [,aspect,grid]=outlines.find(([k])=>k===kind)!
  function key(color:string,flip=false){
    return Math.round(15*aspect/(1+aspect)).toString(16)+Array.from(grid,(_,i)=>grid[flip?i^7:i]+color).join("")
  }
  const piece:Piece={...combinedSamples[0],id:crypto.randomUUID(),photo:crypto.randomUUID(),kind,group:groupOf(kind),sample:false,typeExample:true,imageKey:key("111")}
  const quality={...base,aspect,key:key("f5e")}
  const photo={quality,color:"Pink" as const}
  const flipped={...quality,key:key("f5e",true)}
  return {photo,piece,flipped}
}
for(const kind of supportedTypes){
  const {piece,photo,flipped}=example(kind)
  assert(markedExample(piece),kind+" example valid")
  assert.equal(identify(photo,label,[piece]).source,"example",kind)
  assert.equal(identify(photo,label,[piece]).kind,kind)
  assert.deepEqual(personalMatches(flipped,[piece]),[{kind,score:0}])
  assert.equal(identify({...photo,quality:{...photo.quality,key:piece.imageKey}},label,[piece]).source,"wardrobe")
  assert.equal(personalMatches({...flipped,edge:true},[piece]).length,0)
  assert(!markedExample({...piece,sample:true}))
  assert(!markedExample({...piece,typeExample:false}))
  assert(!markedExample({...piece,photo:undefined}))
}
for(const invalid of ["","a","a"+"0".repeat(256),"a"+"f".repeat(256),"9"+"x".repeat(256)])assert(!usableExample(invalid))
const {piece,photo}=example("Camp shirt")
const corrected={...piece,kind:"Batik shirt"}
const conflict={...piece,kind:"Sandals",group:"Shoes" as const}
assert.equal(identify(photo,label,[corrected]).kind,"Batik shirt")
assert.equal(identify(photo,label,[{...corrected,sample:true}]).kind,"Camp shirt")
assert.equal(identify(photo,label,[{...corrected,typeExample:false}]).kind,"Camp shirt")
assert.equal(identify(photo,"kemeja_formal.jpg",[corrected]).kind,"Dress shirt")
for(const owned of [[conflict],[piece,corrected],[corrected,piece]]){
  const result=identify(photo,label,owned)
  assert.equal(result.source,"uncertain")
  assert.equal(result.kind,"")
  assert(result.alternates.includes("Camp shirt")&&result.alternates.includes(owned[0].kind))
}
const queue=reviewQueue([{item:piece,preview:{...photo,url:"blob:test",blob:new Blob()},file:new File([],label)}],[],"Men")
assert(queue[0].ready&&markedExample(queue[0].item))
assert.equal(queue[0].item.imageKey,photo.quality.key)
console.log("Private examples passed across",supportedTypes.length,"types, recolor, mirror, opt-out, conflicts, duplicate, filename and batch")
