// A reversible display preference. The only persisted photo is the selected
// cutout. No original camera frame or synthesized garment is needed.
export type FlatLay={version:1;axis:number;width:number;printAngle?:number;printScale?:number}
export const automaticLay=():FlatLay=>({version:1,axis:0,width:0})
const groups={
  long:["Dress shirt","Overshirt","Sweater","Hoodie","Blouse","Jacket","Denim jacket","Blazer","Cardigan","Windbreaker","Coat","Suit & tie"],
  mid:["Oxford shirt","Tunic"],
  short:["T-shirt","Camp shirt","Polo shirt","Knit top","Batik shirt","Crop top"],
  vest:["Tank top","Athletic top","Camisole"],
  pants:["Chinos","Jeans","Dress trousers","Cargo pants","Joggers","Linen trousers","Other pants","Wide-leg trousers","Leggings"],
  shorts:["Shorts","Athletic shorts"],
  skirt:["Mini skirt","Pencil skirt","Satin skirt","Midi skirt","Maxi skirt"]
}
export function layShape(kind:string){
  return (Object.keys(groups) as (keyof typeof groups)[]).find(k=>groups[k].includes(kind))
}
export function displayKey(url:string,kind:string,lay?:FlatLay){
  return lay&&layShape(kind)?[url,"flat",lay.version,kind,lay.axis,lay.width,lay.printAngle??0,lay.printScale??0].join("|"):url
}
