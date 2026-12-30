import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {combinedSamples,sections,type Piece} from "../app/catalog"
import {defaults} from "../app/closet"
import {supportedTypes} from "../app/item-types"
import {readForm} from "../app/sculpt"
import {study} from "../app/size-study"
import {difference,type TrialDimensions} from "../app/try-on"
import {accessorySpecs} from "../app/accessory-size"

function trial(p:Piece,big:boolean):string|TrialDimensions{
  if(p.group==="Shoes")return big?{insoleCm:30,widthCm:11.5}:{insoleCm:24,widthCm:9}
  if(p.group==="Accessories"){
    const spec=accessorySpecs[p.kind]
    return {[spec.key]:spec.reference*(big?spec.high:spec.low)}
  }
  return big?"XXL":"XS"
}

// Both sizes use the exact same avatar, scale, camera and lighting.
// A result must be visible, inside the crop and responsive to dimensions.
async function run(){
 const full=await readForm(new Uint8Array(readFileSync("public/model/form-02.glb")).buffer)
 const rows=new Set<string>()
 const issues:string[]=[]
 let pairs=0,smallest=Infinity
 for(const kind of supportedTypes){
  const p=combinedSamples.find(q=>q.kind===kind)!
  const original=JSON.stringify(p)
  rows.add(p.kind)
  for(const section of sections)for(const form of [full,undefined]){
    const profile={...defaults(section),...(form?{height:-7,waist:19,hips:13,shoulders:11,arms:5,thighs:7}:{height:2,waist:-6,hips:-6,shoulders:-7})}
    for(const reverse of [false,true]){
      const label=[kind,section,form?"detailed":"standard",reverse?"alternate":"front"].join(" ")
      const render=(big:boolean)=>study(p,trial(p,big),[p],profile,section,{},reverse,"#c18658","#292121",form)
      const a=render(false),b=render(true)
      for(const {mask,width:w,height:h} of [a,b]){
        if(!mask.some(Boolean))issues.push(label+" invisible")
        if(mask.some((v,i)=>v&&(i<w||i>=w*(h-1)||i%w===0||i%w===w-1)))issues.push(label+" cropped")
      }
      const {added,removed}=difference(a,b),d=added+removed
      if(d<20)issues.push(label+" changed "+d+" pixels")
      smallest=Math.min(smallest,d)
      pairs++
    }
  }
  assert.equal(JSON.stringify(p),original)
  if(rows.size%12===0)console.log(rows.size,"types checked,",issues.length,"issues")
 }
 assert.equal(rows.size,supportedTypes.length)
 if(issues.length)console.log(issues.join("\n"))
 assert.deepEqual(issues,[])
 console.log(rows.size,"types,",pairs,"fixed-camera size pairs,",pairs*2,"renders. Min outline difference",smallest,"pixels.")
}
run().catch(e=>{console.error(e);process.exitCode=1})
