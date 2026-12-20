import {type Piece, type Section, sectionOf} from "./catalog"
import {chestWidth,type Measurements} from "./measure"
export type Profile = {measurements?:Measurements; arms?:number;thighs?:number;torso?:number;skin:number; hair:number; style:number; shoulders:number; waist:number; hips:number; height:number; beard:boolean}
export const defaults=(s:Section):Profile=>({skin:2,hair:0,style:s==="Men"?0:3,shoulders:0,waist:0,hips:0,height:0,beard:false})
export type Position={x:number;y:number;w:number;h:number;r:number}
export const original:Position={x:0,y:0,w:100,h:100,r:0}
export type Layout=Record<string,Position>
export type View="Illustrated"|"Item photos"
export type Styling={cuffs?:"normal"|"single"|"double";buttons?:"closed"|"one"|"two";watch?:"left"|"right";layerFit?:"standard"|"relaxed";tuck?:"out"|"front"|"in";closure?:"open"|"half"|"closed";sleeves?:"down"|"rolled"}
export type CustomLook={styling?:Styling;id:string;title:string;section:Section;ids:string[];layout:Layout;view:View}
export type Draft=Pick<CustomLook,"ids"|"view"|"layout"|"styling">&{id?:string;title?:string;photo?:string;onPhoto?:boolean;photoPos?:Position}
export const fresh=(items:Piece[]):Draft=>({ids:items.map(p=>p.id),layout:{},view:"Illustrated"})
export const slot=(p:Piece)=>{
  if(p.group!=="Accessories")return p.group
  if(["Cap","Hat","Hijab"].includes(p.kind))return "Head"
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
  return items.length>0&&items.length<=13&&items.every(p=>sectionOf(p)===section)&&
    new Set(items.map(slot)).size===items.length&&
    !(items.some(p=>p.group==="One-pieces")&&items.some(p=>["Tops","Bottoms"].includes(p.group)))
}
export const resolve=(ids:string[],items:Piece[])=>ids.map(id=>items.find(p=>p.id===id)).filter((p):p is Piece=>!!p)
export const layerOrder=(p:Piece)=>p.group==="Shoes"?0:p.group==="Bottoms"?1:p.group==="Layers"?4:p.group==="Accessories"?p.kind==="Tie"?3:5:2
export const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n))
export const transformKey=(id:string,mode:View,photo:boolean)=> (photo?"p":"a")+(mode==="Illustrated"?"i":"f")+"-"+id
export function dimensions(p:Profile,woman:boolean,styling:Styling={}){
  const shoulder=(woman?56:66)+p.shoulders,waist=(woman?39:49)+p.waist,hip=(woman?57:52)+p.hips
  const chest=chestWidth(p.measurements,woman,shoulder)+(p.torso??0)
  const wrist=Math.max(shoulder+14,hip+19,waist+19,chest+18)+Math.max(0,p.arms??0)*.55
  return {shoulder,chest,waist,hip,wrist,arm:p.arms??0,thigh:p.thighs??0,torso:p.torso??0,styling,body:p.measurements,scale:1+p.height/100,woman}
}
export type Shape=ReturnType<typeof dimensions>
