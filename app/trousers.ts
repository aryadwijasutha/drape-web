import type {Ring} from "./turn"
import type {Piece} from "./catalog"
import type {Shape} from "./closet"
import type {Cut} from "./fit"

// Outer ankle position, inner opening, growth per size unit of ease,
// knee allowance, proportion of the calf outline to keep, drape at thigh.
type LegStyle={outside:number;inside:number;growth:number;knee:number;calf:number;thigh:number}
const straight={outside:48,inside:11,growth:.86,knee:1.1,calf:.3,thigh:0}
const wide={outside:67,inside:3,growth:.56,knee:1.4,calf:.04,thigh:.7}
const styles:Record<string,LegStyle>={
  "Other pants":straight,
  "Jeans":{outside:47,inside:11,growth:.88,knee:1.2,calf:.25,thigh:.15},
  "Chinos":{outside:46.5,inside:12,growth:.77,knee:1.8,calf:.38,thigh:.35},
  "Dress trousers":{outside:49,inside:10.2,growth:.72,knee:.9,calf:.16,thigh:.18},
  "Linen trousers":{outside:53,inside:8,growth:.88,knee:1,calf:.11,thigh:.55},
  "Wide-leg trousers":wide,
  "Jumpsuit":wide,
  "Leggings":{outside:40.3,inside:17.7,growth:.3,knee:0,calf:.98,thigh:-1.1},
  "Joggers":{outside:42,inside:15,growth:.35,knee:4.6,calf:.86,thigh:.7},
  "Cargo pants":{outside:50,inside:10.5,growth:.72,knee:3.8,calf:.36,thigh:.9},
  "Shorts":{...straight,thigh:.6},
  "Athletic shorts":{...straight,thigh:1.15}
}
export function legStyle(p:Piece){
  return p.kind==="Jeans"&&/\bwide[ -]leg\b/i.test(p.name)?wide:styles[p.kind]??straight
}

// Interpolate the outside and inseam separately. Flare from the hip is
// gradual, even on a large build with close-fitting ankles.
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t
function smooth(y:number,a:number,b:number){
  const t=Math.min(1,Math.max(0,(y-a)/(b-a)))
  return t*t*(3-2*t)
}

export function legSections(p:Piece,m:Cut,s:Shape,side:number,seat:number,boot:boolean){
  const {hem,inner,outside,short,pad}=m
  const spec=legStyle(p)
  const hip=m.hip+4,depth=seat-2
  const tight=p.kind==="Leggings",jog=p.kind==="Joggers"
  const legWidth=(outside-inner)/2,mid=(outside+inner)/2
  const endW=boot?Math.max(legWidth,17.7):legWidth
  const endD=boot?Math.max(legWidth+2,20.3):legWidth+2
  const kneeW=Math.max(15.6+s.thigh*.16+pad*.12,legWidth+spec.knee,15.3+spec.knee+pad*.3)
  const kneeD=Math.max(kneeW+1,18.8+s.thigh*.15+pad*.11)
  const kneeX=Math.max(29,kneeW+3)
  const knee=kneeX+kneeW
  const rows:Ring[]=[]
  function row(y:number,x:number,z:number,w:number,d:number){rows.push([y,x*side,z,w,d])}
  // Keep the shared seat, crotch and inner leg rows even on very short
  // hems. The rig uses those rows to join the two panels.
  for(const y of [319,346,360,375,394,416,436]){
    if(y>360&&y>=hem-3)break
    const t=smooth(y,319,454)
    const outer=lerp(hip,knee,t)+(spec.thigh+s.thigh*.38)*Math.sin(Math.PI*t)
    const inseam=Math.max(0,(kneeX-kneeW)*smooth(y,347,455))
    row(y,(outer+inseam)/2,lerp(-1,2.6,t),(outer-inseam)/2,lerp(depth,kneeD,t))
  }
  if(short){
    const tip=rows.at(-1)!
    const ease=p.kind==="Athletic shorts"?1.8:.85
    const target=Math.min(hip+1,Math.max(hip-8,s.hip+(p.kind==="Athletic shorts"?3:1)+pad*.6))
    const gap=Math.min(4,Math.max(1,Math.abs(tip[1])-tip[3]+1))
    for(let i=1;i<rows.length;i++){
      const y=rows[i][0],u=smooth(y,340,hem)
      const outer=lerp(hip,target,u),inside=u*gap
      rows[i]=[y,side*(outer+inside)/2,0,(outer-inside)/2,lerp(depth,seat-4,u)]
    }
    row(hem,(target+gap)/2,0,(target-gap)/2,seat-4+ease)
    return rows
  }
  row(453,kneeX,2.7,kneeW,kneeD)
  const calf=Math.max(18.2+s.thigh*.33+pad*.12,legWidth)
  const fullness=Math.max(0,legWidth-25)
  const width=(y:number,anatomy:number)=>{
    const plain=lerp(kneeW,endW,smooth(y,452,hem))
    const visible=spec.calf
    return Math.max(anatomy-.55,lerp(plain,anatomy,visible))
  }
  for(const [y,z,shape] of [[470,.5,16.3],[493,-2.3,calf],[510,-2.8,calf-.45],[539,-1.6,14.6],[567,-.7,12.3]]){
    if(y>=hem-9)break
    const x=lerp(kneeX,mid,smooth(y,452,hem))
    const w=width(y,shape)+(jog&&y>493?1.3:0)
    row(y,x,z,w,w+(tight?2.9:Math.max(1.5,2.6-fullness*.1)))
  }
  const stack=Math.min(1,m.compression)
  if(jog&&hem-20>rows.at(-1)![0]+2){
    row(hem-20,mid,-.4,endW+3.8,endD+4.2)
    row(hem-14,mid,0,endW+.6,endD+.5)
  }
  row(hem-6,mid,0,endW+(jog?.35:.25+stack),endD+.3+stack)
  row(hem,mid,0,endW,endD)
  return rows
}
