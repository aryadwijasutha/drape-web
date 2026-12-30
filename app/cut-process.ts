import {isolate,type Mark} from "./selection"
import type {Raster} from "./silhouette"

// One image per editing session. The source is cloned only for the first
// selection. Original pixels remain available for Restore and Hold original.
export type SelectJob={id:number;source?:Raster;marks:Mark[]}
export type SelectResult={id:number;mask:Uint8ClampedArray}
export function selectionProcessor(){
  let base:Raster|undefined
  return ({id,source,marks}:SelectJob):SelectResult=>{
    if(source)base=source
    if(!base)throw Error("A selection needs a source image.")
    return {id,mask:isolate(base,marks)}
  }
}
