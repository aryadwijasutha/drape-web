import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {mannequin} from "../app/turn"
import {defaults,dimensions} from "../app/closet"
import {sections,catalogSamples,kinds} from "../app/catalog"
import {clothing} from "../app/fit"
import {readForm} from "../app/sculpt"
import {buildRig} from "../app/rig"
import {raster,shoeFrame} from "../app/renderer"
const jeans=catalogSamples.find(p=>p.id==="denim")!,shoe=catalogSamples.find(p=>p.id==="loafer")!
async function run(){
  const form=await readForm(new Uint8Array(readFileSync("public/model/form-02.glb")).buffer)
  for(const a of [.55,.68,.88])for(const scale of [.86,1,1.03]){
    const full=shoeFrame(scale,a,1,0,0)
    assert(full.range*a>=229&&full.top-full.range< -13)
    assert(121<shoeFrame(scale,a,0,0,0).top&&shoeFrame(scale,a,0,0,0).range<403*scale)
  }
  const draw=raster(124,132)
  let poses=0,patterns=0
  for(const section of sections){
    const p=defaults(section)
    const silhouettes=new Set<string>()
    const sport=new Set<string>()
    for(const kind of ["",...Object.keys(kinds.Shoes)]){
      const shoes={...shoe,kind}
      const body=mannequin(p,section,kind?[shoes]:[],{},"#d69973","#39333b",undefined,true)
      const rig=buildRig(body,new Map(),true,undefined,"performance",undefined,form)
      for(const m of rig.meshes)assert(m.geometry.attributes.position.array.every(Number.isFinite))
      for(const step of [0,1])for(let j=0;j<4;j++){
        rig.pose(0,0,step)
        const data=new Uint8ClampedArray(124*132*4)
        draw(rig,data,j*Math.PI*.5,1,false,0,{top:108,range:124})
        for(let y=20;y<112;y++){
          const row=data.subarray(y*496,(y+1)*496)
          assert(row.some((v,i)=>i%4===3&&v>0),kind+" gap at "+y)
        }
        if(j===1&&!step){
          // Compare geometry with all coloring, laces and shading ignored.
          const alpha=Buffer.from(data.filter((_,i)=>i%4===3)).toString("base64")
          silhouettes.add(alpha)
          if(body.form.trainer)sport.add(alpha)
        }
        poses++
      }
      rig.dispose()
    }
    assert.equal(sport.size,4)
    assert.equal(silhouettes.size,Object.keys(kinds.Shoes).length+1)
    const cut=(inseamCm:number)=>clothing({...jeans,garment:{inseamCm}},dimensions(p,section==="Women",{}),[jeans,shoe])
    assert.equal(cut(49).compression,0)
    assert(cut(100).compression>cut(75).compression)
    for(const kind of ["Joggers","Jeans","Leggings","Cargo pants","Dress trousers"])for(const inseamCm of [41,69,85,110])for(const cuffs of ["normal","single","double"] as const){
      const fitted={...jeans,kind,garment:{inseamCm}}
      const b=mannequin(p,section,[fitted,{...shoe,kind:"Boots"}],{cuffs},"#d69973","#39333b",undefined,true)
      for(const panel of b.parts.filter(s=>s.texture===jeans.id&&s.joint==="leg")){
        assert(panel.rings.every(([y],i,a)=>!i||a[i-1][0]<y))
        if(kind==="Leggings"||cuffs!=="normal"&&kind!=="Joggers")assert.equal(panel.sewn!.compression,0)
      }
      patterns++
    }
  }
  console.log(poses,"footwear renders plus",patterns,"inseam, boot and cuff combinations passed")
}
run().catch(e=>{console.error(e);process.exitCode=1})
