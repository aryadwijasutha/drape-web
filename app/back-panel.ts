import type {Group,Piece} from "./catalog"
import type {Texture} from "./turn"

export type Placement={x:number;y:number;zoom:number}
export type PanelMode="fabric"|"plain"|"photo"
export type PanelSettings=Placement&{mode:PanelMode}
export type SavedBack=PanelSettings&{version:1;image?:string;revision?:string}
export type BackEdit={settings:PanelSettings;remove:boolean;prior?:string;revision:string;file?:Blob;example?:boolean}
export type BackMap={id:string;map:Texture}

export const centered:Placement={x:0,y:0,zoom:100}
export const defaultBack:PanelSettings={mode:"fabric",...centered}
export const supportsBack=(group:Group)=>group==="Tops"||group==="Layers"||group==="One-pieces"
export const outerPiece=(items:Piece[])=>items.find(p=>p.group==="Layers")??items.find(p=>p.group==="Tops"||p.group==="One-pieces")

export function settingsFor(p?:Piece,edit?:BackEdit):PanelSettings{
  const {mode,x,y,zoom}=edit?.settings??p?.rear??defaultBack
  return {mode,x,y,zoom}
}
export function imageFor(p?:Piece,edit?:BackEdit){
  if(edit?.example)return "example"
  if(edit?.file)return edit.file
  if(edit?.remove||!p?.rear?.image)return
  return "/api/wardrobe?image="+encodeURIComponent(p.rear.image)
}
export function backLabel(p?:Piece,edit?:BackEdit){
  const {mode}=settingsFor(p,edit)
  if(mode==="photo"&&imageFor(p,edit))return edit?.example?"Sample print":"Back photo"
  return mode==="plain"?"Plain back":"Estimated back"
}
// The file is a separate multipart field. Only the server assigns image keys.
export function changeFor(edit?:BackEdit){
  if(!edit)return
  const {settings,remove,prior,revision}=edit
  return {settings,remove,prior,revision}
}
// Coordinates are in the viewer’s frame, looking directly at the back.
// Apply alignment once to the texture, leaving front UVs and the rig untouched.
export function placement({x,y,zoom}:Placement,w:number,h:number){
  return {left:w*(.5+x/100-zoom/200),top:h*(.5+y/100-zoom/200),width:w*zoom/100,height:h*zoom/100}
}
export function expectedSource(angle:number,garment:Piece|undefined,ready:boolean,edit?:BackEdit){
  const a=((angle%360)+360)%360
  if(a<45||a>315)return ""
  if(a<135||a>225)return "Estimated side"
  if(!garment)return "Estimated back"
  const label=backLabel(garment,edit)
  return settingsFor(garment,edit).mode==="photo"&&!ready?"Estimated back":label
}
