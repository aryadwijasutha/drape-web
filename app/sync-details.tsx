"use client"
import {Activity,ChevronDown} from "lucide-react"
import {inspectSync,byteSize,elapsed,type SyncSample} from "./sync-metrics"

export function SyncDetails({list,reset}:{list:SyncSample[];reset:()=>void}){
  const {full,latest,unchanged,lastCheck,errors,conflicts,writes,conflictRate,p95Size,p95Ms}=inspectSync(list)
  const pair=(x:SyncSample)=>byteSize(x.bytes)+" · "+elapsed(x.ms)
  return <details className="sync-info">
    <summary><Activity size={19}/>Sync details<ChevronDown size={18}/></summary>
    <p>Up to 100 recent requests in this tab. Sizes cover the response before compression. Photos are fetched separately.</p>
    {!list.length?<p>Refresh to check the current wardrobe.</p>:<>
      <dl>
        <div><dt>Last full response</dt><dd>{latest?pair(latest):"None yet"}</dd></div>
        <div><dt>Unchanged checks</dt><dd>{unchanged}</dd></div>
        {lastCheck&&<div><dt>Last unchanged check</dt><dd>{pair(lastCheck)}</dd></div>}
        <div><dt>Conflicting saves</dt><dd>{writes?conflicts+" of "+writes+" · "+conflictRate+"%":"No saves yet"}</dd></div>
        <div><dt>Other failed requests</dt><dd>{errors}</dd></div>
        {p95Size!==undefined&&p95Ms!==undefined&&<>
          <div><dt>95th percentile size</dt><dd>{byteSize(p95Size)}</dd></div>
          <div><dt>95th percentile time</dt><dd>{elapsed(p95Ms)}</dd></div>
        </>}
      </dl>
      <p>{full<20?full+" of 20 full responses needed for percentile estimates.":"Percentiles cover "+full+" full loads and saves. Save times include any uploads."} Conflicts include saves that need another review.</p>
      <button type="button" className="text" onClick={reset}>Clear sync details</button>
    </>}
    <p>These counts reset when you sign out or reload. Clearing them leaves your wardrobe intact.</p>
  </details>
}
