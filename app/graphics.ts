export const modes=["Auto","Performance","High quality"] as const
export type Mode=typeof modes[number]
export type Tier="performance"|"balanced"|"high"
export const settingKey="drape:graphics:v1"
export const graphicsEvent="drape:graphics-change"
let inMemory:Mode|undefined
export function saveGraphics(value:Mode){
  let persisted=true
  try{localStorage.setItem(settingKey,value);inMemory=undefined}catch{persisted=false;inMemory=value}
  window.dispatchEvent(new Event(graphicsEvent))
  return persisted
}
export function storedMode():Mode{
  if(inMemory)return inMemory
  try{
    const saved=localStorage.getItem(settingKey)
    return modes.find(m=>m===saved)??"Auto"
  }catch{return "Auto"}
}
export function tierFor(mode:Mode,economy:boolean,software:boolean):Tier{
  if(software||mode==="Performance")return "performance"
  if(mode==="High quality")return "high"
  return economy?"performance":"balanced"
}
export function animate(mode:Mode,tier:Tier,reduced:boolean,rest:boolean,override?:boolean){
  return override??(!reduced&&tier!=="performance"&&(mode==="High quality"||!rest))
}
export const levels={
  performance:{tex:300,interval:40,steps:4.9,pleats:10,spacing:16,sides:[40,8,16,28],min:40,max:64},
  balanced:{tex:450,interval:32,steps:3.2,pleats:7,spacing:12,sides:[64,12,22,40],min:64,max:102},
  high:{tex:600,interval:21,steps:2.4,pleats:5,spacing:9,sides:[84,16,28,52],min:90,max:144}
}
export function bufferSize(tier:Tier,height:number,ratio:number,software:boolean){
  const {min,max}=levels[tier]
  const scale=tier==="performance"?1:tier==="balanced"?1.35:1.8
  const units=Math.min(software?54:max,Math.max(min,Math.ceil(height*Math.max(scale,ratio||1)/11)))
  return {width:units*6,height:units*11}
}
// Keep the projection and aspect ratio identical. The model, texture
// dimensions and stationary frame are never downsampled by this policy.
export function turnBuffer(tier:Tier,height:number,ratio:number,software:boolean,moving:boolean,adaptive=false,underPressure=false){
  const still=bufferSize(tier,height,ratio,software)
  if(!moving||!software&&(!adaptive||tier==="high"))return still
  // Rasterizing on the CPU already uses a smaller moving canvas. A
  // sustained slow turn in Auto gets one further step, down to 144 x 264.
  const lighter=software&&adaptive&&underPressure&&tier==="performance"
  const units=Math.max(lighter?24:30,Math.round(still.height/11*(lighter?.6:software?.75:.8)))
  return {width:units*6,height:units*11}
}
// Ignore the first frame, tab switches and isolated stalls during an outfit change.
export function slowFrames(n:number,elapsed:number){
  if(elapsed>300||elapsed<=0)return 0
  return elapsed>56?n+1:Math.max(0,n-2)
}

// Watch the cadence of submitted turns only. A single hitch, a low idle
// frame rate or a background tab must not change a still fitting preview.
export function turnBudget(){
  let last:number|undefined,pressure=0,light=false
  const reset=()=>{last=undefined;pressure=0;light=false}
  return {
    reset,
    next(now:number,eligible:boolean){
      if(!eligible){reset();return false}
      const dt=last===undefined?0:now-last
      last=now
      if(!light){
        if(dt<=0||dt>300)pressure=0
        else pressure=dt>36?pressure+1:Math.max(0,pressure-2)
        if(pressure>=6)light=true
      }
      // Switch at most once during this turn. Repeatedly resizing a
      // WebGL canvas mid-drag can cost more than the pixels it saves.
      return light
    }
  }
}