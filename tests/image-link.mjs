import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import { Readable } from "node:stream"
import {getPhoto,parseLink,publicAddress,rasterType,LinkError} from "../lib/image-link.ts"

const link="https://photos.example.test/tops/1.webp?size=900"
const image=readFileSync("public/pieces/olive.webp")
assert.equal(parseLink(link+"#discard").href,link)
for(const input of ["","file:///foo","http://photo.test","https://photo.test:82","https://name:password@photo.test","https://[::1]/photo","https://localhost/test","https://192.168.1.2/","https://a.local/photo"]){
  assert.throws(()=>parseLink(input),LinkError)
}
for(const value of ["::1","127.0.0.1","192.168.1.25","10.1.0.1","172.20.0.1","169.254.169.254","100.64.0.1","0.0.0.0","239.1.2.3"])assert.equal(publicAddress(value),false)
assert.equal(rasterType(image),"image/webp")
assert.throws(()=>rasterType(Buffer.from("<svg>not a raster</svg>")),LinkError)
for(const [prefix,mime] of [["ffd8ff","image/jpeg"],["89504e470d0a1a0a","image/png"],["000000186674797061766966","image/avif"]])
  assert.equal(rasterType(Buffer.concat([Buffer.from(prefix,"hex"),Buffer.alloc(24)])),mime)
const signal=new AbortController().signal
const response=(statusCode,headers,parts=[])=>Object.assign(Readable.from(parts),{statusCode,headers})
// DNS and HTTPS are injected. No outbound requests occur in these tests.
const dns=async()=>["8.8.8.8"]
const redirected=[]
const result=await getPhoto(link,signal,dns,async(url,ip)=>{
  assert.equal(ip,"8.8.8.8")
  redirected.push(url.href)
  return redirected.length===1?response(302,{location:"/media/file"}):response(200,{"content-type":"image/webp"},[image.subarray(0,100),image.subarray(100)])
})
assert.deepEqual(redirected,[link,"https://photos.example.test/media/file"])
assert.deepEqual(result,{type:"image/webp",bytes:image})
const forbidden=async()=>assert.fail("Rejected addresses must never be requested")
await assert.rejects(getPhoto(link,signal,async()=>["8.8.8.8","127.0.0.1"],forbidden),LinkError)
let calls=0
await assert.rejects(getPhoto(link,signal,async host=>host==="photos.example.test"?dns():["10.1.0.1"],async()=>{
  calls++
  return response(307,{location:"https://different.example.test/image"})
}),LinkError)
assert.equal(calls,1)
for(const fixture of [
 ()=>response(404,{}),
 ()=>response(302,{location:link}),
 ()=>response(200,{"content-type":"text/html"},[image]),
 ()=>response(200,{"content-type":"image/webp"},[Buffer.from("<html>photo page</html>")]),
 ()=>response(200,{"content-length":"4000001"},[image]),
 ()=>response(200,{},[image,Buffer.alloc(4000000)])
])await assert.rejects(getPhoto(link,signal,dns,async()=>fixture()),LinkError)
await assert.rejects(getPhoto(link,AbortSignal.abort(),dns,forbidden),{name:"AbortError"})
console.log("Photo link tests passed for WebP, JPEG, PNG, AVIF, redirects, address checks, size limits and cancellation")
