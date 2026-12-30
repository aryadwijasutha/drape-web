import assert from "node:assert/strict"
import {buildRig} from "../app/rig"
import {raster} from "../app/renderer"
import {mannequin} from "../app/turn"
import {defaults,resolve} from "../app/closet"
import {catalogSamples} from "../app/catalog"
import {looks} from "../app/sample-looks"

const w=150,h=275
const draw=raster(w,h)
const tint=(r:number,g:number,b:number)=>({width:1,height:1,data:new Uint8ClampedArray([r,g,b,255])})
// A centered chest print, surrounded by unprinted fabric. With a turned
// shoulder some of the front of the sleeve is visible from behind.
const front={width:30,height:66,data:new Uint8ClampedArray(30*66*4)}
for(let y=18;y<26;y++)for(let x=11;x<19;x++)front.data.set([0,255,0,255],4*(y*30+x))
const rear=tint(255,0,255)
let count=0
for(const [i,look] of looks.entries()){
  const items=resolve(look.pieces,catalogSamples)
  const id=look.pieces[0]
  const body=mannequin({...defaults(look.section),waist:i*3,shoulders:i*2},look.section,items,{buttons:"one"},"#d99a6e","#25242a")
  for(const tier of ["performance","balanced","high"] as const)for(const upload of [false,true]){
    const model=buildRig(body,new Map([[id,front]]),true,upload?{id,map:rear}:undefined,tier)
    assert.ok(model.rig.bones.length>=11)
    for(const m of model.meshes){
      assert.equal(m.skeleton,model.rig)
      const {position,skinWeight}=m.geometry.attributes
      assert.ok(position.array.every(Number.isFinite))
      assert.ok(m.geometry.index!.array.every(n=>n<position.count))
      for(let j=0;j<skinWeight.count;j++)assert.ok(Math.abs(1-skinWeight.getX(j)-skinWeight.getY(j))<.00001)
    }
    const poses=new Set<string>()
    for(const [shift,step] of [[0,0],[1,0],[0,1]]){
      model.pose(.5,shift,step)
      assert.ok(model.rig.boneMatrices!.every(Number.isFinite))
      for(let a=0;a<360;a+=45){
        const pixels=new Uint8ClampedArray(w*h*4)
        draw(model,pixels,Math.PI*a/180,body.scale,false)
        count++
        let green=0,magenta=0,visible=0
        for(let n=0;n<pixels.length;n+=4){
          if(pixels[n+3]===0)continue
          visible++
          if(pixels[n+1]>150&&pixels[n]+pixels[n+2]<50)green++
          if(pixels[n+1]<30&&pixels[n]>145&&pixels[n+2]>145)magenta++
        }
        assert.ok(visible>1600)
        if(a===0){
          poses.add(Buffer.from(pixels).toString("base64"))
          assert.ok(green>400)
          assert.equal(magenta,0)
        }
        if(a===180){
          assert.equal(green,0,"Front graphics must never be mirrored onto the back")
          if(upload)assert.ok(magenta>380)
          else assert.equal(magenta,0)
        }
      }
    }
    assert.equal(poses.size,3)
    model.dispose()
  }
}
console.log("3D fitting passed",count,"frames, shared skeletons, poses and front/back texture isolation")
