import type {Garment} from "./sizing"
type Key="widthCm"|"lengthCm"|"circumferenceCm"
type Spec={key:Key;label:string;reference:number;step:number;low:number;high:number}
function size(key:Key,label:string,reference:number,step:number,low=.76,high=1.28):Spec{
  return {key,label,reference,step,low,high}
}

// Drawing references for Drape's patterns. These are not brand size charts.
// Only one labeled measurement changes each model. No comfort inference.
export const accessorySpecs:Record<string,Spec>={
  ...Object.fromEntries(["Beanie","Bucket hat","Flat cap","Trucker cap","Snapback","Visor","Beret","Peci","Headband"]
    .map(kind=>[kind,size("circumferenceCm","Headwear circumference",57,1,.97,1.1)])),
  Eyeglasses:size("widthCm","Frame width",14,.5,.93,1.1),
  "Ankle socks":size("lengthCm","Cuff height from ankle",6,1,.55,1.5),
  "Crew socks":size("lengthCm","Cuff height from ankle",18,2,.62,1.48),
  "Knee-high socks":size("lengthCm","Cuff height from ankle",36,2,.78,1.12),
  Gloves:size("widthCm","Palm width",9,.5,.95,1.22),
  "Fingerless gloves":size("widthCm","Palm width",9,.5,.95,1.22),
  Mittens:size("widthCm","Palm width",10,.5,.95,1.22),
  Sunglasses:size("widthCm","Frame width",14,.5,.93,1.12),
  Watch:size("widthCm","Dial width",4,.25,.7,1.3),
  Cap:size("circumferenceCm","Cap circumference",57,1,.97,1.10),
  Hat:size("circumferenceCm","Hat circumference",57,1,.97,1.10),
  Belt:size("widthCm","Belt width",4,.5,.66,1.36),
  Bag:size("widthCm","Pouch width",22,2,.77,1.25),
  Handbag:size("widthCm","Handbag width",26,2,.77,1.28),
  Tie:size("lengthCm","Tie length",145,5,.79,1.18),
  Jewelry:size("lengthCm","Chain length",48,3,.7,1.65),
  Scarf:size("lengthCm","Scarf length",160,10,.68,1.48),
  Hijab:size("lengthCm","Fabric length",180,10,.76,1.42),
  "Other accessory":size("widthCm","Bracelet width",2,.25,.67,1.5)
}
export function accessoryFit(kind:string,garment?:Garment){
  const spec=accessorySpecs[kind]
  if(!Object.hasOwn(accessorySpecs,kind))return
  const {key,label,reference,low,high}=spec
  const cm=garment?.[key]
  const ratio=cm?cm/reference:1
  const factor=Math.min(high,Math.max(low,ratio))
  const limited=factor!==ratio
  const note=cm?label+" "+cm+" cm compared with a "+reference+" cm drawing reference. "+(limited?"The 3D adjustment is capped. ":"")+"Other measurements and labels are for reference.":
    "Enter "+label.toLowerCase()+" in cm for a 3D preview. Other measurements and labels are for reference."
  return {...spec,cm,limited,factor,note}
}
