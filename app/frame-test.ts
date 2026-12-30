import type {Tier} from "./graphics"

export const duration=30000
export type RotationSample={meanWork?:number;median:number;average:number;p95:number;frames:number;elapsed:number}
export type Result=RotationSample&{adaptiveFrames?:number;software:boolean;tier:Tier;width:number;height:number}
export type Update={remaining:number}|{result:Result}|{interrupted:string}
const one=(n:number)=>Math.round(n*10)/10

// One timestamp per submitted render. Delayed frames stay in the results.
// Count intervals, not requestAnimationFrame callbacks or the initial still.
export function frameTest(){
  const dt:number[]=[]
  let work=0,timed=0
  let first:number|undefined,previous:number|undefined
  return {
    phase(now:number){
      if(first===undefined)first=now
      return Math.min(1,Math.max(0,now-first)/duration)
    },
    submitted(now:number,cost?:number):RotationSample|undefined{
      if(previous===undefined){previous=now;return}
      if(now<=previous)return
      if(cost!==undefined&&Number.isFinite(cost)&&cost>=0){work+=cost;timed++}
      dt.push(now-previous)
      previous=now
      if(first===undefined||now-first<duration)return
      const elapsed=dt.reduce((a,b)=>a+b,0)
      if(elapsed<duration)return
      const sorted=dt.slice().sort((a,b)=>a-b),n=sorted.length
      const middle=(sorted[Math.floor((n-1)/2)]+sorted[Math.floor(n/2)])/2
      return {meanWork:timed?one(work/timed):undefined,median:one(1000/middle),average:one(1000*n/elapsed),p95:one(sorted[Math.ceil(n*.95)-1]),frames:n+1,elapsed}
    }
  }
}
