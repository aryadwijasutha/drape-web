import type {Ring} from "./turn"

// Precompute how each free panel vertex overlaps the thigh, knee and
// ankle. Everything here is in the hip's coordinates. Each row remains
// a single panel even when the legs move in opposite directions.
type Point={i:number;x:number;z:number;amount:number;y?:number}
type Transform=number[]
const between=(v:number,a:number,b:number)=>{
  const t=Math.max(0,Math.min(1,(v-a)/(b-a)))
  return t*t*(3-2*t)
}
export function freePanel(points:Point[],leg?:Ring[]){
  const rows=points.map(p=>{
    const y=p.y
    if(!leg||!y||y<284)return
    let i=1
    while(i<leg.length-1&&leg[i][0]<y)i++
    const a=leg[i-1],b=leg[i]
    const t=Math.min(1,Math.max(0,(y-a[0])/(b[0]-a[0]||1)))
    const sample=(k:number)=>a[k]+(b[k]-a[k])*t
    return {y:630-y,cx:Math.abs(sample(1)),cz:sample(2),rx:sample(3),rz:sample(4),
      knee:between(y,334,445),foot:between(y,455,574),start:between(y,284,304)}
  })
  const contact=rows.some(Boolean)
  let previous=NaN
  return (pos:{setX:(i:number,x:number)=>unknown;setZ:(i:number,z:number)=>unknown;needsUpdate:boolean},sway:number,relative:Transform[])=>{
    if(!contact&&sway===previous)return
    previous=sway
    const [L,R,l,r]=relative
    for(let j=0;j<points.length;j++){
      const {x,z,i,amount}=points[j],angle=amount*sway
      let u=x+z*angle-.5*x*angle*angle,v=z-x*angle-.5*z*angle*angle
      const row=rows[j]
      if(row){
        const {y,cx,cz,rx,rz,knee,foot,start}=row
        // The feet stay planted independently of the hip tilt. Interpolate
        // their transforms using the same weights as the legs underneath.
        const thigh=knee-foot
        const leftX=(1-knee)*-cx+thigh*(-cx*L[0]+y*L[4]+cz*L[8]+L[12])+foot*(-cx*l[0]+y*l[4]+cz*l[8]+l[12])
        const rightX=(1-knee)*cx+thigh*(cx*R[0]+y*R[4]+cz*R[8]+R[12])+foot*(cx*r[0]+y*r[4]+cz*r[8]+r[12])
        const leftZ=(1-knee)*cz+thigh*(-cx*L[2]+y*L[6]+cz*L[10]+L[14])+foot*(-cx*l[2]+y*l[6]+cz*l[10]+l[14])
        const rightZ=(1-knee)*cz+thigh*(cx*R[2]+y*R[6]+cz*R[10]+R[14])+foot*(cx*r[2]+y*r[6]+cz*r[10]+r[14])
        const dx=.5*(rightX-leftX),dz=.5*(rightZ-leftZ)
        const midX=.5*(rightX+leftX),midZ=.5*(rightZ+leftZ)-cz
        const length=Math.sqrt(u*u+v*v)
        if(length>1){
          const nx=u/length,nz=v/length
          // Support of the two elliptical leg sections along this ray.
          // Leave a soft margin at the cloth surface without inflating
          // the opposite side or losing the silhouette of wide skirts.
          const reach=Math.abs(dx*nx+dz*nz)+cz*nz+Math.sqrt((nx*rx)**2+(nz*rz)**2)
          const contact=reach+3.3+foot*1.5-length
          if(contact>-3){
            const pressure=start*(contact<3?(contact+3)**2/12:contact)
            u+=pressure*nx
            v+=pressure*nz
          }
        }
        u+=midX
        v+=midZ
      }
      pos.setX(i,u)
      pos.setZ(i,v)
    }
    pos.needsUpdate=true
  }
}
