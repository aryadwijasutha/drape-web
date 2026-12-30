import assert from "node:assert/strict"
import sharp from "sharp"
import {groups,kinds,combinedSamples,catalogSamples,visibleSamples,groupOf,sectionOf,availableForMatching} from "../app/catalog"
import {typeIndex,matchesSearch,supportedTypes} from "../app/item-types"
import {outlines} from "../app/type-outlines"
import {defaults,wear,validSelection} from "../app/closet"
import {mannequin} from "../app/turn"
import {raster} from "../app/renderer"
import {buildRig} from "../app/rig"
import {readForm} from "../app/sculpt"
import {readFileSync} from "node:fs"
async function run(){
  const types=new Set(supportedTypes)
  assert.equal(new Set(catalogSamples.map(p=>p.id)).size,catalogSamples.length)
  assert.deepEqual(new Set(combinedSamples.map(p=>p.kind)),types)
  assert.deepEqual(new Set(outlines.map(([name])=>name)),types)
  assert.equal(new Set(combinedSamples.map(p=>p.photo)).size,combinedSamples.length)
  const index=typeIndex(visibleSamples("Both"))
  assert.deepEqual(index.map(g=>g.group),groups)
  for(const {group,rows} of index)assert.deepEqual(rows.map(r=>r.kind),Object.keys(kinds[group]))
  for(const section of ["Men","Women"] as const){
    for(const item of visibleSamples(section))assert.equal(sectionOf(item),section)
  }
  assert.equal(typeIndex([], "batik").length,0)
  assert.deepEqual(typeIndex(combinedSamples,"kemeja batik")[0].rows.map(r=>r.kind),["Batik shirt"])
  assert(typeIndex(combinedSamples,"kerudung")[0].rows[0].kind==="Hijab")
  const form=await readForm(new Uint8Array(readFileSync("public/model/form-02.glb")).buffer)
  const w=124,h=227,draw=raster(w,h)
  let views=0
  for(const p of combinedSamples){
    assert(p.sample&&availableForMatching(p)&&groupOf(p.kind)===p.group&&matchesSearch(p,p.kind),p.id)
    const {data,info}=await sharp("public"+p.photo).ensureAlpha().raw().toBuffer({resolveWithObject:true})
    const alpha=data.filter((_,i)=>i%4===3)
    assert(info.height>100&&info.width>72&&alpha.some(x=>x<20)&&alpha.some(x=>x>240),p.id)
    for(const section of ["Men","Women"] as const){
      const worn=wear([],p)
      assert(validSelection(worn,section))
      const body=mannequin(defaults(section),section,worn,{},"#ce966e","#282535",undefined,true)
      const rig=buildRig(body,new Map(),true,undefined,"performance",undefined,form)
      assert(rig.cache.has(p.id),p.id)
      const mask=new Uint8Array(w*h)
      const pixels=new Uint8ClampedArray(w*h*4)
      let covered=0
      for(const angle of [0,Math.PI*.43,Math.PI]){
        rig.pose(.4,0,0,1)
        draw(rig,pixels,angle,1,false,0,undefined,{id:p.id,mask})
        covered+=mask.reduce((n,m)=>n+m,0)
        views++
      }
      assert.ok(covered>0,p.id+" invisible on "+section)
      rig.dispose()
    }
  }
  console.log(types.size,"item types,",combinedSamples.length,"cutouts,",views,"3D views across both avatars passed")
}
run()
