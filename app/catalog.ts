import type {SizeFields} from "./sizing"
export const sections=["Men","Women"] as const
export type Section = typeof sections[number]
export function sectionOf(piece:Pick<Piece,"section">):Section {return piece.section??"Men"}
export const occasions = ["Casual","Smart casual","Office","Streetwear","Formal","Date night","Vacation","Workout"] as const
export type Occasion = typeof occasions[number]
export const all = "All occasions"
export type Focus = Occasion | typeof all
export const availableForMatching=(p:Piece)=>!p.unavailable&&!p.inLaundry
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
    "Beanie":"43050310",
    "Bucket hat":"42050350",
    "Flat cap":"44423420",
    "Snapback":"42050231",
    "Trucker cap":"42050242",
    "Visor":"31020155",
    "Beret":"44343430",
    "Peci":"34415420",
    "Ankle socks":"54332445",
    "Crew socks":"54443434",
    "Knee-high socks":"43342413",
    "Gloves":"44434410",
    "Fingerless gloves":"32040215",
    "Mittens":"43040310",
    "Eyeglasses":"55555553",
    "Headband":"42030245",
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
  flatLay?:import("./flat-shape").FlatLay
  fabricFamily?:import("./cloth-response").FabricFamily
  id:string; name:string; section?:Section; group:Group; kind:string; color:Color; pattern:typeof patterns[number]
  rear?:import("./back-panel").SavedBack
  imageKey?:string; typeExample?:boolean; price?:number; fitNote?:"Tight"|"Just right"|"Loose"; fit:typeof fits[number]; sample?:boolean; photo?:string; unavailable?:boolean;inLaundry?:boolean
}
export type Saved = {ids:string[]; occasion:Occasion;title?:string}
export function groupOf(kind:string) { return groups.find(g=>Object.hasOwn(kinds[g],kind)) || "Tops" }
function sample(id:string, name:string, kind:string, color:Color, fit:Piece["fit"]="Regular",pattern:Piece["pattern"]="Solid"):Piece {
  return {id,name,group:groupOf(kind),kind,color,pattern,fit,sample:true,photo:"/pieces/"+id+".webp"}
}
const extraSamples=[
  sample("beanie","Burgundy rib beanie","Beanie","Burgundy"),
  sample("bucket","Olive bucket hat","Bucket hat","Olive"),
  sample("flatcap","Tweed flat cap","Flat cap","Brown"),
  sample("snapback","Royal blue snapback","Snapback","Blue"),
  sample("trucker","Mesh trucker cap","Trucker cap","Green"),
  sample("visor","Coral sport visor","Visor","Red"),
  sample("beret","Wool beret","Beret","Charcoal"),
  sample("peci","Velvet peci","Peci","Black"),
  sample("ankles","Gray ankle socks","Ankle socks","Gray"),
  sample("crews","Varsity crew socks","Crew socks","White","Regular","Striped"),
  sample("knees","Navy knee-high socks","Knee-high socks","Navy"),
  sample("gloves","Leather gloves","Gloves","Brown"),
  sample("fingerless","Fingerless gym gloves","Fingerless gloves","Black"),
  sample("mittens","Oatmeal knit mittens","Mittens","Cream"),
  sample("glasses","Round optical frames","Eyeglasses","Silver"),
  sample("headband","Lilac jersey headband","Headband","Lavender"),
]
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
  sample("formal","Poplin dress shirt","Dress shirt","White","Slim"),
  sample("merino","Merino sweater","Sweater","Burgundy"),
  sample("hoodie","Fleece hoodie","Hoodie","Gray","Oversized"),
  sample("flannel","Plaid overshirt","Overshirt","Navy","Relaxed","Checked"),
  sample("tank","Ribbed tank top","Tank top","Black","Slim"),
  sample("batik","Floral batik shirt","Batik shirt","Brown","Regular","Printed"),
  sample("joggers","Tapered joggers","Joggers","Gray","Relaxed"),
  sample("linen","Linen trousers","Linen trousers","Cream","Relaxed"),
  sample("cord","Corduroy pants","Other pants","Brown"),
  sample("bomber","Bomber jacket","Jacket","Olive","Relaxed"),
  sample("coat","Wool overcoat","Coat","Tan","Relaxed"),
  sample("wind","Hooded windbreaker","Windbreaker","Blue"),
  sample("boots","Lace-up boots","Boots","Brown"),
  sample("canvas","Low-top canvas shoes","Canvas shoes","Black"),
  sample("moccasin","Suede moccasins","Other shoes","Gray"),
  sample("boat","Navy boat shoes","Other shoes","Navy"),
  sample("belt","Leather belt","Belt","Brown"),
  sample("sling","Crossbody bag","Bag","Black"),
  sample("tie","Silk tie","Tie","Burgundy"),
  sample("chain","Chain bracelet","Other accessory","Silver"),
  ...extraSamples,
  sample("edit2-t-shirt","Marine stripe tee","T-shirt","Navy","Relaxed","Striped"),
  sample("edit2-camp-shirt","Sunset camp shirt","Camp shirt","Rust","Relaxed","Solid"),
  sample("edit2-polo-shirt","Pine polo","Polo shirt","Green","Regular","Solid"),
  sample("edit2-oxford-shirt","Lilac Oxford","Oxford shirt","Lavender","Regular","Solid"),
  sample("edit2-dress-shirt","Midnight dress shirt","Dress shirt","Navy","Slim","Solid"),
  sample("edit2-sweater","Oat cable sweater","Sweater","Cream","Relaxed","Solid"),
  sample("edit2-hoodie","Forest pullover hoodie","Hoodie","Green","Oversized","Solid"),
  sample("edit2-overshirt","Terracotta plaid overshirt","Overshirt","Rust","Relaxed","Checked"),
  sample("edit2-tank-top","Cobalt rib tank","Tank top","Blue","Slim","Solid"),
  sample("edit2-athletic-top","Sprint raglan tee","Athletic top","Teal","Slim","Solid"),
  sample("edit2-suit-tie","Charcoal two-button suit","Suit & tie","Charcoal","Slim","Solid"),
  sample("edit2-batik-shirt","Indigo floral batik","Batik shirt","Blue","Regular","Printed"),
  sample("edit2-chinos","Moss chinos","Chinos","Olive","Regular","Solid"),
  sample("edit2-jeans","Washed onyx jeans","Jeans","Black","Relaxed","Solid"),
  sample("edit2-dress-trousers","Stone pleat trousers","Dress trousers","Beige","Regular","Solid"),
  sample("edit2-shorts","Marina shorts","Shorts","Navy","Regular","Solid"),
  sample("edit2-cargo-pants","Slate cargo pants","Cargo pants","Charcoal","Relaxed","Solid"),
  sample("edit2-joggers","Spruce joggers","Joggers","Green","Regular","Solid"),
  sample("edit2-linen-trousers","Lagoon linen trousers","Linen trousers","Light blue","Relaxed","Solid"),
  sample("edit2-athletic-shorts","Track shorts","Athletic shorts","Blue","Regular","Solid"),
  sample("edit2-other-pants","Carpenter pants","Other pants","Tan","Relaxed","Solid"),
  sample("edit2-sneakers","Court sneakers","Sneakers","Green","Regular","Solid"),
  sample("edit2-trainers","Dune retro trainers","Trainers","Beige","Regular","Solid"),
  sample("edit2-running-shoes","Velocity runners","Running shoes","Orange","Regular","Solid"),
  sample("edit2-loafers","Oxblood penny loafers","Loafers","Burgundy","Regular","Solid"),
  sample("edit2-dress-shoes","Chestnut Oxfords","Dress shoes","Brown","Regular","Solid"),
  sample("edit2-boots","Black Chelsea boots","Boots","Black","Regular","Solid"),
  sample("edit2-canvas-shoes","Tomato high-tops","Canvas shoes","Red","Regular","Solid"),
  sample("edit2-other-shoes","Cork clogs","Other shoes","Tan","Regular","Solid"),
  sample("edit2-jacket","Midnight bomber","Jacket","Black","Regular","Solid"),
  sample("edit2-coat","Ink pea coat","Coat","Navy","Regular","Solid"),
  sample("edit2-windbreaker","Trail shell","Windbreaker","Orange","Relaxed","Solid"),
  sample("edit2-denim-jacket","Washed trucker jacket","Denim jacket","Light blue","Regular","Solid"),
  sample("edit2-sunglasses","Onyx wayfarers","Sunglasses","Black","Regular","Solid"),
  sample("edit2-watch","Steel field watch","Watch","Silver","Regular","Solid"),
  sample("edit2-cap","Washed berry cap","Cap","Burgundy","Regular","Solid"),
  sample("edit2-belt","Ink leather belt","Belt","Black","Regular","Solid"),
  sample("edit2-bag","Olive daypack","Bag","Olive","Regular","Solid"),
  sample("edit2-tie","Deep sea tie","Tie","Navy","Regular","Striped"),
  sample("edit2-beanie","Cobalt fisherman beanie","Beanie","Blue","Regular","Solid"),
  sample("edit2-bucket-hat","Sand bucket hat","Bucket hat","Beige","Regular","Solid"),
  sample("edit2-flat-cap","Herringbone flat cap","Flat cap","Gray","Regular","Checked"),
  sample("edit2-snapback","Black snapback","Snapback","Black","Regular","Solid"),
  sample("edit2-trucker-cap","Clay mesh cap","Trucker cap","Rust","Regular","Solid"),
  sample("edit2-visor","Azure visor","Visor","Blue","Regular","Solid"),
  sample("edit2-beret","Paris beret","Beret","Red","Regular","Solid"),
  sample("edit2-peci","Navy songkok","Peci","Navy","Regular","Solid"),
  sample("edit2-ankle-socks","Coral ankle socks","Ankle socks","Pink","Regular","Solid"),
  sample("edit2-crew-socks","Olive hiking socks","Crew socks","Olive","Regular","Solid"),
  sample("edit2-knee-high-socks","Graphite knee socks","Knee-high socks","Charcoal","Regular","Striped"),
  sample("edit2-gloves","Berry leather gloves","Gloves","Burgundy","Regular","Solid"),
  sample("edit2-fingerless-gloves","Slate fingerless gloves","Fingerless gloves","Gray","Regular","Solid"),
  sample("edit2-mittens","Cobalt wool mittens","Mittens","Blue","Regular","Solid"),
  sample("edit2-eyeglasses","Espresso frames","Eyeglasses","Brown","Regular","Solid"),
  sample("edit2-headband","Saffron headband","Headband","Yellow","Regular","Solid"),
  sample("edit2-other-accessory","Braided cuff","Other accessory","Brown","Regular","Solid"),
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
  ...["white","shades","watch","neon","cap","runner"].map(shared),
  sample("tunic","Longline tunic","Tunic","Teal","Relaxed"),
  sample("crop","Lilac crop top","Crop top","Lavender","Slim"),
  sample("cami","Satin camisole","Camisole","Pink"),
  sample("pencil","Tailored pencil skirt","Pencil skirt","Charcoal","Slim"),
  sample("mini","Denim mini skirt","Mini skirt","Blue"),
  sample("maxiskirt","Pleated maxi skirt","Maxi skirt","Tan","Relaxed"),
  sample("daydress","Butter yellow day dress","Day dress","Yellow"),
  sample("evening","Draped evening dress","Evening dress","Burgundy","Slim"),
  sample("maxi","Wrap maxi dress","Maxi dress","Teal","Relaxed"),
  sample("jumpsuit","Belted jumpsuit","Jumpsuit","Navy"),
  sample("romper","Tie-waist romper","Romper","Rust","Relaxed"),
  sample("abaya","Flowing abaya","Abaya","Black","Relaxed"),
  sample("wedge","Espadrille wedges","Wedges","Tan"),
  sample("mule","Open-toe mules","Mules","Cream"),
  sample("pendant","Silver pendant","Jewelry","Silver"),
  sample("hat","Straw sun hat","Hat","Tan"),
  sample("scarf","Fringed scarf","Scarf","Cream"),
  sample("hijab","Jersey hijab","Hijab","Pink"),
  sample("handbag","Structured handbag","Handbag","Green"),
  ...extraSamples.map(p=>shared(p.id)),
  sample("edit2-blouse","Jade tie-neck blouse","Blouse","Green","Regular","Solid"),
  sample("edit2-knit-top","Berry rib knit","Knit top","Burgundy","Slim","Solid"),
  sample("edit2-tunic","Clay long tunic","Tunic","Rust","Relaxed","Solid"),
  sample("edit2-crop-top","Ink cropped tee","Crop top","Black","Slim","Solid"),
  sample("edit2-camisole","Sea-glass camisole","Camisole","Teal","Regular","Solid"),
  sample("edit2-wide-leg-trousers","Palazzo trousers","Wide-leg trousers","Burgundy","Relaxed","Solid"),
  sample("edit2-midi-skirt","Fern pleated midi","Midi skirt","Green","Regular","Solid"),
  sample("edit2-satin-skirt","Rose satin skirt","Satin skirt","Pink","Regular","Solid"),
  sample("edit2-pencil-skirt","Indigo pencil skirt","Pencil skirt","Navy","Slim","Solid"),
  sample("edit2-mini-skirt","Cherry checked mini","Mini skirt","Red","Regular","Checked"),
  sample("edit2-maxi-skirt","Night garden maxi skirt","Maxi skirt","Navy","Relaxed","Printed"),
  sample("edit2-leggings","Plum leggings","Leggings","Purple","Slim","Solid"),
  sample("edit2-day-dress","Cornflower day dress","Day dress","Light blue","Regular","Solid"),
  sample("edit2-midi-dress","Emerald midi dress","Midi dress","Green","Regular","Solid"),
  sample("edit2-evening-dress","Midnight satin gown","Evening dress","Navy","Slim","Solid"),
  sample("edit2-sundress","Apricot sundress","Sundress","Orange","Regular","Printed"),
  sample("edit2-maxi-dress","Berry wrap maxi dress","Maxi dress","Burgundy","Relaxed","Solid"),
  sample("edit2-jumpsuit","Sand utility jumpsuit","Jumpsuit","Beige","Regular","Solid"),
  sample("edit2-romper","Ivy romper","Romper","Green","Regular","Solid"),
  sample("edit2-abaya","Plum crepe abaya","Abaya","Purple","Relaxed","Solid"),
  sample("edit2-sandals","Resort sandals","Sandals","Black","Regular","Solid"),
  sample("edit2-ballet-flats","Cherry ballet flats","Ballet flats","Red","Regular","Solid"),
  sample("edit2-heels","Nude pumps","Heels","Beige","Regular","Solid"),
  sample("edit2-wedges","Indigo espadrilles","Wedges","Navy","Regular","Solid"),
  sample("edit2-mules","Sage mules","Mules","Olive","Regular","Solid"),
  sample("edit2-blazer","Camel tailored blazer","Blazer","Tan","Regular","Solid"),
  sample("edit2-cardigan","Lilac cardigan","Cardigan","Lavender","Relaxed","Solid"),
  sample("edit2-jewelry","Brass pendant","Jewelry","Tan","Regular","Solid"),
  sample("edit2-hat","Forest fedora","Hat","Green","Regular","Solid"),
  sample("edit2-handbag","Saddle handbag","Handbag","Tan","Regular","Solid"),
  sample("edit2-scarf","Mulberry scarf","Scarf","Burgundy","Regular","Solid"),
  sample("edit2-hijab","Ocean hijab","Hijab","Teal","Regular","Solid"),
  shared("edit2-t-shirt"),
  shared("edit2-athletic-top"),
  shared("edit2-jeans"),
  shared("edit2-cargo-pants"),
  shared("edit2-sneakers"),
  shared("edit2-trainers"),
  shared("edit2-running-shoes"),
  shared("edit2-sunglasses"),
  shared("edit2-watch"),
  shared("edit2-cap"),
  shared("edit2-beanie"),
  shared("edit2-bucket-hat"),
  shared("edit2-flat-cap"),
  shared("edit2-snapback"),
  shared("edit2-trucker-cap"),
  shared("edit2-visor"),
  shared("edit2-beret"),
  shared("edit2-peci"),
  shared("edit2-ankle-socks"),
  shared("edit2-crew-socks"),
  shared("edit2-knee-high-socks"),
  shared("edit2-gloves"),
  shared("edit2-fingerless-gloves"),
  shared("edit2-mittens"),
  shared("edit2-eyeglasses"),
  shared("edit2-headband"),
].map(p=>({...p,section:"Women" as const}))
export function sampleSet(section:Section) {return section==="Women"?women:samples}
export type CollectionFilter=Section|"Both"
export const filterTitle={Men:"Menswear",Women:"Womenswear",Both:"All items"}
export const catalogSamples=[...samples,...women]
// Keep the original IDs for old looks. Shared sample photos appear once on the rack.
export const combinedSamples=catalogSamples.filter(p=>!p.id.startsWith("w-"))
export const visibleSamples=(c:CollectionFilter)=>c==="Both"?combinedSamples:sampleSet(c)
export const matchesCollection=(p:Piece,c:CollectionFilter)=>c==="Both"||sectionOf(p)===c
export function validOutfit(items:Piece[]) {
  if(items.length<2||new Set(items.map(p=>p.group)).size!==items.length)return false
  const dress=items[0].group==="One-pieces"
  if(!dress&&(items[0].group!=="Tops"||items[1].group!=="Bottoms"))return false
  return items.slice(dress?1:2).every(p=>["Shoes","Layers","Accessories"].includes(p.group))
}
export const keyOf = (look:Saved)=>look.ids.join("~")
export const shirtKind=(k:string)=>["Oxford shirt","Camp shirt","Batik shirt","Dress shirt","Blouse","Overshirt"].includes(k)
export const typeScore = (p:Piece,o:Occasion) => Number((p.group==="Layers"&&shirtKind(p.kind)?"54340450":kinds[p.group][p.kind])[occasions.indexOf(o)])
// Keep temporary image URLs out of serializable wardrobe records.
const drafts=new WeakMap<Piece,string>()
export function previewCopy(p:Piece,cutout?:string):Piece{
  const copy={...p,photo:undefined}
  if(cutout?.startsWith("blob:"))drafts.set(copy,cutout)
  return copy
}
export function picture(p:Piece) {return drafts.get(p)??(p.sample?p.photo:p.photo?"/api/wardrobe?image="+encodeURIComponent(p.photo):undefined)}

// Only built-in pieces can join this collection. A personal item with a
// similar ID or name must never be included as training data or a sample.
export const secondSample=(p:Piece)=>p.sample===true&&/^(w-)?edit2-/.test(p.id)
