import {headwear,handwear,socks} from "./extra-types"
import type {TrialDimensions} from "./try-on"
import type {Piece,Section} from "./catalog"
import {dimensions,type Profile,type Styling,type Shape} from "./closet"
import {buildRig} from "./rig"
import {mannequin,type Texture} from "./turn"
import {tryPiece} from "./try-on"
import {raster} from "./renderer"
import type {Form} from "./sculpt"

// Camera targets depend on the body and the piece's anchor. Never fit
// the crop to the resized item or the two sizes will look identical.
function accessoryFrame(kind:string,body:ReturnType<typeof mannequin>,angle:number){
  const mid=(x:number,z:number)=>x*Math.cos(angle)+z*Math.sin(angle)
  const part=body.parts.find(p=>p.material===kind)
  if(handwear(kind))return {top:335,range:104,center:mid(-body.wrist,8)}
  if(socks(kind)){
    const range=kind==="Knee-high socks"?216:kind==="Crew socks"?170:126
    return {top:range-12,range,center:mid(0,13)}
  }
  if(headwear(kind)&&kind!=="Hijab")return {top:648,range:152,center:mid(0,-3)}
  switch(kind){
    case "Eyeglasses":case "Sunglasses":return {top:616,range:99,center:0}
    case "Hijab":return {top:642,range:256,center:0}
    case "Scarf":return {top:561,range:245,center:0}
    case "Jewelry":return {top:543,range:146,center:0}
    case "Tie":return {top:546,range:215,center:0}
    case "Belt":return {top:443,range:161,center:0}
    case "Bag":return {top:549,range:270,center:0}
    case "Handbag":return {top:322,range:154,center:mid(-body.wrist-18,25)}
    default:return {top:351,range:78,center:mid((part?.rings[0][1]??body.wrist)*1.05,10)}
  }
}

// Color never participates in the coverage mask. Only the selected garment
// is textured. A comparison must never request a face or a personal photo.
type Sample=(piece:Piece,shape:Shape,shown:Piece[])=>Texture|undefined
export function study(original:Piece,size:string|TrialDimensions,outfit:Piece[],profile:Profile,section:Section,styling:Styling,back:boolean|"side",skin:string,hair:string,form?:Form,cut?:Piece["fit"],sample?:Sample){
  const selected=tryPiece(original,size,cut)
  const shoe=selected.group==="Shoes"
  const accessory=selected.group==="Accessories"
  const lower=selected.group==="Bottoms"
  const full=selected.group==="One-pieces"||selected.kind==="Coat"
  const shown=accessory?[selected,...outfit.filter(p=>selected.kind==="Other accessory"&&p.kind==="Watch")]:shoe?[selected]:outfit.filter(p=>p.id===original.id||p.group==="Shoes"||
    (!lower&&p.group==="Bottoms")||(selected.group==="Layers"&&p.group==="Tops"))
    .map(p=>p.id===original.id?selected:p)
  // A portrait is not needed for a fit crop. Never read, transfer or retain it.
  const body=mannequin({...profile,portrait:undefined,style:0},section,shown,styling,skin,hair,skin,!!form)
  // Include the sole, laces and trim in the outline, while excluding skin.
  if(shoe)for(const surface of body.parts)if(surface.shoe)surface.texture=original.id
  if(accessory)for(const surface of body.parts)if(surface.accessoryId===selected.id)surface.texture=selected.id
  const angle=back==="side"?Math.PI*.5:back?(shoe?Math.PI*.5:accessory ? .48 : Math.PI):0
  const {top,range,center}=accessory?accessoryFrame(selected.kind,body,angle):{
    top:shoe?102:lower?410:553,range:shoe?120:full?579:lower?432:325,center:0
  }
  const height=accessory?292:shoe?246:full||lower?398:314
  const width=accessory?390:shoe?356:full?260:lower?304:350
  const maps=new Map<string,Texture>()
  if(sample&&!shoe&&!accessory){
    const image=sample(selected,dimensions(profile,section==="Women",styling),shown)
    if(image)maps.set(selected.id,image)
  }
  const model=buildRig(body,maps,true,undefined,"performance",undefined,form)
  const data=new Uint8ClampedArray(width*height*4),mask=new Uint8Array(width*height)
  try{
    model.pose(0,0,0,shoe||accessory?0:.42)
    raster(width,height)(model,data,angle,body.scale,false,0,{range:range*body.scale,top:top*body.scale,center},{id:original.id,mask})
    return {width,height,data,mask}
  }finally{model.dispose()}
}
