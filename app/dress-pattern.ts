import type {Ring} from "./turn"

// Front edge in model units. Match the facing to the actual cut line.
export function neckEdge(kind:string,x:number){
  switch(kind){
    case "Sundress":return 151-.007*x*x-1.65*Math.max(0,Math.abs(x)-19)**1.5
    case "Midi dress":return 146-.001*x*x-1.52*Math.max(0,Math.abs(x)-21)**1.6
    case "Maxi dress":return 164-1.82*Math.abs(x)
    case "Jumpsuit":return 162-1.91*Math.abs(x)
    case "Evening dress":return 154-.044*(x-3)**2+.8*Math.sin(x/5)
    case "Romper":return 145-.046*x*x
    case "Abaya":return 126-.016*x*x
    default:return 134-x*x*.03
  }
}

// Horizontal pattern sections connect seat to hem. Account for the wide
// lower leg in fitted skirts, even on an avatar with narrow hips.
export function skirtPanels(kind:string,rings:Ring[],hem:number,outer:number){
  const [,x,,seat,depth]=rings.at(-1)!
  const dress=kind==="Evening dress",slip=kind==="Satin skirt",narrow=kind==="Pencil skirt"
  const end=Math.max(outer,narrow?56:0)
  const panel=(t:number,r:number,d:number):Ring=>[327+t*(hem-327),x,t-1,r,d]
  const levels:Ring[]=[]
  for(const t of [.16,.36,.59,.81,1]){
    const bias=dress?t**3.5:slip?t**1.85:kind==="Maxi dress"?t**1.44:kind==="Abaya"?t**1.21:t
    const gather=dress?Math.min(6,Math.max(0,seat-60))*Math.sin(t*Math.PI):0
    const width=seat+(end-seat)*bias-gather
    const depthAt=depth+(end-seat)*bias*(narrow?.28:.57)-gather*.6
    levels.push(panel(t,width,Math.max(depthAt,40)))
  }
  return [...rings,...levels]
}

export function skirtStyle(kind:string){
  switch(kind){
    case "Pencil skirt":return {count:4,lift:.32}
    case "Mini skirt":return {count:5,lift:.78}
    case "Midi skirt":case "Maxi skirt":return {count:16,lift:4.2,pleat:true}
    case "Satin skirt":return {count:6,lift:4.9,bias:true}
    case "Evening dress":return {count:7,lift:5.8,bias:true}
    case "Abaya":return {count:9,lift:4.4}
    case "Sundress":return {count:11,lift:6.2}
    case "Maxi dress":return {count:12,lift:5.9}
    default:return {count:9,lift:5.8}
  }
}
