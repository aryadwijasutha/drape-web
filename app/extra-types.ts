// A placement describes which item a new choice replaces. It is separate
// from the catalog group so a single outfit can include several accessories.
export const headTypes=["Cap","Hat","Hijab","Beanie","Bucket hat","Flat cap","Snapback","Trucker cap","Visor","Beret","Peci","Headband"]
export const handTypes=["Gloves","Fingerless gloves","Mittens"]
export const sockTypes=["Ankle socks","Crew socks","Knee-high socks"]
export const eyeTypes=["Sunglasses","Eyeglasses"]
export const headwear=(kind:string)=>headTypes.includes(kind)
export const coveredCrown=(kind:string)=>headwear(kind)&&!["Headband","Visor"].includes(kind)
export const socks=(kind:string)=>sockTypes.includes(kind)
export const handwear=(kind:string)=>handTypes.includes(kind)
export const eyewear=(kind:string)=>eyeTypes.includes(kind)
export const extraWords:Record<string,string>={
  "Beanie":"kupluk|topi rajut|wool hat|knit cap|knit hat",
  "Bucket hat":"topi bucket|topi rimba|fisherman hat",
  "Flat cap":"newsboy cap|topi pet|topi pelukis|ivy cap",
  "Snapback":"snap back|topi snapback|backwards cap",
  "Trucker cap":"topi trucker|trucker hat|topi jaring",
  "Visor":"topi visor|sun visor|golf visor",
  "Beret":"topi baret|baret",
  "Peci":"songkok|kopiah|topi peci",
  "Ankle socks":"kaos kaki pendek|kaus kaki pendek|short socks|low cut socks|ankle sock",
  "Crew socks":"kaos kaki|kaus kaki|crew sock|socks|sock",
  "Knee-high socks":"kaos kaki panjang|kaus kaki panjang|kaos kaki selutut|kaus kaki selutut|knee socks|long socks",
  "Gloves":"sarung tangan|leather glove|glove",
  "Fingerless gloves":"sarung tangan gym|sarung tangan tanpa jari|cycling gloves|half finger gloves|gym gloves",
  "Mittens":"sarung tangan rajut|mitten",
  "Eyeglasses":"clear glasses|kacamata minus|kacamata baca|reading glasses|spectacles|optical glasses|eye glasses",
  "Headband":"ikat kepala|bandana olahraga|sweatband|hairband",
}
export const extraNames:[string,string][]=Object.entries(extraWords).map(([kind,words])=>[words,kind])
export function sockHeight(kind:string){
  return kind==="Ankle socks"?23:kind==="Crew socks"?67:131
}
