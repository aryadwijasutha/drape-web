import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {Vector3,Matrix4} from "three"
import {combinedSamples,kinds,sections} from "../app/catalog"
import {boundsFor} from "../app/fit"
import {defaults,dimensions,resolve} from "../app/closet"
import {buildRig} from "../app/rig"
import {readForm} from "../app/sculpt"
import {raster} from "../app/renderer"
import {mannequin} from "../app/turn"

async function test(){
  const form=await readForm(new Uint8Array(readFileSync("public/model/form-02.glb")).buffer)
  const extras=combinedSamples.filter(p=>p.group==="Accessories")
  const w=180,h=330,draw=raster(w,h),pixels=new Uint8ClampedArray(w*h*4)
  let frames=0
  assert.deepEqual(new Set(extras.map(p=>p.kind)),new Set(Object.keys(kinds.Accessories)))
  for(const section of sections)for(const wide of [false,true]){
    const profile={...defaults(section),...(wide?{shoulders:9,waist:17,hips:11,arms:5,thighs:5}:{})}
    const base=resolve(["formal","navy"],combinedSamples)
    for(const extra of extras){
      const body=mannequin(profile,section,[...base,extra],{tuck:"in"},"#bd815f","#383131",undefined,true)
      for(const part of body.parts){
        assert(part.rings.every((r,i)=>r[3]>0&&r[4]>0&&r.every(Number.isFinite)&&(!i||r[0]>=part.rings[i-1][0])),extra.id)
      }
      const rig=buildRig(body,new Map(),true,undefined,wide?"performance":"balanced",undefined,form)
      assert(rig.cache.has(extra.id))
      let visible=0
      for(const [shift,step,inspect,poise] of [[0,0,0,0],[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]]){
        rig.pose(.84,shift,step,inspect,poise)
        const grip=rig.rig.bones.find(b=>b.name==="handbag")
        assert.equal(!!grip,extra.kind==="Handbag")
        if(grip){
          const fall=new Vector3(0,-1,0).transformDirection(grip.matrixWorld)
          assert(fall.y<-.98,"The bag should hang down from the palm in every pose")
          const palm=new Vector3(-body.wrist,630-346,10)
          const m=rig.rig.boneMatrices!
          assert(palm.clone().applyMatrix4(new Matrix4().fromArray(m,4*16))
            .distanceTo(palm.applyMatrix4(new Matrix4().fromArray(m,11*16)))<.001)
        }
        for(const angle of [0,1.48,Math.PI]){
          const mask=new Uint8Array(w*h)
          draw(rig,pixels,angle,1,false,0,undefined,{id:extra.id,mask})
          visible+=mask.reduce((n,m)=>n+m,0)
          frames++
        }
      }
      assert(visible>2,section+" "+extra.id+" hidden in all views")
      rig.dispose()
    }
    for(const watch of ["left","right"] as const){
      const items=resolve(["watch","chain","sling"],combinedSamples)
      const m=mannequin(profile,section,items,{watch},"#b58772","#413939",undefined,true)
      const side=(id:string)=>Math.sign(m.parts.find(p=>p.texture===id)!.rings[0][1])
      assert.equal(side("watch"),watch==="left"?1:-1)
      assert.equal(side("chain"),-side("watch"))
      for(const p of items.filter(v=>v.kind!=="Bag")){
        const anchor=boundsFor(p,dimensions(profile,section==="Women",{watch}),items)
        assert.equal(Math.sign(anchor[0]),side(p.id))
      }
      const straps=m.parts.filter(p=>p.rings[0][0]===124&&p.rings.at(-1)![0]>=264&&p.rings[0][1]<0)
      assert.equal(straps.length,2)
      assert(straps.some(p=>p.rings.some(r=>r[2]<-20)))
      assert(straps.some(p=>p.rings.some(r=>r[2]>20)))
    }
  }
  console.log(frames,"accessory views on both avatars, two builds and five poses. Handbag pivot, grip, gravity, wrists and strap passed.")
}
void test()
