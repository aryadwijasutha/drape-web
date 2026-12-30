import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {readForm} from "../app/sculpt"
import {combinedSamples} from "../app/catalog"
import {defaults,resolve} from "../app/closet"
import {buildRig} from "../app/rig"
import {mannequin} from "../app/turn"
import {raster} from "../app/renderer"

// An accessory may be hidden by the wearer. Check visibility somewhere
// in a full turn, then inspect the composite for detached groups. Tint
// only the central torso so a passing hand or uncovered thigh is valid.
import {outfits,buildOffsets} from "../app/rotation-cases"
const w=184,h=330
const pixels=new Uint8ClampedArray(4*w*h),mask=new Uint8Array(w*h),draw=raster(w,h)
const visited=new Uint8Array(w*h),stack=new Int32Array(w*h)
function inspect(){
  visited.fill(0)
  let exposed=0,groups=0,biggest=0
  for(let i=0;i<w*h;i++){
    if(!pixels[i*4+3])continue
    if(i>=w*118&&i<w*151&&Math.abs(i%w-w/2)<12&&pixels[i*4]<10&&pixels[i*4+1]>100&&pixels[i*4+2]<10)exposed++
    if(visited[i])continue
    stack[0]=i;visited[i]=1
    let size=1
    for(let k=0;k<size;k++){
      const j=stack[k]
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
        const at=j+dy*w+dx
        if(j%w+dx<0||j%w+dx>=w||at<0||at>=mask.length||visited[at]||!pixels[at*4+3])continue
        visited[at]=1;stack[size++]=at
      }
    }
    if(size>=12)groups++
    biggest=Math.max(size,biggest)
  }
  return {exposed,groups,biggest}
}
// Negative controls ensure an empty view, an isolated accessory and
// a narrow exposed strip are each detected even with a passing baseline.
assert.equal(inspect().groups,0)
for(const origin of [80,122*w+90])for(let i=origin;i<origin+16;i++)pixels.set([0,255,0,255],4*i)
assert.equal(inspect().groups,2)
assert(inspect().exposed>0)
pixels.fill(0)
async function run(){
  const form=await readForm(new Uint8Array(readFileSync("public/model/form-02.glb")).buffer)
  let frames=0
  const issues:string[]=[]
  for(const [section,list,id,styling] of outfits){
    const outfit=resolve(list.split(" "),combinedSamples,styling)
    assert.equal(outfit.length,list.split(" ").length)
    const groups=outfit.map(p=>p.group)
    for(const part of ["Tops","Bottoms","Layers","Shoes","One-pieces"])assert(groups.filter(g=>g===part).length<=1,list)
    assert(groups.includes("Shoes")&&(groups.includes("One-pieces")||groups.includes("Tops")&&groups.includes("Bottoms")),list)
    for(const depth of [-1,0,1]){
      const p={...defaults(section),...buildOffsets(depth)}
      const body=mannequin(p,section,outfit,styling,"#c48665","#211713",undefined,true)
      for(const part of body.parts)if(part.inner==="torso")part.color=[0,255,0]
      const rig=buildRig(body,new Map(),true,undefined,"performance",undefined,form)
      for(const pose of [0,1]){
        rig.pose(.42,0,0,0,0,0,false,pose)
        let area=0
        for(let angle=0;angle<360;angle+=45){
          draw(rig,pixels,angle*Math.PI/180,1,false,0,undefined,{id,mask})
          const {exposed,groups,biggest}=inspect()
          if(exposed||groups!==1||biggest<2200)issues.push([list,depth,pose,angle,exposed,groups,biggest].join("/"))
          area+=mask.reduce((a,b)=>a+b,0)
          frames++
        }
        if(!area)issues.push(list+" invisible "+id+" "+pose+" "+depth)
      }
      if(id==="peci"&&depth===1){
        // Zoom in on the junction where the walking Oxford shirt used
        // to separate from the trousers at oblique angles.
        const crop=raster(500,500),tile=new Uint8ClampedArray(500*500*4)
        for(let degree=270;degree<=360;degree+=15){
          crop(rig,tile,degree*Math.PI/180,1,false,0,{top:417,range:120})
          for(let i=0;i<tile.length;i+=4)if(tile[i]<10&&tile[i+1]>100&&tile[i+2]<10)
            assert.fail("Visible torso under tucked waist at "+degree)
        }
      }
      rig.dispose()
    }
  }
  console.log(frames,"views of sixteen outfits on three builds in two poses. Flags",issues.length,issues.slice(0,10))
  assert.equal(frames,768)
  assert.equal(issues.length,0)
}
run().catch(e=>{console.error(e);process.exitCode=1})
