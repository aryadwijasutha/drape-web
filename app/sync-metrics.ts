// Counts and durations stay in the current tab. Never keep response bodies,
// account references, URLs, headers, filenames or item data in a sample.
export type SyncKind="refresh"|"save"|"unchanged"|"conflict"|"read-error"|"write-error"
export type SyncSample={kind:SyncKind;ms:number;bytes:number}
export function appendSample(list:SyncSample[],kind:SyncKind,ms:number,bytes=0){
  if(!Number.isFinite(ms)||ms<0||!Number.isSafeInteger(bytes)||bytes<0)return list
  return [...list.slice(-99),{kind,ms:Math.round(ms),bytes}]
}
function p95(values:number[]){
  if(values.length<20)return
  return [...values].sort((a,b)=>a-b)[Math.ceil(.95*values.length)-1]
}
export function inspectSync(list:SyncSample[]){
  const full=list.filter(x=>x.kind==="refresh"||x.kind==="save")
  const resume=list.filter(x=>x.kind==="unchanged")
  const conflicts=list.filter(x=>x.kind==="conflict").length
  const writes=conflicts+list.filter(x=>x.kind==="save"||x.kind==="write-error").length
  const errors=list.filter(x=>x.kind==="write-error"||x.kind==="read-error").length
  const latest=full.at(-1)
  return {
    full:full.length,latest,unchanged:resume.length,lastCheck:resume.at(-1),errors,writes,conflicts,
    p95Size:p95(full.map(x=>x.bytes)),p95Ms:p95(full.map(x=>x.ms)),
    conflictRate:writes?Math.round(conflicts*1000/writes)/10:undefined
  }
}
export function byteSize(n:number){
  if(n<1000)return n+" B"
  if(n<1e6)return (n/1000).toFixed(1)+" KB"
  return (n/1e6).toFixed(2)+" MB"
}
export function elapsed(n:number){
  return n<1000?n+" ms":(n/1000).toFixed(2)+" s"
}
export async function readSync<T>(response:Response){
  const buffer=await response.arrayBuffer()
  const data=JSON.parse(new TextDecoder().decode(buffer)) as T
  return {data,bytes:buffer.byteLength}
}
