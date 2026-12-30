import type {Piece} from "./catalog"
import type {Shape} from "./closet"
import type {clothing} from "./fit"

const unit=(v:number)=>Math.max(0,Math.min(1,v))
const fabric={
  tailored:{give:.18,weight:.78},denim:{give:.12,weight:.68},woven:{give:.25,weight:1.04},
  jersey:{give:.65,weight:.92},knit:{give:.74,weight:1.02},fluid:{give:.35,weight:1.28},
  sport:{give:.91,weight:.44}
}
export type FabricFamily=keyof typeof fabric
export const fabricNames:Record<FabricFamily,string>={
  woven:"Woven",jersey:"Jersey",knit:"Knit",fluid:"Fluid",tailored:"Structured",denim:"Denim",sport:"Stretch sportswear"
}
export const fabricFamilies=Object.keys(fabricNames) as [FabricFamily,...FabricFamily[]]
const types:Record<string,FabricFamily>={}
for(const [name,kinds] of Object.entries({
  denim:["Jeans","Denim jacket","Cargo pants"],
  tailored:["Chinos","Blazer","Dress trousers","Suit & tie","Pencil skirt","Coat"],
  knit:["Knit top","Sweater","Hoodie","Cardigan","Joggers"],
  jersey:["T-shirt","Crop top","Tank top","Polo shirt","Camisole"],
  sport:["Leggings","Athletic top","Athletic shorts"],
  fluid:["Satin skirt","Blouse","Linen trousers","Wide-leg trousers","Evening dress","Sundress","Maxi dress","Abaya","Maxi skirt"]
}))for(const kind of kinds)types[kind]=name as keyof typeof fabric

export function fabricFor(kind:string,override?:FabricFamily){
  if(override&&Object.hasOwn(fabric,override))return override
  return Object.hasOwn(types,kind)?types[kind]:"woven"
}
// A back yoke belongs to a shirt or a denim jacket. A continuous knit
// body, a tank and a dress should not all show that same horizontal line.
export function hasYoke(kind?:string){
  return kind==="Dress shirt"||kind==="Oxford shirt"||kind==="Batik shirt"||kind==="Camp shirt"||kind==="Overshirt"||kind==="Denim jacket"
}

// At the same clearance a rigid front spans the lower contour more
// than a soft knit. As a top widens both hang away from the body.
// Use the same family as surface folds. Resolve once per garment.
export function panelEase(kind:string,free:number,override?:FabricFamily){
  const {give,weight}=fabric[fabricFor(kind,override)]
  const bridge=unit(1-give*1.06-Math.max(0,weight-.78)*.6)
  return free*(.72+.28*free)+bridge*.68*(1-free)
}

// A local response for the preview, based on cut and available ease.
// These coefficients are art direction, not measurements of textile elasticity.
export function clothResponse(p:Piece,s:Shape,m:ReturnType<typeof clothing>){
  const family=fabricFor(p.kind,p.fabricFamily)
  const {give,weight}=fabric[family]
  const gap=(field:"chestCm"|"waistCm"|"hipsCm",fallback:number)=>{
    const a=p.garment?.[field],b=s.body?.[field]
    return a&&b?unit((4-(a-b))/13):fallback
  }
  const chest=gap("chestCm",m.pull)
  const waist=gap("waistCm",m.bottom?m.pull:chest*.55)
  const hip=gap("hipsCm",waist*.58)
  const slack=unit((m.pad-(m.layer?5:0))/18)
  const gather=(m.tuck?1:m.front?.83:0)*(.22+slack*.92)*(1-waist)
  const sleeve=p.garment?.sleeveCm
  const length=s.body?.heightCm??(s.woman?165:175)
  const excess=sleeve?unit((sleeve/length-.334)*18):unit(.2+m.steps*.19)
  const bunch=m.rolled?.78:m.cuff>250?unit(excess+slack*.48):0
  return {family,custom:!!p.fabricFamily&&p.fabricFamily!==fabricFor(p.kind),give,weight,chest,waist,hip,slack,gather,bunch}
}
export type ClothResponse=ReturnType<typeof clothResponse>

const soft=(x:number)=>Math.exp(-x*x)
const ridge=(x:number)=>soft(x)-.72*soft(x-1.35)
// Sample once per vertex on garment rebuild. No per-frame cloth solver.
// Positive offsets gather cloth, negative offsets are kept above the body.
export function relief(r:ClothResponse,zone:"arm"|"body"|"seat",y:number,sin:number,cos:number,angle:number,end:number,frontTuck:boolean){
  const side=Math.abs(sin),front=unit(cos),d=end-y
  if(zone==="arm"){
    if(!r.bunch||d<4||d>80)return 0
    const offset=sin*6+cos*4
    const row=ridge((d-19+offset)/6)+.74*ridge((d-38-offset)/7)+.34*ridge((d-55+offset)/8)
    return r.weight*r.bunch*(1.5-.58*cos)*row*unit((d-4)/10)
  }
  if(zone==="seat"){
    if(y<270||y>336)return 0
    const pull=r.hip*(1-r.give*.55)
    const line=y-309+side*15-4*cos
    return (pull*1.82*ridge(line/5.8)+r.slack*.94*Math.cos(8*angle+.047*y)*soft((y-299)/24))*unit((y-270)/14)*unit((336-y)/12)*r.weight
  }
  if(y<151||y>255)return 0
  const line=y-196+side*side*20+cos*4
  const pull=(1-.63*r.give)*r.chest*side
  const diagonal=pull*2.26*(ridge(line/5.7)+.69*ridge((line-15)/5.9))
  const belt=r.waist*(1-.44*r.give)*ridge((y-236-6*side)/5.5)
  const fan=r.gather*(frontTuck?front**4:1)*soft((y-237)/18)
  const pleat=1.35+.99*Math.cos(10*angle+sin*(256-y)*.078)+.44*Math.sin(6*angle-.17*y)
  return r.weight*(diagonal+belt+fan*pleat)*unit((255-y)/10)*unit((d-3)/10)
}
