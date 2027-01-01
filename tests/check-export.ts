import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {zipSync,unzipSync} from "three/addons/libs/fflate.module.js"
import {exportWardrobe} from "../app/wardrobe-export"
import {checkExport} from "../app/check-export"
async function run(){
  const a=crypto.randomUUID(),b=crypto.randomUUID()
  const file=readFileSync("public/pieces/olive.webp")
  const data={pieces:[{name:"Top",id:"1",photo:a,rear:{image:b}},{name:"Other",id:"2",photo:a}],trashIds:["2"],wishes:[{item:{photo:b}}],profiles:{},saved:[{}],designs:[],calendar:[{},{}]}
  const req=async(url:string)=>url.endsWith("download=1")?Response.json({wardrobe:data,revision:"abc"}):
    url.includes("image=")?new Response(new Uint8Array(file),{headers:{"content-type":"image/webp"}}):
    Response.json({unchanged:true,account:{tag:"test"},revision:"abc"})
  const control=new AbortController()
  const verify=(blob:Blob)=>checkExport(blob,control.signal)
  const copy=async(zip:boolean)=>(await exportWardrobe("test",zip,control.signal,()=>{},req)).blob
  for(const zip of [false,true]){
    const blob=await copy(zip)
    assert.deepEqual(await verify(blob),{pieces:1,trash:1,photos:zip?2:0,looks:1,plans:2,zip})
    await assert.rejects(verify(blob.slice(0,blob.size-2)))
    if(zip){
      const bytes=new Uint8Array(await blob.arrayBuffer())
      const original=unzipSync(bytes)
      bytes[Math.floor(bytes.length/2)]^=1
      await assert.rejects(verify(new Blob([bytes])))
      const key="photos/"+b+".webp"
      const pack=()=>new Blob([new Uint8Array(zipSync(original,{level:0}))])
      await verify(pack())
      original[key]=new Uint8Array([3,2,1])
      await assert.rejects(verify(pack()),/damaged/)
      delete original[key]
      await assert.rejects(verify(pack()))
      original["photos/"+crypto.randomUUID()+".webp"]=file
      await assert.rejects(verify(pack()))
      original["../extra"]=file
      await assert.rejects(verify(pack()))
    }else{
      const json=JSON.parse(await blob.text())
      json.wardrobe.trashIds=["unknown"]
      await assert.rejects(verify(new Blob([JSON.stringify(json)])))
    }
  }
  const blob=await copy(true)
  control.abort()
  await assert.rejects(verify(blob),{name:"AbortError"})
  console.log("Read-only JSON and ZIP checks passed. Duplicated refs, missing, exchanged, damaged, truncated and extra files and cancellation covered.")
}
void run()
