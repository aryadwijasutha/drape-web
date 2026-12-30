import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {combinedSamples,sections} from "../app/catalog"
import {defaults,resolve} from "../app/closet"
import {buildRig} from "../app/rig"
import {readForm} from "../app/sculpt"
import {raster} from "../app/renderer"
import {mannequin} from "../app/turn"

async function run(){
  const form=await readForm(new Uint8Array(readFileSync("public/model/form-02.glb")).buffer)
  const w=215,h=390,draw=raster(w,h)
  const pixels=new Uint8ClampedArray(w*h*4),mask=new Uint8Array(w*h)
  let frames=0
  const cases=[
    ["leggings knees white","knees"],["denim crews white","crews"],["shorts ankles boots","ankles"],
    ["joggers knees boots","knees"],["shorts crews white","crews"],["shorts knees sandals","knees"],
    ["gloves watch","watch"],["mittens watch","watch"],["fingerless watch","watch"],["mittens chain","chain"],
    ["visor glasses gloves watch","visor"],["beanie shades gloves","shades"],["bucket glasses","bucket"]
  ]
  for(const section of sections)for(const [choice,id] of cases){
    const items=resolve(("plain "+choice).split(" "),combinedSamples)
    assert.equal(items.length,choice.split(" ").length+1)
    const p={...defaults(section),arms:5,thighs:6}
    const body=mannequin(p,section,items,{watch:section==="Men"?"right":"left"},"#c18658","#292121",undefined,true)
    const rig=buildRig(body,new Map(),true,undefined,"balanced",undefined,form)
    let shown=0
    for(const phase of [0,.19,.42,.68]){
      rig.pose(phase,0,0,0,0,0,false,phase?1:0)
      for(const a of [0,1.1,Math.PI,-1.1]){
        draw(rig,pixels,a,1,false,0,undefined,{id,mask})
        const n=mask.reduce((sum,m)=>sum+m,0)
        shown+=n
        frames++
      }
    }
    const hidden=["leggings knees white","denim crews white","shorts ankles boots","joggers knees boots"].includes(choice)
    if(hidden)assert.equal(shown,0,section+" sock breakthrough "+choice)
    else assert(shown>0,section+" hidden "+choice)
    if(id==="watch"||id==="chain"){
      const left=id==="watch"&&section==="Women"
      const band=body.parts.filter(p=>p.finish==="rib"&&Math.sign(p.rings[0][1])===(left?1:-1))
      assert.equal(band.length,1)
      assert.equal(band[0].rings[0][0],320)
      assert(shown>365,"a glove hid the wrist band")
    }
    rig.dispose()
  }
  // Skin, leather and soles may use identical colors. Only foot surfaces
  // can change to the sock color.
  for(const id of ["heel","loafer","sandals"]){
    const items=resolve([id,"crews"],combinedSamples).map(p=>p.id===id?{...p,color:"Black" as const}:p)
    const body=(tone:string)=>mannequin(defaults("Women"),"Women",items,{},tone,"#292121",undefined,true)
    const count=(skin:string)=>body(skin).parts.filter(p=>p.texture==="crews").length
    assert.equal(count("#242425"),count("#c18658"),id)
  }
  console.log(frames,"accessory layering views, 2 avatars and 4 walking phases.")
}
void run()
