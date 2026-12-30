// Sleeve, hem and cuff values are offsets in the avatar's local units.
// A measured length still wins. Changes to ease always preserve the inner
// panel needed to cover the body or the garment under this one.
type Pattern={sleeve:number;hem:number;cuff:number;shoulder:number;waist:number;chest:number}
const block=(sleeve:number,hem=0,cuff=0,shoulder=0,waist=0,chest=0):Pattern=>({sleeve,hem,cuff,shoulder,waist,chest})
const basic=block(194)
const cuts:Record<string,Pattern>={
  "T-shirt":basic,"Polo shirt":block(195,-1,-1.2,-.5,0,1),"Camp shirt":block(202,4,1.7,2,2,2),
  "Oxford shirt":block(239,8,.3,1,.3,1),"Dress shirt":block(314,13,-1,0,0,1),
  "Overshirt":block(314,16,1.5,3,3.5,4),"Batik shirt":block(207,10,.5,0,2.5,1),
  "Sweater":block(312,1,-1.1,3,3,4),"Hoodie":block(319,9,.8,5,5,7),
  "Tank top":block(0,-2,0,0,0,1),"Athletic top":block(0,4,0,0,.4,1),
  "Suit & tie":block(315,21,-.6,3,1.6,4),"Blouse":block(310,2,-.5,1,2,2),
  "Knit top":block(185,-8,-1.4,-1,0,0),"Tunic":block(224,0,2,1,1,1),
  "Crop top":block(189,0,-1),"Camisole":block(0,-6,0,0,0,1),
  "Jacket":block(313,-14,.5,2,1,4),"Denim jacket":block(311,-18,1.2,2,1.2,1),
  "Blazer":block(315,4,-1,3,0,0),"Coat":block(320,0,2,4,2,4),
  "Windbreaker":block(317,-2,0,4,2,5),"Cardigan":block(314,12,.3,1,.5,1)
}
export function topCut(kind:string){return cuts[kind]}
export function neckLine(kind:string,x:number){
  const w=Math.abs(x)
  switch(kind){
    case "Tank top":return 151-.061*x*x
    case "Athletic top":return 140-.04*x*x
    case "Camisole":return 158-1.63*w
    case "Knit top":return 146-.014*x*x-2.65*Math.max(0,w-17)**1.55
    case "Sweater":return 130-.022*x*x
    case "Hoodie":return 136-.76*w
    case "Tunic":return 135-.032*x*x+Math.max(0,23-w*4.6)
    case "Crop top":return 138-.036*x*x
    default:return 134-.03*x*x
  }
}
export function armOpening(kind:string,x:number,y:number){
  const ax=Math.abs(x)
  if(kind==="Camisole")return ax>26+Math.max(0,y-142)**1.63*.104&&y<188
  if(kind==="Tank top")return ax>33+Math.max(0,y-133)**1.6*.108&&y<184
  if(kind==="Athletic top")return ax>28+Math.max(0,y-126)**1.4*.144&&y<179
  return false
}
export function layerGap(kind:string,y:number,width:number){
  if(kind==="Cardigan")return width*.68+Math.max(0,(181-y)*.19)
  if(kind==="Blazer"||kind==="Coat")return width*.85+Math.max(0,(185-y)*.125)+Math.max(0,(y-263)*.056)
  return width
}

const paths=new Map<string,string>()
export function necklinePath(k:string){
  const cached=paths.get(k)
  if(cached)return cached
  const path=Array.from({length:17},(_,i)=>{
    const x=(i-8)*23/8
    return `L${x} ${Math.max(119,neckLine(k,x)).toFixed(2)}`
  }).join("")+"L23 119"
  paths.set(k,path)
  return path
}
