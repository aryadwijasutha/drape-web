import type {Piece} from "./catalog"
export type PhotoList={pieces:Piece[];trash?:Piece[];wishes:{item:Piece}[]}
export type PhotoTotals={files:number;bytes:number;linked:number;missing:number;other:number}
export function photoIds(data:PhotoList){
  const ids=new Set<string>()
  for(const p of [...data.pieces,...(data.trash??[]),...data.wishes.map(w=>w.item)]){
    if(p.sample)continue
    if(p.photo)ids.add(p.photo)
    if(p.rear?.image)ids.add(p.rear.image)
  }
  return ids
}
// Count only image reads of this wardrobe in the browser's current timing
// buffer. The UI receives totals, never a list of item IDs or addresses.
type Timing=Pick<PerformanceResourceTiming,"name"|"initiatorType"|"transferSize">
export function transferTotals(data:PhotoList,origin:string,list:Timing[]){
  const ids=photoIds(data),seen=new Set<string>()
  let bytes=0,reads=0,unknown=0
  for(const entry of list){
    if(entry.initiatorType!=="img")continue
    let url:URL
    try{url=new URL(entry.name)}catch{continue}
    const key=url.searchParams.get("image")
    if(url.origin!==origin||url.pathname!=="/api/wardrobe"||!key||!ids.has(key))continue
    reads++
    seen.add(key)
    if(Number.isSafeInteger(entry.transferSize)&&entry.transferSize>0)bytes+=entry.transferSize
    else unknown++
  }
  return {bytes,reads,distinct:seen.size,unknown}
}
