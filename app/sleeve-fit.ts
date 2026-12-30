import type {Ring} from "./turn"

// Sample both axes, including the arm center as it approaches the wrist.
export function sectionAt(rows:Ring[],y:number):Ring|undefined{
  const i=rows.findIndex(r=>r[0]>=y)
  if(i<0||y<rows[0][0])return
  const b=rows[i]
  if(y===b[0])return [...b]
  const a=rows[i-1],t=(y-a[0])/(b[0]-a[0])
  const at=(k:number)=>a[k]+(b[k]-a[k])*t
  return [y,at(1),at(2),at(3),at(4)]
}

// The cuff position is a design preference. The sleeve must still contain
// the arm. Keep its planned size, moving its axis toward the arm before
// enlarging the garment. Use the spare radius to limit the eccentricity.
export function enclose(rows:Ring[],arm:Ring[],margin:number){
  const levels=new Set(rows.map(r=>r[0]))
  for(const [y] of arm)if(y>rows[0][0]&&y<rows.at(-1)![0])levels.add(y)
  return [...levels].sort((a,b)=>a-b).map((y):Ring=>{
    const ring=sectionAt(rows,y)!,inside=sectionAt(arm,y)
    if(!inside)return ring
    const [,x,z,w,d]=inside
    const rx=Math.max(ring[3],w+margin),rz=Math.max(ring[4],d+margin)
    const dx=ring[1]-x,dz=ring[2]-z
    const shift=Math.hypot(dx/w,dz/d)
    const room=Math.min((rx-margin)/w,(rz-margin)/d)-1
    const keep=shift?Math.min(1,Math.max(0,room/shift)):1
    return [y,x+dx*keep,z+dz*keep,rx,rz]
  })
}

// Retain a narrow overlap under each cuff. All rings use the same shoulder
// and elbow weights, including a long inner sleeve under a short outer shirt.
export function belowCuff(rows:Ring[],cuff:number){
  const y=Math.min(rows.at(-1)![0]-4,cuff-7)
  const edge=sectionAt(rows,y)
  if(!edge)return rows
  return [edge,...rows.filter(r=>r[0]>y)]
}
