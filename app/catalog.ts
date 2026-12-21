import type {SizeFields} from "./sizing"
export const sections=["Men","Women"] as const
export type Section = typeof sections[number]
export function sectionOf(piece:Pick<Piece,"section">):Section {return piece.section??"Men"}
export const occasions = ["Casual","Smart casual","Office","Streetwear","Formal","Date night","Vacation","Workout"] as const
export type Occasion = typeof occasions[number]
export const all = "All occasions"
export type Focus = Occasion | typeof all
export const groups = ["Tops","Bottoms","One-pieces","Shoes","Layers","Accessories"] as const
export type Group = typeof groups[number]
// Each digit is suitability (0 to 5) for the corresponding occasion above.
// Zero means the piece should never be used for that setting.
export const kinds:Record<Group, Record<string,string>> = {
  Tops: {
    "T-shirt":"52150342","Camp shirt":"54220450","Polo shirt":"45421450","Oxford shirt":"35522430",
    "Dress shirt":"24515510","Sweater":"45531420","Hoodie":"31050112","Overshirt":"54340430",
    "Tank top":"31030254","Athletic top":"20020015","Suit & tie":"01305400","Batik shirt":"34504440",
    "Blouse":"35513540","Knit top":"55431540","Tunic":"45421440","Crop top":"52050340","Camisole":"43030550",
  },
  Bottoms: {
    "Chinos":"55531440","Jeans":"53350430","Dress trousers":"25515510","Shorts":"42020251","Cargo pants":"42050321",
    "Joggers":"41040213","Linen trousers":"45421450","Athletic shorts":"21020025","Other pants":"44431330",
    "Wide-leg trousers":"45432440","Midi skirt":"45523440","Satin skirt":"35414530","Pencil skirt":"25423420",
    "Mini skirt":"43050440","Maxi skirt":"45413450","Leggings":"31030225",
  },
  "One-pieces": {
    "Day dress":"55421450","Midi dress":"35515530","Evening dress":"01005500","Sundress":"54030450",
    "Maxi dress":"45414550","Jumpsuit":"45423440","Romper":"43030350","Abaya":"45514440",
  },
  Shoes: {
    "Sneakers":"54430442","Trainers":"42150333","Running shoes":"31030125","Loafers":"35512540","Dress shoes":"14505410","Boots":"44441420",
    "Sandals":"31010150","Canvas shoes":"53240441","Other shoes":"44331330",
    "Ballet flats":"55513440","Heels":"25515530","Wedges":"34413440","Mules":"45414540",
  },
  Layers: {
    "Jacket":"43340420","Blazer":"25514510","Cardigan":"45521420","Coat":"24534510","Windbreaker":"31040124",
    "Denim jacket":"53250420",
  },
  Accessories: {
    "Sunglasses":"54340450","Watch":"35535520","Cap":"42050242","Belt":"45534420","Bag":"44441331","Tie":"01405400",
    "Jewelry":"44343430","Hat":"43230350","Other accessory":"44441441","Handbag":"45524540","Scarf":"45423430","Hijab":"55545544",
  }
}
export const palette = {
  Black:"#242425", Charcoal:"#424348", Gray:"#98999b", White:"#fffefa", Cream:"#f1e6d1", Beige:"#d5bf9e",
  Tan:"#bb8a58", Brown:"#66422f", Navy:"#23324a", Blue:"#5277a2", "Light blue":"#afceee", Teal:"#1e737a",
  Olive:"#616646", Green:"#34664b", Mint:"#a8d5b5", Yellow:"#eac249", Orange:"#da7638", Rust:"#ab5432",
  Red:"#c13939", Burgundy:"#762b39", Pink:"#edacbf", Purple:"#8056a3", Lavender:"#baaddc", Silver:"#bcc1c5",
}
export type Color = keyof typeof palette
export const colors = Object.keys(palette) as Color[]
export const fits = ["Regular","Relaxed","Slim","Oversized"] as const
export const patterns = ["Solid","Striped","Checked","Printed"] as const
export type Piece = SizeFields & {
  id:string; name:string; section?:Section; group:Group; kind:string; color:Color; pattern:typeof patterns[number]
  price?:number; fitNote?:"Tight"|"Just right"|"Loose"; fit:typeof fits[number]; sample?:boolean; photo?:string; unavailable?:boolean
}
export type Saved = {ids:string[]; occasion:Occasion;title?:string}
export function groupOf(kind:string) { return groups.find(g=>Object.hasOwn(kinds[g],kind)) || "Tops" }
function sample(id:string, name:string, kind:string, color:Color, fit:Piece["fit"]="Regular",pattern:Piece["pattern"]="Solid"):Piece {
  return {id,name,group:groupOf(kind),kind,color,pattern,fit,sample:true,photo:"/pieces/"+id+".webp"}
}
export const samples = [
  sample("olive","Olive camp shirt","Camp shirt","Olive","Relaxed"),
  sample("khaki","Pleated chinos","Chinos","Beige"),
  sample("white","Leather sneakers","Sneakers","White"),
  sample("oxford","Pinstripe Oxford","Oxford shirt","Light blue","Regular","Striped"),
  sample("denim","Straight-leg jeans","Jeans","Blue","Relaxed"),
  sample("knit","Knit polo","Polo shirt","Cream"),
  sample("cap","Navy cap","Cap","Navy"),
  sample("loafer","Penny loafers","Loafers","Brown"),
  sample("ink","Washed tee","T-shirt","Charcoal","Oversized"),
  sample("navy","Tailored trousers","Dress trousers","Navy"),
  sample("runner","Retro trainers","Trainers","Gray"),
  sample("shades","Tortoise sunglasses","Sunglasses","Brown"),
  sample("watch","Leather watch","Watch","Brown"),
  sample("jacket","Navy suit & tie","Suit & tie","Navy"),
  sample("shorts","Linen shorts","Shorts","Beige","Relaxed"),
  sample("dress","Oxford shoes","Dress shoes","Black"),
  sample("cargo","Cargo pants","Cargo pants","Olive","Relaxed"),
  sample("rust","Rust pocket tee","T-shirt","Rust"),
  sample("active","Training tee","Athletic top","Navy"),
  sample("gym","Running shorts","Athletic shorts","Charcoal"),
  sample("neon","Running shoes","Running shoes","White"),
  sample("plain","White crew neck","T-shirt","White"),
  sample("outer","Denim jacket","Denim jacket","Black"),
  sample("wool","Wool trousers","Dress trousers","Charcoal"),
]
const shared = (id:string) => ({...samples.find(p=>p.id===id)!, id:"w-"+id})
export const women:Piece[] = [
  sample("rib","Square-neck knit top","Knit top","Cream","Slim"),
  sample("wide","Wide-leg jeans","Jeans","Blue","Relaxed"),
  sample("rose","Silk blouse","Blouse","Pink"),
  sample("pleat","Pleated trousers","Wide-leg trousers","Beige","Relaxed"),
  sample("flats","Mary Jane flats","Ballet flats","Brown"),
  sample("little","Black midi dress","Midi dress","Black"),
  sample("purse","Crescent bag","Handbag","Burgundy"),
  sample("heel","Slingback heels","Heels","Black"),
  sample("sage","Linen sundress","Sundress","Olive"),
  sample("satin","Bias-cut satin skirt","Satin skirt","Black"),
  sample("sandals","Woven sandals","Sandals","Tan"),
  sample("boxy","Charcoal tee","T-shirt","Charcoal","Relaxed"),
  sample("sport","Training tank","Athletic top","Black","Slim"),
  sample("leggings","High-rise leggings","Leggings","Charcoal","Slim"),
  sample("blazer","Tailored blazer","Blazer","Navy"),
  sample("cardi","Sage cardigan","Cardigan","Olive"),
  sample("utility","Relaxed cargos","Cargo pants","Olive","Relaxed"),
  sample("midi","Pleated midi skirt","Midi skirt","Navy"),
  ...["white","shades","watch","neon","cap","runner"].map(shared)
].map(p=>({...p,section:"Women" as const}))
export function sampleSet(section:Section) {return section==="Women"?women:samples}
export function validOutfit(items:Piece[]) {
  if(items.length<2||new Set(items.map(sectionOf)).size!==1||new Set(items.map(p=>p.group)).size!==items.length)return false
  const dress=items[0].group==="One-pieces"
  if(!dress&&(items[0].group!=="Tops"||items[1].group!=="Bottoms"))return false
  return items.slice(dress?1:2).every(p=>["Shoes","Layers","Accessories"].includes(p.group))
}
export const keyOf = (look:Saved)=>look.ids.join("~")
export const shirtKind=(k:string)=>["Oxford shirt","Camp shirt","Batik shirt","Dress shirt","Blouse","Overshirt"].includes(k)
export const typeScore = (p:Piece,o:Occasion) => Number((p.group==="Layers"&&shirtKind(p.kind)?"54340450":kinds[p.group][p.kind])[occasions.indexOf(o)])
export function picture(p:Piece) {return p.sample?p.photo:p.photo?"/api/wardrobe?image="+encodeURIComponent(p.photo):undefined}
