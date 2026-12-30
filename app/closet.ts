import {bustShape} from "./bust"
import {headwear,eyewear,handwear,socks} from "./extra-types"
import {type Piece, type Section, sectionOf,shirtKind} from "./catalog"
import type {UsualSizes} from "./sizing"
import {chestWidth,type Measurements} from "./measure"
export type Portrait={map:string;vertices:string;width:number;jaw:number;depth:number;softness:number;tone:string;skin:number}
export type PhotoBuild={shoulders:number;hips:number;waist:number}
export type Profile = UsualSizes & {stomach?:number;seat?:number;shoulderSlope?:number;bustDepth?:number;bustLift?:number;portrait?:Portrait;photoBuild?:PhotoBuild;measurements?:Measurements; faceShape?:number;eyes?:number;arms?:number;thighs?:number;torso?:number;skin:number; hair:number; style:number;facial?:number;beardTone?:number; shoulders:number; waist:number; hips:number; height:number; beard:boolean}
export const defaults=(s:Section):Profile=>({skin:2,hair:0,style:s==="Men"?0:3,shoulders:0,waist:0,hips:0,height:0,beard:false})
export type Position={x:number;y:number;w:number;h:number;r:number}
export const original:Position={x:0,y:0,w:100,h:100,r:0}
export type Layout=Record<string,Position>
export type View="Illustrated"|"Item photos"
export type Styling={outerShirt?:string;cuffs?:"normal"|"single"|"double";buttons?:"closed"|"one"|"two";watch?:"left"|"right";layerFit?:"standard"|"relaxed";tuck?:"out"|"front"|"in";closure?:"open"|"half"|"closed";sleeves?:"down"|"rolled"}
export type CustomLook={suggested?:boolean;styling?:Styling;id:string;title:string;section:Section;ids:string[];layout:Layout;view:View}
export type Draft=Pick<CustomLook,"suggested"|"ids"|"view"|"layout"|"styling">&{id?:string;title?:string;photo?:string;onPhoto?:boolean;photoPos?:Position}
export const fresh=(items:Piece[]):Draft=>({ids:items.map(p=>p.id),layout:{},view:"Illustrated"})
export const slot=(p:Piece)=>{
  if(p.group!=="Accessories")return p.group
  if(headwear(p.kind))return "Head"
  if(eyewear(p.kind))return "Eyes"
  if(handwear(p.kind))return "Hands"
  if(socks(p.kind))return "Socks"
  if(["Bag","Handbag"].includes(p.kind))return "Bag"
  if(["Scarf","Tie","Jewelry"].includes(p.kind))return "Neck"
  return p.kind
}
export function wear(items:Piece[],next:Piece){
  if(items.some(p=>p.id===next.id))return items.filter(p=>p.id!==next.id)
  return [...items.filter(p=>slot(p)!==slot(next)&&
    !(next.group==="One-pieces"&&["Tops","Bottoms"].includes(p.group))&&
    !(p.group==="One-pieces"&&["Tops","Bottoms"].includes(next.group))),next]
}
export function validSelection(items:Piece[],section:Section){
  return items.length>0&&items.length<=13&&
    new Set(items.map(p=>p.id)).size===items.length&&new Set(items.map(slot)).size===items.length&&
    !(items.some(p=>p.group==="One-pieces")&&items.some(p=>["Tops","Bottoms"].includes(p.group)))
}
export const canLayer=(p:Piece)=>p.group==="Tops"&&shirtKind(p.kind)
export const asLayer=(p:Piece):Piece=>canLayer(p)?{...p,group:"Layers"}:p
export function resolve(ids:string[],items:Piece[],styling?:Styling){
  return ids.map(id=>items.find(p=>p.id===id)).filter((p):p is Piece=>!!p).map(p=>styling?.outerShirt===p.id?asLayer(p):p)
}
export function cleanStyle(styling:Styling|undefined,worn:Piece[]){
  if(!worn.length)return undefined
  const outerShirt=worn.find(p=>p.group==="Layers"&&shirtKind(p.kind))?.id
  if(outerShirt===styling?.outerShirt)return styling
  return {...styling,outerShirt,closure:"open" as const}
}
export const layerOrder=(p:Piece)=>p.group==="Shoes"?0:p.group==="Bottoms"?1:p.group==="Layers"?4:p.group==="Accessories"?p.kind==="Tie"?3:5:2
export const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n))
export const transformKey=(id:string,mode:View,photo:boolean)=> (photo?"p":"a")+(mode==="Illustrated"?"i":"f")+"-"+id
// Optional overrides are absolute slider values, including zero. Otherwise
// proportions follow the selected build, including measurement-based builds.
export function limbShape(p:Profile){
  const arms=p.arms??clamp(Math.round(.2*p.shoulders+.13*p.waist+.1*(p.torso??0)),-4,6)
  const thighs=p.thighs??clamp(Math.round(.27*p.hips+.12*p.waist),-6,8)
  return {arms,thighs}
}
export function dimensions(p:Profile,woman:boolean,styling:Styling={}){
  const shoulder=(woman?56:66)+p.shoulders,waist=(woman?39:49)+p.waist,hip=(woman?57:52)+p.hips
  const chest=chestWidth(p.measurements,woman,shoulder)+(p.torso??0)
  const {arms:arm,thighs:thigh}=limbShape(p)
  const wrist=Math.max(shoulder+14,hip+19,waist+19,chest+18)+Math.max(0,arm)*.55
  return {bust:woman?bustShape(p,chest):undefined,usualTop:p.usualTop,usualBottom:p.usualBottom,shoulder,chest,waist,hip,wrist,arm,thigh,torso:p.torso??0,styling,body:p.measurements,scale:1+p.height/100,woman}
}
export type Shape=ReturnType<typeof dimensions>
