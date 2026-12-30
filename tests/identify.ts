import assert from "node:assert/strict"
import sharp from "sharp"
import {combinedSamples,groupOf,type Color} from "../app/catalog"
import {identify,namedType} from "../app/identify"
import {inspectPhoto} from "../app/photo-review"
import {silhouette,usable} from "../app/silhouette"

async function run(){
  const files=[["/jeans/image.webp?top=jeans",undefined],["photo_kemeja_batik_biru.webp","Batik shirt"],
    ["black-t-shirt_front.png","T-shirt"],["celana-pendek.jpeg","Shorts"],["kaos%20polo.jpg","Polo shirt"],
    ["sandal.jpg","Sandals"],["dark-blue-Oxford-shirt.avif","Oxford shirt"],["hatred.jpg",undefined],
    ["dress-shoes.jpeg","Dress shoes"],["denim_jacket_1.webp","Denim jacket"],["IMG_00856.png",undefined]]
  for(const [name,type] of files)assert.equal(namedType(name!),type)
  assert.equal(identify({color:"Black"},"image.jpg").kind,"")
  assert.equal(identify({color:"Black"},"kemeja.webp").kind,"Oxford shirt")
  const example={...combinedSamples[0],sample:false,kind:"Overshirt"}
  const blank={width:40,height:40,data:new Uint8ClampedArray(40*40*4)}
  const full=new Uint8ClampedArray(40*40).fill(255)
  assert.equal(identify({color:"White",quality:inspectPhoto(blank,full)},"IMG_001.png").kind,"")
  // Simple new shapes with no clothing words or stored catalog keys.
  function cutout(test:(x:number,y:number)=>boolean,color:Color="Blue"){
    const mask=Uint8ClampedArray.from(full,(_,i)=>test(i%40,Math.floor(i/40))?255:0)
    return identify({color,quality:inspectPhoto(blank,mask)},"IMG_1234.png")
  }
  assert.equal(cutout((x,y)=>x>10&&x<30&&y>2&&y<37&&(y<15||Math.abs(x-20)>1)).kind,"Jeans")
  assert.equal(cutout((x,y)=>y>=4&&y<35&&(y<16?x>=3&&x<37:x>9&&x<30)).kind,"T-shirt")
  const counts=[]
  for(const mode of ["mirrored","flat background","rotated"]){
    let correct=0,types=0,unknown=0
    for(const p of combinedSamples){
      const base=sharp("public"+p.photo).resize(196,220,{fit:"contain",background:"#00000000"})
      let image=base
      if(mode==="mirrored")image=base.flop()
      if(mode==="flat background")image=sharp(await base.png().toBuffer()).flatten({background:"#e7e3dc"})
      if(mode==="rotated")image=base.rotate(5,{background:"#00000000"})
      const {data,info:{width,height}}=await image.ensureAlpha().raw().toBuffer({resolveWithObject:true})
      const src={width,height,data:new Uint8ClampedArray(data)}
      const alpha=silhouette(src)
      const quality=usable(alpha,width,height)?inspectPhoto(src,alpha):undefined
      const photo={quality,color:p.color}
      const hint=identify(photo,"IMG0027.webp")
      if(!hint.kind)unknown++
      if(hint.kind&&groupOf(hint.kind)===p.group)correct++
      if(hint.kind===p.kind)types++
      if(mode==="mirrored"&&p.id==="olive"){
        assert.equal(identify(photo,"a.webp",[{...example,imageKey:quality!.key}]).kind,"Overshirt")
        assert.equal(identify(photo,"shoes_sneakers.webp").kind,"")
      }
    }
    counts.push({mode,correct,types,unknown})
  }
  console.log("Reprocessed Drape reference fixtures",counts)
  assert(counts[0].types>=40)
  assert(counts.every(row=>row.correct>=36&&row.types>=22))
}
void run()
