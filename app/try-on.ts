import type {Garment} from "./sizing"
export type TrialDimensions=Garment
import type {Piece} from "./catalog"
export const silhouettes=["Slim","Regular","Relaxed","Oversized"] as const
export function tryPiece(item:Piece,label:string|TrialDimensions,cut?:Piece["fit"]):Piece{
  // Keep the saved garment intact. The two estimates use the same size scale.
  if(typeof label!=="string")return {...item,garment:{...item.garment,...label}}
  if(!label&&!cut||item.group==="Shoes"||item.group==="Accessories")return item
  return {...item,fit:cut??item.fit,size:label||item.size,garment:undefined}
}
type Plate={width:number;height:number;data:Uint8ClampedArray;mask:Uint8Array}
export const onlyLeft=[197,84,22],onlyRight=[44,76,223]
export function difference(left:Plate,right:Plate){
  if(left.width!==right.width||left.height!==right.height)throw Error("Mismatched views")
  const data=new Uint8ClampedArray(left.width*left.height*4)
  let added=0,removed=0
  for(let i=0;i<left.mask.length;i++){
    const k=i*4,a=left.mask[i],b=right.mask[i]
    if(a!==b){
      if(a)removed++;else added++
      data.set(a?onlyLeft:onlyRight,k);data[k+3]=255
    }else if(b||right.data[k+3]){
      const light=(right.data[k]*.26+right.data[k+1]*.58+right.data[k+2]*.16)
      const tint=b?98+light*.43:179+light*.22
      data[k]=tint;data[k+1]=tint+4;data[k+2]=tint+12;data[k+3]=255
    }
  }
  return {data,added,removed,width:right.width,height:right.height}
}
