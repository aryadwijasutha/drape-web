import {availableForMatching,type Piece} from "./catalog"

// The garment just saved must actually fit into the proposed base.
// An existing dress, for example, cannot complete a new pair of trousers.
export function afterAdd(piece:Piece,owned:Piece[],samples:Piece[]){
  if(piece.sample||!availableForMatching(piece)||!owned.some(p=>p.id===piece.id))return null
  const has=(group:Piece["group"])=>owned.some(p=>p.id!==piece.id&&p.group===group&&availableForMatching(p))
  let missing=""
  if(piece.group==="One-pieces"){
    if(!has("Shoes")&&!has("Layers")&&!has("Accessories"))missing="shoes"
  }else if(piece.group==="Tops"){
    if(!has("Bottoms"))missing="a bottom"
  }else if(piece.group==="Bottoms"){
    if(!has("Tops"))missing="a top"
  }else if(!has("One-pieces")){
    if(!has("Tops"))missing="a top"
    else if(!has("Bottoms"))missing="a bottom"
  }
  return {missing,canMix:samples.some(p=>p.sample&&availableForMatching(p))}
}
