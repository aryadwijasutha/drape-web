import type {Section} from "./catalog"
import type {Styling} from "./closet"

type Case=[Section,string,string,Styling]
export const outfits:Case[]=[
 ["Women","rose wide heel purse","purse",{tuck:"out"}],
 ["Women","rose satin heel beret glasses","beret",{tuck:"front"}],
 ["Women","rib leggings blazer boots gloves beanie","gloves",{closure:"open"}],
 ["Women","formal midi flats headband","headband",{tuck:"in"}],
 ["Women","jumpsuit mule hat pendant","hat",{}],
 ["Women","maxi sandals sling scarf","sling",{}],
 ["Women","little wedge handbag pendant","handbag",{}],
 ["Women","tunic pencil hijab flats","hijab",{tuck:"out"}],
 ["Men","plain olive denim white watch","watch",{outerShirt:"olive",closure:"open"}],
 ["Men","rust shorts crews runner visor","crews",{tuck:"out"}],
 ["Men","formal khaki belt loafer tie","belt",{tuck:"in"}],
 ["Men","oxford navy loafer tie peci","peci",{tuck:"in"}],
 ["Men","formal cargo coat boots scarf flatcap","flatcap",{closure:"closed"}],
 ["Men","active joggers neon cap watch","cap",{}],
 ["Men","hoodie cargo boots mittens bucket","mittens",{}],
 ["Men","flannel denim fingerless canvas snapback shades","snapback",{tuck:"front"}]
]
export const caseNames=["Silk blouse and jeans","Blouse with a front tuck","Blazer and gloves","Pleated skirt and headband","Jumpsuit and hat","Maxi dress and scarf","Midi dress and bag","Tunic and hijab","Shirt as a light layer","Shorts and crew socks","Dress shirt and belt","Oxford shirt and peci","Overcoat and scarf","Joggers and cap","Hoodie and mittens","Overshirt and snapback"]
export const builds=["Slim","Regular","Full"] as const
export function buildOffsets(depth:number){
  return {shoulders:depth*7,waist:depth>0?18:depth*7,hips:depth*10,stomach:depth*6,seat:depth*6,bustDepth:depth*6,shoulderSlope:-depth*5}
}
// Links choose a fixed sample combination. They cannot set individual
// measurements, item IDs or an account's saved profile.
export function readRotationCase(params:URLSearchParams){
  if(params.get("view")!=="outfit")return
  const id=params.get("case"),build=params.get("build")??"Regular"
  const index=caseNames.findIndex((_,i)=>String(i+1)===id)
  const shape=builds.findIndex(b=>b===build)
  if(index<0||shape<0)return
  const [section,pieces,,styling]=outfits[index]
  return {section,ids:pieces.split(" "),styling:{...styling},title:caseNames[index],offsets:buildOffsets(shape-1)}
}
