import {BlockList,isIP} from "node:net"
import {Resolver} from "node:dns/promises"
import {get} from "node:https"
import type {IncomingMessage} from "node:http"

export class LinkError extends Error {}
const invalid="Paste a direct HTTPS image link from a public website."
const badType="This link didn’t return a JPG, PNG, WebP or AVIF. Copy the image address instead of the product page."
const sizeError="That link exceeds 4 MB. Choose a smaller image or upload the file."
const limit=4_000_000
const blocked=new BlockList()
for(const [network,bits] of [
  ["0.0.0.0",8],["10.0.0.0",8],["100.64.0.0",10],["127.0.0.0",8],
  ["169.254.0.0",16],["172.16.0.0",12],["192.0.0.0",24],["192.0.2.0",24],
  ["192.88.99.0",24],["192.168.0.0",16],["198.18.0.0",15],["198.51.100.0",24],
  ["203.0.113.0",24],["224.0.0.0",3],["168.63.129.16",32]
] as const)blocked.addSubnet(network,bits,"ipv4")
export function publicAddress(ip:string){return isIP(ip)===4&&!blocked.check(ip,"ipv4")}
export function parseLink(value:string){
  if(!value||value.length>4096)throw new LinkError(invalid)
  let url:URL
  try{url=new URL(value)}catch{throw new LinkError(invalid)}
  if(url.protocol!=="https:"||url.port||url.username||url.password||isIP(url.hostname)||
    !/^[a-z0-9-]+(?:[.][a-z0-9-]+)+$/.test(url.hostname)||/[.](local|localhost|internal|lan|home|arpa)$/.test(url.hostname))throw new LinkError(invalid)
  url.hash=""
  return url
}
export function rasterType(b:Buffer){
  if(b.length<16)throw new LinkError(badType)
  const tag=(index:number)=>b.toString("latin1",index,index+4)
  if(tag(0)==="RIFF"&&tag(8)==="WEBP"&&["VP8 ","VP8L","VP8X"].includes(tag(12)))return "image/webp"
  if(b[0]===255&&b[1]===216&&b[2]===255)return "image/jpeg"
  if(b.subarray(0,8).toString("hex")==="89504e470d0a1a0a")return "image/png"
  if(tag(4)==="ftyp"&&["avif","avis"].includes(tag(8)))return "image/avif"
  throw new LinkError(badType)
}
const resolver=new Resolver({timeout:2000,tries:1})
async function download(url:URL,ip:string,signal:AbortSignal){
  // Pin the connection to the checked address. The original hostname is still
  // used for certificate verification and virtual hosting. No incoming headers.
  return new Promise<IncomingMessage>((ok,no)=>{
    get({hostname:ip,port:443,servername:url.hostname,agent:false,signal,
      path:url.pathname+url.search,headers:{Host:url.hostname,Accept:"image/webp,image/jpeg,image/png,image/avif","Accept-Encoding":"identity"}},
    ok).on("error",no)
  })
}
export async function getPhoto(raw:string,cancel:AbortSignal,resolve=(host:string)=>resolver.resolve4(host),request=download){
  const signal=AbortSignal.any([cancel,AbortSignal.timeout(11500)])
  let url=parseLink(raw)
  for(let i=0;i<=3;i++){
    signal.throwIfAborted()
    const ips=await resolve(url.hostname)
    if(!ips.length||!ips.every(publicAddress))throw new LinkError(invalid)
    signal.throwIfAborted()
    const res=await request(url,ips[0],signal)
    try{
      const status=res.statusCode??0
      if([301,302,303,307,308].includes(status)&&res.headers.location){
        url=parseLink(new URL(res.headers.location,url).href)
        continue
      }
      if(status!==200)throw new LinkError("The site didn’t share this photo. Try another public image link or upload the file.")
      const type=res.headers["content-type"]?.toLowerCase().split(";")[0].trim()
      if(type&&!["image/jpeg","image/jpg","image/png","image/webp","image/avif","application/octet-stream"].includes(type))throw new LinkError(badType)
      if(Number(res.headers["content-length"])>limit)throw new LinkError(sizeError)
      let length=0
      const chunks:Buffer[]=[]
      for await(const chunk of res){
        length+=chunk.length
        if(length>limit)throw new LinkError(sizeError)
        chunks.push(chunk)
      }
      const bytes=Buffer.concat(chunks)
      return {bytes,type:rasterType(bytes)}
    }finally{res.destroy()}
  }
  throw new LinkError("Too many redirects. Copy the final image address.")
}
