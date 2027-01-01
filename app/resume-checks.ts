// Coalesce background refreshes while preserving one trailing check.
// This only schedules reads. A pending edit is never submitted again.
type Options={
  allowed:()=>boolean
  read:(full:boolean)=>Promise<void>
  now?:()=>number
  delay?:(callback:()=>void,ms:number)=>()=>void
}
export function resumeChecks({allowed,read,now=()=>performance.now(),delay=(fn,ms)=>{
  const id=setTimeout(fn,ms)
  return ()=>clearTimeout(id)
}}:Options){
  let stamp=-Infinity
  let pending=false,full=false,inFlight=false,disposed=false,epoch=0
  let cancelTimer:(()=>void)|undefined
  function flush(){
    if(disposed||inFlight||!pending||!allowed())return
    const remaining=full?0:stamp+800-now()
    if(remaining>0){
      cancelTimer??=delay(()=>{cancelTimer=undefined;flush()},Math.ceil(remaining))
      return
    }
    cancelTimer?.();cancelTimer=undefined
    const force=full,token=epoch
    pending=false;full=false;inFlight=true;stamp=now()
    const done=()=>{
      if(epoch!==token)return
      inFlight=false
      flush()
    }
    void read(force).then(done,done)
  }
  function request(force=false){
    if(disposed)return
    pending=true
    full||=force
    flush()
  }
  function reset(){
    epoch++
    cancelTimer?.();cancelTimer=undefined
    pending=false;full=false;inFlight=false;stamp=-Infinity
  }
  return {request,flush,reset,dispose(){disposed=true;reset()}}
}
