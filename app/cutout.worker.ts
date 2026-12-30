import {selectionProcessor,type SelectJob} from "./cut-process"

const processSelection=selectionProcessor()
self.onmessage=({data}:MessageEvent<SelectJob>)=>{
  const result=processSelection(data)
  self.postMessage(result,{transfer:[result.mask.buffer]})
}
