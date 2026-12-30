import assert from "node:assert/strict"
import sharp from "sharp"
import {catalogSamples,sections} from "../app/catalog"
import {defaults} from "../app/closet"
import {surface,clothTone} from "../app/warp"
import {study} from "../app/size-study"
import type {Texture} from "../app/turn"

async function run(){
  let cases=0
  for(const id of ["rose","denim","olive","blazer"]){
    const piece=catalogSamples.find(p=>p.id===id)!
    const {data,info}=await sharp("public"+piece.photo).ensureAlpha().raw().toBuffer({resolveWithObject:true})
    const fabric=clothTone(surface({width:info.width,height:info.height,data:new Uint8ClampedArray(data)}))
    assert.match(fabric!,/^#[0-9a-f]{6}$/)
    // Alpha zero exposes the measured base at every angle. Opaque test ink
    // must change the front only. No change is allowed outside the mask.
    const base={width:1,height:1,data:new Uint8ClampedArray(4),fabric}
    const ink={...base,data:new Uint8ClampedArray([246,5,161,255])}
    for(const gender of sections)for(const size of ["S","XXL"])for(const view of [false,"side",true] as const){
      const render=(map?:Texture)=>study(piece,size,[piece],defaults(gender),gender,{},view,"#ce9472","#433222",undefined,undefined,
        p=>{assert.equal(p.id,id);assert.equal(p.size,size);return map})
      const plain=render(),toned=render(base),printed=render(ink)
      assert.deepEqual(plain.mask,toned.mask)
      assert.deepEqual(toned.mask,printed.mask)
      let changed=0,printedArea=0
      for(let i=0;i<plain.mask.length;i++){
        const offset=i*4
        const delta=Math.abs(plain.data[offset]-toned.data[offset])+Math.abs(plain.data[offset+1]-toned.data[offset+1])
        const color=Math.abs(printed.data[offset+1]-toned.data[offset+1])
        if(!plain.mask[i])assert.equal(delta+color,0)
        if(delta>1)changed++
        if(color>10)printedArea++
      }
      assert(changed>100,id+" "+size+" "+view)
      if(!view)assert(printedArea>500)
      if(view===true)assert(printedArea<changed*.12)
      cases++
    }
  }
  console.log(cases,"comparison views using four sample colors. Coverage and unrelated pixels stayed identical.")
}
run().catch(e=>{console.error(e);process.exitCode=1})
