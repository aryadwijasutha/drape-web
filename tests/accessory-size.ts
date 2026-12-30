import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {accessorySpecs,accessoryFit} from "../app/accessory-size"
import {kinds,combinedSamples,sections} from "../app/catalog"
import {tryPiece,difference} from "../app/try-on"
import {mannequin} from "../app/turn"
import {readForm} from "../app/sculpt"
import {defaults} from "../app/closet"
import {study} from "../app/size-study"
import {measuresFor} from "../app/sizing"

async function run(){
  assert.deepEqual(new Set(Object.keys(accessorySpecs)),new Set(Object.keys(kinds.Accessories)))
  assert.equal(accessoryFit("__proto__"),undefined)
  const full=await readForm(new Uint8Array(readFileSync("public/model/form-02.glb")).buffer)
  let frames=0,smallest=Infinity
  const issues:string[]=[]
  for(const [kind,spec] of Object.entries(accessorySpecs)){
    const item=combinedSamples.find(p=>p.kind===kind)!
    const {key,low,high,reference}=spec
    assert(measuresFor(item.group,kind).includes(key))
    assert.equal(accessoryFit(kind)?.factor,1)
    assert.equal(accessoryFit(kind,{[key]:reference})?.factor,1)
    assert.equal(accessoryFit(kind,{[key]:400})?.factor,high)
    assert.equal(accessoryFit(kind,{[key]:.02})?.factor,low)
    const before=JSON.stringify(item)
    for(const section of sections)for(const form of [full,undefined]){
      const profile={...defaults(section),...(form?{shoulders:9,waist:17,hips:12,arms:5,height:-14}:{})}
      const styling={watch:section==="Men"?"left" as const:"right" as const}
      const large=tryPiece(item,{[key]:reference*high})
      const body=mannequin(profile,section,[large],styling,"#b88861","#292626",undefined,!!form)
      const parts=body.parts.filter(p=>p.accessoryId===item.id)
      assert.ok(parts.length,kind)
      for(const part of parts)assert.ok(part.rings.every((r,i)=>r.every(Number.isFinite)&&r[3]>0&&r[4]>0&&(!i||r[0]>=part.rings[i-1][0])),kind)
      if(kind==="Handbag")assert.ok(parts.some(s=>s.rings.some(([y,x,z])=>y===346&&x===-body.wrist&&z===10)))
      for(const angle of [false,true]){
        const show=(f:number)=>study(item,{[key]:reference*f},[item],profile,section,styling,angle,"#b88861","#292626",form)
        const a=show(low),b=show(high),delta=difference(a,b)
        const change=delta.added+delta.removed
        smallest=Math.min(smallest,change)
        const name=[kind,section,form?"detail":"basic",angle?"angle":"front"].join(" ")
        if(change<20)issues.push(name+" changed "+change)
        for(const {mask,width,height} of [a,b]){
          if(!mask.some(Boolean))issues.push(name+" invisible")
          if(mask.slice(0,width).some(Boolean)||mask.slice(-width).some(Boolean))issues.push(name+" vertical crop")
          if(mask.some((v,i)=>v&&(i%width===0||i%width===width-1)))issues.push(name+" horizontal crop")
        }
        frames++
      }
    }
    assert.equal(before,JSON.stringify(item))
  }
  assert.deepEqual(issues,[])
  console.log(frames,"fixed-camera accessory comparisons across both avatars, two angles and two models. Minimum changed pixels",smallest)
}
run().catch(e=>{console.error(e);process.exitCode=1})
