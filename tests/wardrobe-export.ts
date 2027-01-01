import assert from "node:assert/strict"
import {unzipSync} from "three/addons/libs/fflate.module.js"
import {exportWardrobe,sessionError,changed} from "../app/wardrobe-export"
import {readFileSync} from "node:fs"

async function verify(){
  const front=crypto.randomUUID(),rear=crypto.randomUUID(),wish=crypto.randomUUID()
  const photo=readFileSync("public/pieces/olive.webp")
  const wardrobe={pieces:[{name:"Biru",photo:front,rear:{image:rear}},{photo:front}],wishes:[{item:{photo:wish}}],trashIds:["trash"],calendar:[{ids:["one","two"]}],profiles:{Women:{hair:3}}}
  let calls=0,mode=""
  const request=async(url:string,init:RequestInit)=>{
    assert.equal(init.cache,"no-store")
    assert.equal(init.credentials,"same-origin")
    assert.equal(new Headers(init.headers).get("x-drape-account"),"current")
    assert(url.startsWith("/api/wardrobe"))
    calls++
    if(mode==="switch")return new Response(null,{status:409})
    if(url.endsWith("?download=1"))return Response.json({wardrobe,revision:"34",email:"privateEmail"})
    if(url.includes("?image=")){
      if(mode==="missing")return new Response(null,{status:404})
      assert([front,rear,wish].some(x=>url.endsWith(x)))
      return new Response(new Uint8Array(photo),{headers:{"Content-Type":"image/webp"}})
    }
    return Response.json({account:{tag:"current"},unchanged:mode!=="different",revision:34})
  }
  const controller=new AbortController()
  const get=(photos:boolean)=>exportWardrobe("current",photos,controller.signal,()=>{},request)
  const simple=await get(false)
  assert.equal(calls,1)
  const body=JSON.parse(await simple.blob.text())
  assert.equal(body.includesPhotos,false)
  assert.equal(body.photoCount,0)
  assert.deepEqual(body.wardrobe,wardrobe)
  assert(!JSON.stringify(body).includes("privateEmail")&&!("revision" in body))
  const withImages=await get(true)
  const packed=unzipSync(new Uint8Array(await withImages.blob.arrayBuffer()))
  const files=Object.keys(packed)
  assert.equal(files.length,5)
  for(const k of [front,rear,wish])assert.deepEqual(Buffer.from(packed["photos/"+k+".webp"]),photo)
  const index=JSON.parse(new TextDecoder().decode(packed["wardrobe.json"]))
  assert.equal(index.photoCount,3)
  assert.deepEqual(index.wardrobe,wardrobe)
  assert.equal(calls,6)
  mode="different"
  await assert.rejects(get(true),{message:changed})
  mode="switch"
  await assert.rejects(get(false),{message:sessionError})
  mode="missing"
  await assert.rejects(get(true),/missing/)
  mode=""
  // A slow radio can finish a read after the download dialog closes.
  // Do not start the next read or produce a partial file.
  for(const where of ["?download=1","?image="]){
    const cancel=new AbortController()
    let late=0
    await assert.rejects(exportWardrobe("current",true,cancel.signal,()=>{},async(url,init)=>{
      late++
      const response=await request(url,init)
      if(url.includes(where)){
        await new Promise<void>(done=>setTimeout(done,30))
        cancel.abort()
      }
      return response
    }),{name:"AbortError"})
    assert.equal(late,where==="?image="?2:1)
  }
  wardrobe.pieces[0].photo="../../other"
  await assert.rejects(get(true),/invalid photo reference/)
  controller.abort()
  await assert.rejects(get(false),{name:"AbortError"})
  console.log("Private JSON and ZIP, photo deduplication, byte recovery, stale revision, account switch, missing file, invalid reference and cancellation passed.")
}
void verify()
