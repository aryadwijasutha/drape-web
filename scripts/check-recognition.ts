// Robustness check on reprocessed known pieces. This does not estimate
// accuracy on new garments. Use a separate set of labeled photos for that.
import sharp from "sharp"
import {combinedSamples,groupOf} from "../app/catalog"
import {supportedTypes} from "../app/item-types"
import {identify} from "../app/identify"
import {inspectPhoto} from "../app/photo-review"
import {silhouette,usable} from "../app/silhouette"

function tally(){return {total:0,exact:0,shortlist:0,group:0,review:0,wrongGroup:0}}
export async function evaluate(){
  const byType=Object.fromEntries(supportedTypes.map(k=>[k,tally()]))
  const byView={} as Record<string,ReturnType<typeof tally>>
  const all=tally()
  const failures:Record<string,string[]>={}
  for(const p of combinedSamples){
    for(const mode of ["upright","mirror","left","right","far","beige","jpeg"]){
      const blank="#00000000"
      let base=sharp("public"+p.photo).resize(196,220,{fit:"contain",background:blank})
      if(mode==="mirror")base=base.flop()
      if(mode==="left"||mode==="right"||mode==="far")base=base.rotate(mode==="left"?-5:mode==="right"?5:10,{background:blank})
      if(mode==="beige"||mode==="jpeg"){
        base=sharp(await base.png().toBuffer()).flatten({background:mode==="beige"?"#e7e3dc":"#ebf1fa"})
        if(mode==="jpeg")base=sharp(await base.jpeg({quality:84}).toBuffer())
      }
      const {info:{width,height},data}=await base.ensureAlpha().raw().toBuffer({resolveWithObject:true})
      const src={width,height,data:new Uint8ClampedArray(data)}
      const alpha=silhouette(src)
      const quality=usable(alpha,width,height)?inspectPhoto(src,alpha):undefined
      const hint=identify({quality,color:p.color},"IMG_5723.webp")
      const right=hint.kind===p.kind,group=!!hint.kind&&groupOf(hint.kind)===p.group
      for(const n of [all,byType[p.kind],byView[mode]??=tally()]){
        n.total++
        if(right)n.exact++
        if(right||hint.alternates.includes(p.kind))n.shortlist++
        if(!hint.kind)n.review++
        else if(group)n.group++
        else n.wrongGroup++
      }
      if(!right)(failures[p.id]??=[]).push(mode+" "+(hint.kind||"?"))
    }
  }
  return {all,byView,byType,failures}
}
if(process.argv[1]?.endsWith("check-recognition.ts"))evaluate().then(r=>console.log(JSON.stringify(r,null,2)))
