import type {Piece} from "./catalog"
import {handwear,socks} from "./extra-types"
export const insulating=(p:Piece)=>["Beanie","Mittens","Gloves","Scarf"].includes(p.kind)
export const sunny=(p:Piece)=>["Sunglasses","Visor","Cap","Hat","Bucket hat","Trucker cap"].includes(p.kind)
const shortLeg=(p:Piece)=>["Shorts","Athletic shorts","Mini skirt","Day dress","Sundress"].includes(p.kind)
const lowShoe=(kind:string)=>["Sneakers","Trainers","Canvas shoes","Running shoes"].includes(kind)
const openShoe=(kind:string)=>["Sandals","Wedges","Heels","Ballet flats"].includes(kind)
// Help break ties in Complete look. An explicit choice always wins.
export function footwearBonus(sock:Piece|undefined,shoe:Piece){
  if(!sock)return 0
  if(openShoe(shoe.kind))return -9
  if(shoe.kind==="Boots")return sock.kind==="Ankle socks"?-4:0
  return lowShoe(shoe.kind)?4:1
}
export function accessoryBonus(pins:Piece[],look:Piece[]){
  const sock=pins.find(p=>socks(p.kind)),glove=pins.find(p=>handwear(p.kind))
  let value=0
  if(sock){
    const shoe=look.find(p=>p.group==="Shoes")
    if(shoe)value+=footwearBonus(sock,shoe)
    if(sock.kind!=="Ankle socks"&&look.some(shortLeg))value+=4
  }
  if(glove&&glove.kind!=="Fingerless gloves"){
    if(look.some(p=>shortLeg(p)||p.kind==="Sandals"||p.kind==="Tank top"))value-=7
    if(look.some(p=>["Jacket","Coat","Sweater","Cardigan","Hoodie","Denim jacket"].includes(p.kind)))value+=3
  }
  return value
}
export function pairingTip(pins:Piece[],look:Piece[]){
  const sock=pins.find(p=>socks(p.kind)),shoe=look.find(p=>p.group==="Shoes")
  if(sock&&shoe){
    if(shoe.kind==="Boots"||!look.some(shortLeg))return "Your socks are on. Boots or long hems can hide the cuff."
    if(lowShoe(shoe.kind)&&sock.kind!=="Ankle socks")return "A short hem and low shoes leave your socks visible."
    return "Kept your socks with these shoes."
  }
  if(pins.some(p=>handwear(p.kind))&&pins.some(p=>p.kind==="Watch"))return "Try your watch just above the glove cuff."
  return ""
}
