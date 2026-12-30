import {extraWords,headwear,socks,handwear,eyewear} from "./extra-types"
import {combinedSamples,type Piece,groups,kinds} from "./catalog"
// Type filters use the item tag. Free text also understands local clothing terms.
const aliases:Record<string,string>={
  ...Object.fromEntries(Object.entries(extraWords).map(([kind,words])=>[kind,words.replaceAll("|"," ")])),
  "T-shirt":"kaus kaos tee tshirt t shirt","Tank top":"singlet tanktop","Oxford shirt":"kemeja","Dress shirt":"kemeja formal","Camp shirt":"kemeja pendek",
  "Batik shirt":"kemeja batik","Overshirt":"kemeja luar flanel flannel","Polo shirt":"kaos polo","Suit & tie":"setelan jas dasi","Tunic":"tunik",
  "Blouse":"blus","Camisole":"kamisol","Jacket":"jaket bomber","Denim jacket":"jaket denim jeans","Coat":"mantel","Windbreaker":"jaket angin",
  "Pencil skirt":"rok pensil","Satin skirt":"rok satin","Midi skirt":"rok midi","Mini skirt":"rok mini","Maxi skirt":"rok maxi panjang",
  "Shorts":"celana pendek","Linen trousers":"celana linen","Chinos":"celana chino","Jeans":"celana denim jeans","Cargo pants":"celana kargo",
  "Other pants":"corduroy celana panjang","Dress trousers":"celana bahan formal","Wide-leg trousers":"celana kulot",
  "Evening dress":"gaun malam","Day dress":"gaun terusan","Maxi dress":"gaun panjang","Abaya":"gamis","Hijab":"kerudung jilbab",
  "Bag":"tas selempang sling","Handbag":"tas tangan","Belt":"ikat pinggang sabuk","Tie":"dasi","Watch":"jam tangan",
  "Scarf":"syal","Sunglasses":"kacamata hitam","Jewelry":"perhiasan kalung pendant necklace","Other accessory":"gelang bracelet",
  "Cap":"topi","Hat":"topi pantai","Running shoes":"sepatu lari","Sandals":"sandal","Dress shoes":"sepatu pantofel",
  "Other shoes":"moccasin boat slip on","Boots":"sepatu bot"
}
// A type search matches the category and common names. Sample color,
// fit, brand and size do not describe the type being assigned.
export const typeExamples=combinedSamples.filter((p,i,all)=>all.findIndex(o=>o.kind===p.kind)===i)
export function matchesSearch(p:Piece,term:string,typesOnly=false){
  const family=headwear(p.kind)?"headwear topi":handwear(p.kind)?"gloves handwear sarung tangan":socks(p.kind)?"kaos kaki kaus kaki socks":eyewear(p.kind)?"glasses eyewear kacamata":""
  const values=[p.group==="Accessories"?area(p.kind):"",family,typesOnly?"":[p.name,p.color,p.pattern,p.brand,p.size,p.fit].join(" "),p.kind,p.group,aliases[p.kind],p.group==="Shoes"?"sepatu":""].join(" ").toLowerCase()
  return term.toLowerCase().trim().split(/\s+/).every(word=>values.includes(word))
}
export const supportedTypes=groups.flatMap(group=>Object.keys(kinds[group]))
export function typeIndex(items:Piece[],term="",typesOnly=false){
  const matched=new Map<string,Piece[]>()
  for(const p of items){
    if(term&&!matchesSearch(p,term,typesOnly))continue
    if(!matched.has(p.kind))matched.set(p.kind,[])
    matched.get(p.kind)!.push(p)
  }
  return groups.map(group=>({group,rows:Object.keys(kinds[group]).flatMap(kind=>{
    const hits=matched.get(kind)
    return hits?[{kind,example:hits[0],count:hits.length}]:[]
  })})).filter(g=>g.rows.length)
}

// Keep storage and outfit categories stable. The browser can narrow Accessories
// to a placement without changing any saved item tags.
const areas:Record<string,string>={
  "Scarf":"Neck","Tie":"Neck","Jewelry":"Neck","Watch":"Wrists","Other accessory":"Wrists",
  "Belt":"Waist","Bag":"Bags","Handbag":"Bags"
}
function area(kind:string){
  return headwear(kind)?"Headwear":eyewear(kind)?"Eyewear":handwear(kind)?"Hands":socks(kind)?"Socks":areas[kind]??"Other"
}
const areaOrder=["Headwear","Eyewear","Neck","Wrists","Hands","Waist","Bags","Socks","Other"]
export const accessoryGroups=areaOrder.map(group=>({group,types:Object.keys(kinds.Accessories).filter(k=>area(k)===group)})).filter(s=>s.types.length)
// Manual correction is independent from identification and scoring. All
// placements remain available even if the outline search returned nothing.
export function accessoryChoices(group:string,hints:string[]){
  const selected=accessoryGroups.find(s=>s.group===group)
  const valid=[...new Set(hints.filter(k=>Object.hasOwn(kinds.Accessories,k)))].slice(0,3)
  return selected?selected.types:valid
}
export const typeMenu=groups.flatMap(g=>g==="Accessories"?accessoryGroups:[{group:g as string,types:Object.keys(kinds[g])}])
export function browseIndex(items:Piece[],term="",scope="",typesOnly=false){
  const all=typeIndex(items)
  const matched=term.trim()?typeIndex(items,term,typesOnly):all
  const split=(list:typeof all)=>list.flatMap(({group,rows})=>
    group==="Accessories"?accessoryGroups.map(g=>({group:g.group,rows:rows.filter(r=>g.types.includes(r.kind))})).filter(g=>g.rows.length):[{group:group as string,rows}])
  const sections=split(all)
  const accessorySections=sections.filter(s=>areaOrder.includes(s.group))
  const filters=[{group:"",count:sections.reduce((n,s)=>n+s.rows.length,0)},...all.map(g=>({group:g.group as string,count:g.rows.length}))]
  const selected=scope&&[...filters,...accessorySections].some(s=>s.group===scope)?scope:""
  const options=split(matched).filter(g=>!selected||selected===g.group||selected==="Accessories"&&areaOrder.includes(g.group))
  return {options,selected,filters,accessorySections}
}
