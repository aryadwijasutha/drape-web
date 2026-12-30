import {readFileSync} from "node:fs"
import assert from "node:assert/strict"
import {readForm} from "../app/sculpt"
import {buildRig} from "../app/rig"
import {raster} from "../app/renderer"
import {mannequin} from "../app/turn"
import {catalogSamples,sections} from "../app/catalog"
import {defaults,resolve} from "../app/closet"
async function validate(){
  const file=new Uint8Array(readFileSync("public/model/form-02.glb"))
  assert.ok(file.length<5000000)
  const form=await readForm(file.buffer)
  const twill=form.get("Twill")!.folds!
  assert.ok(twill.some(v=>Math.abs(v)>1.5))
  assert.ok(Math.abs(twill[1])<.01&&Math.abs(twill[40*40*2+3])>.5)
  const draw=raster(180,330),img=new Uint8ClampedArray(180*330*4)
  let frames=0,max=0
  for(const section of sections)for(const shape of [-7,0,11]){
    const profile={...defaults(section),shoulders:shape,waist:shape,hips:shape}
    const items=resolve(["rust","denim","white"],catalogSamples)
    const body=mannequin(profile,section,items,{},"#d99a6e","#25242a",undefined,true)
    const rig=buildRig(body,new Map(),true,undefined,"balanced",undefined,form)
    const face=rig.cache.get("@form")!.mesh.geometry.getAttribute("position")
    const open=face.array.slice()
    rig.pose(2.21,1,0)
    assert.ok(face.array.some((n,i)=>n!==open[i]))
    rig.pose(3,1,0)
    assert.deepEqual(face.array,open)
    assert.ok(rig.cache.get("white")!.mesh.geometry.attributes.position.count>800)
    max=Math.max(max,rig.meshes.reduce((n,m)=>n+m.geometry.index!.count/3,0))
    for(const m of rig.meshes){
      const {position,skinWeight,skinIndex}=m.geometry.attributes
      assert.ok(position.array.every(Number.isFinite))
      assert.ok(m.geometry.index!.array.every(n=>n<position.count))
      assert.ok(skinIndex.array.every(n=>n<rig.rig.bones.length))
      for(let j=0;j<skinWeight.count;j++)assert.ok(Math.abs(1-skinWeight.getX(j)-skinWeight.getY(j))<.00001)
    }
    for(const shift of [0,1])for(let a=0;a<360;a+=45){
      rig.pose(.5,shift,0)
      draw(rig,img,a*Math.PI/180,1,false)
      for(let y=28;y<313;y++){
        let present=false
        for(let x=0;x<180;x++)if(img[(y*180+x)*4+3]){present=true;break}
        assert.ok(present,section+" gap at "+y)
      }
      frames++
    }
    rig.dispose()
  }
  console.log("GLB",file.length,"bytes,",frames,"posed views, up to",max,"triangles. Blink returns to rest.")
}
validate().catch(e=>{console.error(e);process.exitCode=1})
