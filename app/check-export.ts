import {linkedPhotos} from "./wardrobe-export"
import {stillSize} from "./still-size"

const MiB=1024*1024
const invalid="This copy is incomplete or has changed. Try an original Drape download."
const format="Choose an original Drape JSON or ZIP export."
function check(value:unknown,message=invalid):asserts value{
  if(!value)throw new Error(message)
}
const decode=(input:Uint8Array)=>new TextDecoder("utf-8",{fatal:true}).decode(input)
const table=Uint32Array.from({length:256},(_,n)=>{
  for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0)
  return n>>>0
})
function checksum(body:Uint8Array){
  let c=0xffffffff
  for(let i=0;i<body.length;i++)c=(c>>>8)^table[(c^body[i])&255]
  return (c^0xffffffff)>>>0
}
function summary(bytes:Uint8Array,zip:boolean){
  const data=JSON.parse(decode(bytes))
  check(data?.format==="drape-wardrobe"&&data.version===1&&data.includesPhotos===zip,format)
  check(typeof data.exportedAt==="string"&&Number.isFinite(Date.parse(data.exportedAt)))
  const w=data.wardrobe
  check(Array.isArray(w?.pieces)&&Array.isArray(w.trashIds)&&Array.isArray(w.wishes)&&Array.isArray(w.calendar)&&Array.isArray(w.saved)&&Array.isArray(w.designs))
  const ids=new Set<string>()
  for(const p of w.pieces){
    check(typeof p?.id==="string"&&p.id.length&&typeof p.name==="string"&&!ids.has(p.id))
    ids.add(p.id)
  }
  const trash=new Set(w.trashIds)
  check(trash.size===w.trashIds.length)
  for(const key of w.trashIds)check(ids.has(key))
  check(!("account" in w)&&!("revision" in w)&&!("pending" in w))
  const linked=linkedPhotos(data)
  check(data.photoCount===(zip?linked.length:0))
  const result={pieces:ids.size-trash.size,trash:trash.size,looks:w.saved.length+w.designs.length,plans:w.calendar.length,photos:data.photoCount,zip}
  return {result,linked}
}
// Drape exports uncompressed ZIP entries (ZipPassThrough). Validate the
// central directory, local names, CRCs and WebP envelopes one file at a time.
// No extraction to disk, network lookups or processing of arbitrary archives.
async function inspect(file:Blob,signal:AbortSignal){
  check(file.size>0&&file.size<=205*MiB,"Choose a Drape export up to 205 MB.")
  const read=async(at:number,length:number)=>{
    signal.throwIfAborted()
    check(at>=0&&length>0&&at+length<=file.size)
    const data=new Uint8Array(await file.slice(at,at+length).arrayBuffer())
    signal.throwIfAborted()
    check(data.length===length)
    return data
  }
  const first=await read(0,2)
  if(first[0]!==80||first[1]!==75){
    check(file.size<=32*MiB,format)
    return summary(await read(0,file.size),false).result
  }
  const tail=new DataView((await read(file.size-22,22)).buffer)
  check(tail.getUint32(0,true)===0x06054b50&&!tail.getUint32(4,true)&&!tail.getUint16(20,true))
  const count=tail.getUint16(10,true),start=tail.getUint32(16,true),length=tail.getUint32(12,true)
  check(count>=2&&count<=10002&&tail.getUint16(8,true)===count&&start+length===file.size-22&&length<=2*MiB)
  const index=await read(start,length),dir=new DataView(index.buffer)
  const names=new Set<string>()
  let offset=0,end=0,manifest:ReturnType<typeof summary>|undefined
  for(let n=0;n<count;n++){
    check(dir.getUint32(offset,true)===0x02014b50)
    const flags=dir.getUint16(offset+8,true),method=dir.getUint16(offset+10,true)
    const crc=dir.getUint32(offset+16,true),size=dir.getUint32(offset+24,true)
    const nameLen=dir.getUint16(offset+28,true),address=dir.getUint32(offset+42,true)
    check(!(flags&~0x808)&&!method&&size===dir.getUint32(offset+20,true)&&size>0&&address===end)
    const name=decode(index.subarray(offset+46,offset+46+nameLen))
    check(!names.has(name)&&nameLen<=64)
    if(n===0)check(name==="wardrobe.json"&&size<=32*MiB)
    else if(n===1)check(name==="README.txt"&&size<16384)
    else check(/^photos\/[a-f0-9-]{36}\.webp$/i.test(name)&&size<=6*MiB)
    names.add(name)
    offset+=46+nameLen+dir.getUint16(offset+30,true)+dir.getUint16(offset+32,true)
    const local=await read(address,30+nameLen),header=new DataView(local.buffer)
    // Drape's streaming ZIP writer sets bit 3 in local headers only.
    // The directory already contains final sizes and checksums.
    const localFlags=header.getUint16(6,true)
    check(header.getUint32(0,true)===0x04034b50&&!(localFlags&~0x808)&&(localFlags&0x800)===(flags&0x800)&&!header.getUint16(8,true))
    check(header.getUint16(26,true)===nameLen&&decode(local.subarray(30))===name)
    const at=address+30+nameLen+header.getUint16(28,true)
    end=at+size+(localFlags&8?16:0)
    check(end<=start)
    const bytes=await read(at,size)
    check(checksum(bytes)===crc)
    if(localFlags&8){
      const descriptor=new DataView((await read(at+size,16)).buffer)
      check(descriptor.getUint32(0,true)===0x08074b50&&descriptor.getUint32(4,true)===crc&&descriptor.getUint32(8,true)===size&&descriptor.getUint32(12,true)===size)
    }else check(header.getUint32(14,true)===crc&&header.getUint32(18,true)===size&&header.getUint32(22,true)===size)
    if(!n)manifest=summary(bytes,true)
    if(n>1)check(stillSize(bytes.buffer),"An image in this copy is damaged. Download a new copy.")
  }
  check(manifest&&offset===length&&end===start&&manifest.linked.length===count-2)
  for(const id of manifest.linked)check(names.has("photos/"+id+".webp"))
  return manifest.result
}
export async function checkExport(file:Blob,signal:AbortSignal){
  try{return await inspect(file,signal)}
  catch(err){
    signal.throwIfAborted()
    if(err instanceof Error&&[format,invalid,"Choose a Drape export up to 205 MB.","An image in this copy is damaged. Download a new copy."].includes(err.message))throw err
    throw new Error(invalid)
  }
}
