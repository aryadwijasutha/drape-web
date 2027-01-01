import {byteSize,elapsed} from "./sync-metrics"

export type TimingRow=Pick<PerformanceResourceTiming,"name"|"startTime"|"responseEnd"|"transferSize"|"encodedBodySize">
export type Startup={
  first:number
  detailed?:number
  page?:number
  software:boolean
  assets?:{count:number;encoded:number;transferred:number;missing:number}
}

// Same-origin assets only. Keep totals, never resource names, search
// parameters, wardrobe API responses, or any browser identifiers.
export function assetTotals(rows:TimingRow[],origin:string,start:number,end:number){
  let count=0,encoded=0,transferred=0,missing=0
  for(const row of rows){
    if(!Number.isFinite(row.startTime)||row.startTime<start||!Number.isFinite(row.responseEnd)||row.responseEnd<row.startTime||row.responseEnd>end)continue
    let path:URL
    try{path=new URL(row.name)}catch{continue}
    if(path.origin!==origin||path.protocol==="blob:"||path.pathname.startsWith("/api/")||
       !/\.(m?js|css|glb|woff2?|webp|avif|png|jpe?g|svg)$/i.test(path.pathname))continue
    count++
    if(Number.isSafeInteger(row.transferSize)&&row.transferSize>0)transferred+=row.transferSize
    if(Number.isSafeInteger(row.encodedBodySize)&&row.encodedBodySize>0)encoded+=row.encodedBodySize
    else missing++
  }
  return count?{count,encoded,transferred,missing}:undefined
}

// A fresh direct rotation link can measure navigation time. Ordinary
// sessions and SPA transitions only time this activation of the model.
export function directTrial(navigation?:string,current?:string){
  if(!navigation||navigation!==current)return false
  try{
    const url=new URL(navigation)
    return url.pathname==="/demo"&&url.searchParams.get("view")==="rotation"
  }catch{return false}
}
export function startReading(start:number,page:boolean){
  let first:number|undefined,full=false
  return (now:number,detail:boolean,software:boolean,assets?:()=>Startup["assets"]):Startup|undefined=>{
    if(!Number.isFinite(now)||now<start||full||first!==undefined&&!detail)return
    first??=now
    full=detail
    let totals:Startup["assets"]
    try{totals=assets?.()}catch{ /* Some browsers limit resource timing. */ }
    return {
      first:Math.round(first-start),software,
      ...(page?{page:Math.round(first)}:{}),
      ...(detail?{detailed:Math.round(now-start)}:{}),
      ...(totals?{assets:totals}:{})
    }
  }
}
export function startupText(s:Startup){
  const a=s.assets
  return [
    "3D start · "+(s.software?"software":"WebGL"),
    "First draw "+elapsed(s.first)+(s.page!==undefined?" · "+elapsed(s.page)+" from navigation":""),
    s.detailed!==undefined?"Detailed model "+elapsed(s.detailed)+" from 3D start":"Basic model drawn",
    a?a.count+" asset requests · "+byteSize(a.encoded)+" encoded · "+byteSize(a.transferred)+" transferred"+(a.missing?" · "+a.missing+(a.missing===1?" size unknown":" sizes unknown"):""):"Resource sizes unavailable",
    "Observed assets since "+(s.page!==undefined?"navigation":"3D start")+". Cached files and browser limits affect totals."
  ].join("\n")
}
