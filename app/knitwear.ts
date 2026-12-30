import {accessoryFit} from "./accessory-size"
import {sockHeight} from "./extra-types"
import {palette,type Piece} from "./catalog"
import type {Ring,Surface} from "./turn"
type Add=(c:string,rows:Ring[],opt?:Partial<Surface>)=>void

export const cuffLevel=(item:Piece)=>589-sockHeight(item.kind)*(accessoryFit(item.kind,item.garment)?.factor??1)

// The shaft samples the actual calf, including changes from the avatar
// builder. Vary height at the cuff only, keeping the foot on the floor.
export function sockShaft(item:Piece,leg:Ring[],add:Add,hem=0,boots=false){
  const cuff=cuffLevel(item)
  // Trousers bend through a different set of rings at the knee. Omit
  // hidden knit from that joint and tuck the exposed part under the hem.
  const top=Math.max(cuff,hem-3),end=boots?549:594
  if(top>=end-.5)return
  const color=palette[item.color]
  function ring(y:number,pad=1):Ring{
    const j=leg.findIndex(row=>row[0]>=y)
    const b=leg[j<0?leg.length-1:j],a=j>0?leg[j-1]:b
    const t=a===b?0:(y-a[0])/(b[0]-a[0])
    const at=(k:number)=>a[k]+(b[k]-a[k])*t
    return [y,at(1),at(2),at(3)+pad,at(4)+pad]
  }
  const attr:Partial<Surface>={joint:"leg",accessoryId:item.id,texture:item.id,material:item.kind}
  const full=[ring(top),...leg.filter(([y])=>y>top&&y<end).map(([y])=>ring(y)),ring(end)]
  add(color,full,{...attr,pattern:item.pattern})
  // The ribbed top and stripes remain at their measured height.
  if(top!==cuff||end-top<3)return
  const band=Math.min(13,(594-top)*.38,(end-top)*.72)
  add(color,[ring(top-.5,1.05),ring(top+.7,1.7),ring(top+band,1.6),ring(top+band+.6,1)],{...attr,finish:"rib"})
  if(item.pattern==="Striped"){
    const stripe=item.id==="crews"||item.id==="w-crews"?palette.Green:item.color==="White"?palette.Navy:palette.Cream
    for(const t of [.21,.62])add(stripe,[ring(top+t*band,1.95),ring(top+(t+.17)*band,1.95)],{...attr,texture:undefined})
  }
}

// Hand pieces follow the same forearm joint and palm coordinates as the
// sculpt. Expose the lower fingers only for the fingerless design.
export function gloveShell(q:Piece,wrist:number,add:Add,occupied:number[]=[]){
  const c=palette[q.color],half=q.kind==="Fingerless gloves",mitt=q.kind==="Mittens"
  const scale=accessoryFit(q.kind,q.garment)?.factor??1
  const attr:Partial<Surface>={joint:"arm",accessoryId:q.id,texture:q.id,material:q.kind,pattern:q.pattern}
  const edge=c==="#242425"?"#47474a":"#3a302b"
  for(const side of [-1,1]){
    const x=wrist*side,spread=mitt?1.12:1
    function draw(rows:Ring[],finish?:Surface["finish"],trim=false){
      add(trim?edge:c,rows.map(([y,u,z,w,d]):Ring=>{
        const grade=1+(scale-1)*Math.min(1,Math.max(0,(y-318)/13))
        // Pull the band below a watch or bracelet on this wrist only.
        const level=occupied.includes(side)&&y<328?320+(y-313)*8/15:y
        return [level,x+side*u*grade,7+(z-7)*grade,w*grade,d*grade]
      }),{...attr,finish,texture:trim?undefined:q.id})
    }
    draw([[313,0,6,9.7,11],[319,0,6,10.2,11.6],[329,0,6.3,10.6*spread,13.2],[338,-.2,7,10.3*spread,14.4],
      [345,-.4,7.65,9.9*spread,13.8],[351,-1,8,8.4*spread,12.8],[354,-1,8,7.8*spread,12.6]])
    draw([[313,0,6,10.3,11.6],[315,0,6,11.2,12.2],[325,0,6,11.3,12.6],[327,0,6,10.7,12.8]],"rib")
    draw([[325,0,6,11.45,12.75],[326,0,6,11.4,12.9]],undefined,true)
    draw([[328,-4,13,4.8,4.6],[338,-6,14,6.4,6.2],[345,-8,16,5.7,5.4],
      ...(half?[[347,-8.4,16,5.4,5] as Ring]:[[352,-10,18,4.8,4.5],[356,-11,18,1.25,1.1]] as Ring[])])
    if(mitt){
      draw([[347,-.6,8,10.7,15],[357,-1.3,8.4,10,14.6],[369,-2.8,8.8,8.1,12],[376,-4.4,9,5.3,8.5],[380,-5,9,1,1.4]],"woven")
    }else for(let i=0;i<4;i++){
      const z=.05+5.27*i,tip=[370,376,378.5,374.5][i],end=half?354+(i===0?0:2):tip
      draw([[345,0,z,5.95,3.5],[351,-.5,z,5,3.4],...(half?[[end,-1.1,z,4.8,3.3]] as Ring[]:
        [[end-10,-1.65,z+.2,4.2,3.15],[end-4,-3.2,z+.8,3.7,2.85],[end-1,-4.6,z+1,2.7,2.3],[end,-5,z+1,1,1]] as Ring[])])
    }
  }
}
