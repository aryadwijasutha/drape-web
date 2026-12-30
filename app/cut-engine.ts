import {isolate,type Mark} from "./selection"
import type {Raster} from "./silhouette"

import type {SelectJob,SelectResult} from "./cut-process"
export {selectionProcessor,type SelectJob,type SelectResult} from "./cut-process"

function startWorker(){
  return new Worker(new URL("./cutout.worker.ts",import.meta.url),{type:"module"})
}
export function createSelectionEngine(source:Raster,spawn=startWorker,timeout=8000){
  let worker:Worker|undefined,sequence=0,waiting=false,disabled=false
  let timer:ReturnType<typeof setTimeout>|undefined
  function cancel(){
    sequence++
    clearTimeout(timer)
    worker?.terminate()
    worker=undefined
    waiting=false
  }
  function select(marks:Mark[],done:(mask:Uint8ClampedArray)=>void,fail:()=>void){
    if(waiting)cancel()
    const id=++sequence
    waiting=true
    const current=()=>waiting&&sequence===id
    function fallback(){
      if(!current())return
      clearTimeout(timer)
      worker?.terminate()
      worker=undefined
      disabled=true
      // A worker may be unavailable in a restricted browser. Keep the
      // identical algorithm, and allow a cancel before work starts.
      timer=setTimeout(()=>{
        if(!current())return
        waiting=false
        let result
        try{result=isolate(source,marks)}catch{fail();return}
        done(result)
      },0)
    }
    if(disabled){fallback();return}
    try{
      const first=!worker
      if(!worker)worker=spawn()
      worker.onmessage=({data}:MessageEvent<SelectResult>)=>{
        if(!current()||data?.id!==id||disabled)return
        if(!(data.mask instanceof Uint8ClampedArray)||data.mask.length!==source.width*source.height){
          fallback()
          return
        }
        clearTimeout(timer)
        waiting=false
        done(data.mask)
      }
      worker.onerror=e=>{e.preventDefault();fallback()}
      worker.onmessageerror=fallback
      timer=setTimeout(fallback,timeout)
      const job:SelectJob={id,marks}
      if(first)job.source={width:source.width,height:source.height,data:source.data}
      worker.postMessage(job)
    }catch{fallback()}
  }
  return {cancel,select}
}
