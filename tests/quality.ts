import assert from "node:assert/strict"
import {inspectPhoto,similarPhoto,concerns} from "../app/photo-review"
import {skipUpload,reviewQueue,saveQueue,type Row} from "../app/import-queue"
import {samples} from "../app/catalog"
import {silhouette} from "../app/silhouette"

function testImage(r:number,fragment=false,cropped=false){
  const width=100,height=100,data=new Uint8ClampedArray(4*width*height)
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    if(x>21&&x<78&&y>=12&&y<88||x<30&&x>=(cropped?0:5)&&y>=17&&y<=42||fragment&&x>86&&x<96&&y>46&&y<78)data.set([r,44,83,255],4*(x+y*width))
  }
  const src={width,height,data}
  const alpha=silhouette(src)
  return inspectPhoto(src,alpha)
}
const q=testImage(115)
assert(q.key&&q.uneven&&!q.fragments)
assert.ok(concerns(q,"Camp shirt",true).some(s=>s.includes("sleeves")))
assert(!concerns(q,"Sneakers",true).length)
assert(testImage(115,true).fragments)
assert(testImage(115,false,true).edge)
assert(similarPhoto(q.key,testImage(118).key))
assert(!similarPhoto(q.key,testImage(220).key))
assert(!similarPhoto(q.key,undefined))
const row=(id:string,r:number):Row=>({
  file:new File([],"file-"+id+".webp"),item:{...samples[0],id,sample:false,photo:undefined,kind:"Camp shirt"},
  preview:{blob:new Blob(),url:"blob:test",quality:testImage(r),color:"Olive"},cm:{chestCm:"107,5"},mask:new Uint8ClampedArray(10000)
})
async function run(){
  const rows=[row("shirt-a",115),row("shirt-b",222),row("shirt-copy",115)]
  const first=reviewQueue(rows,[],"Women")
  assert.equal(first[0].item.garment?.chestCm,107.5)
  assert.equal(first[0].item.section,"Women")
  assert.deepEqual(first.map(x=>x.ready),[true,true,false])
  assert(first[2].flags[0].includes("duplicate"))
  assert.equal(first[2].reference?.source,"Item 1")
  const kept={...first[0].item,photo:"coat photo"}
  const prior=reviewQueue([rows[2]],[kept],"Men")[0]
  assert.equal(prior.reference?.other,"/api/wardrobe?image=coat%20photo")
  assert.equal(prior.reference?.source,"In wardrobe")
  assert.equal(reviewQueue([rows[2]],[{...kept,sample:true}],"Men")[0].reference,undefined)
  const skip=skipUpload(rows,"shirt-a",true)
  const reviewed=reviewQueue(skip,[],"Women")
  assert(!reviewed[0].ready&&reviewed[2].ready&&!reviewed[2].reference)
  const savedIds:string[]=[]
  await saveQueue(reviewed,async item=>{savedIds.push(item.id);return true},()=>{})
  assert.deepEqual(savedIds,["shirt-b","shirt-copy"])
  const restored=skipUpload(skip,"shirt-a",false)
  assert.deepEqual(restored[0].cm,rows[0].cm)
  assert(reviewQueue(restored,[],"Women")[2].pending)
  for(const unsafe of [{saved:true},{saveError:true},{problem:"failed"}]){
    const r={...rows[2],...unsafe}
    assert.equal(skipUpload([r],r.item.id,true)[0],r)
  }
  const accepted={...rows[2],accepted:first[2].token}
  assert(reviewQueue([rows[0],rows[1],accepted],[],"Women")[2].ready)
  assert(!reviewQueue([rows[2]],[first[0].item],"Women")[0].ready)
  for(const bad of [{manual:true},{cm:{chestCm:"-12"}},{preview:undefined}])assert(!reviewQueue([{...rows[0],...bad}],[],"Men")[0].ready)
  const writes:string[]=[]
  const update=(id:string,i:number,ok:boolean)=>{if(ok)rows.find(r=>r.item.id===id)!.saved=true}
  const stopped=await saveQueue(first,async item=>{writes.push(item.id);if(writes.length===2)throw new Error("offline");return true},update)
  assert.deepEqual(stopped,{saved:1,failed:"shirt-b"})
  const second=reviewQueue(rows,[first[0].item],"Women")
  const done=await saveQueue(second,async item=>{writes.push(item.id);return true},update)
  assert.deepEqual(done,{saved:1})
  assert.deepEqual(writes,["shirt-a","shirt-b","shirt-b"])
  console.log("Import checks passed, including duplicates, sleeve asymmetry, clipped edges, fragments, dimensions and interrupted batches")
}
void run()
