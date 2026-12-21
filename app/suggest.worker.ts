import {suggest,type RequestLook} from "./complete"
self.onmessage=(event:MessageEvent<RequestLook>)=>{
  self.postMessage(suggest(event.data))
}
