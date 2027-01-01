import assert from "node:assert/strict"
import sharp from "sharp"
import {createElement} from "react"
import {renderToStaticMarkup} from "react-dom/server"
import {FlatControls} from "../app/flat-controls"
import {combinedSamples,kinds,type Piece} from "../app/catalog"
import {describeCutout,flatten,wornHint} from "../app/lay-raster"
import {sleeves} from "../app/fit"
import {automaticLay,displayKey,layShape} from "../app/flat-shape"
import {estimateFlatAspect} from "../app/flat-model"
import {bounds,silhouette,type Raster} from "../app/silhouette"
import {reviewQueue,saveQueue} from "../app/import-queue"
import {reviewEdit} from "../app/edit-guard"

// A button-down with a bent arm, placket and hidden waist. Every rejected
// pixel is bright red, including those in the V neck and under the arm.
function fixture(mirror:boolean){
  const width=210,height=260
  const alpha=new Uint8ClampedArray(width*height),data=new Uint8ClampedArray(width*height*4)
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=y*width+(mirror?width-1-x:x)
    const top=6+Math.max(0,Math.abs(x-117)-19)*.53
    const sleeve=21+Math.round(Math.abs(y-133)*.24)
    const arm=x>=sleeve&&x<sleeve+37&&y<220
    const keep=y>top&&y<251&&(x>=75&&x<162||arm||x>=162&&x<192&&y<223)
      &&Math.abs(x-117)>Math.max(-1,17-y*.42)
      &&!(y>223&&x>111&&x<122)
    alpha[i]=keep?255:0
    data.set(!keep?[255,0,0,255]:Math.abs(x-117)<3?[8,240,70,255]:
      arm&&y>88&&y<98?[192,200,72,255]:[15,32,92,255],4*i)
  }
  return {src:{data,width,height},alpha}
}
const type="Dress shirt",automatic=automaticLay()
const hint={kind:"T-shirt",source:"outline" as const,alternates:["T-shirt","Tank top"]}
for(const flip of [false,true]){
  const {src,alpha}=fixture(flip)
  const keep=alpha.slice(),original=src.data.slice()
  const shape=describeCutout(alpha,src.width,src.height)
  assert(shape?.collared)
  assert.equal(wornHint(hint,shape).kind,type)
  assert(wornHint(hint,shape).review)
  assert.equal(wornHint({...hint,source:"filename",kind:"Oxford shirt"},shape).kind,type)
  assert.equal(wornHint({...hint,source:"filename",kind:"Jeans"},shape).kind,"Jeans")
  for(const source of ["wardrobe","example"] as const)assert.equal(wornHint({...hint,source},shape).kind,"T-shirt")
  const out=flatten(src,alpha,type,automatic)!
  assert(out)
  assert.deepEqual(alpha,keep)
  assert.deepEqual(src.data,original)
  const row=Math.floor(out.height*.66)
  const coverage=(x:number)=>out.data[(row*out.width+Math.floor(out.width*x))*4+3]
  for(const x of [.095,.5,.905])assert.equal(coverage(x),255)
  for(const x of [.185,.815])assert.equal(coverage(x),0)
  assert(out.data[(row*out.width+out.width/2)*4+1]>150)
  let logo=0
  for(let i=0;i<out.data.length;i+=4){
    assert(out.data[i]<200,"unselected pixels entered output")
    if(out.data[i]>125){logo++;assert.equal(i/4%out.width<out.width*.5,!flip,"a print switched arms")}
    assert.equal(out.data[i+3],out.data[(Math.floor(i/4/out.width)*out.width+out.width-1-i/4%out.width)*4+3])
  }
  assert(logo>8)
  const wide=flatten(src,alpha,type,{...automatic,width:17})!
  const shift=flatten(src,alpha,type,{...automatic,axis:7})!
  assert(wide.width>out.width)
  assert.notDeepEqual(shift.data,out.data)
  assert.equal(flatten(src,alpha,"Cap",automatic),undefined)
  assert.equal(flatten(src,alpha.fill(0),type,automatic),undefined)
  assert.equal(flatten(src,alpha.fill(255),type,automatic),undefined)
}
const render=(patch:Partial<Parameters<typeof FlatControls>[0]>)=>renderToStaticMarkup(createElement(FlatControls,{
  value:automatic,download:"blob:local",change:()=>{},busy:false,failed:false,...patch
}))
assert.match(render({print:true}),/aria-label="Print angle"/)
assert.match(render({print:true}),/aria-label="Print size"/)
assert.doesNotMatch(render({}),/aria-label="Print angle"/)
assert.match(render({}),/href="blob:local" download="Drape-flat-lay.webp"/)
for(const opts of [{busy:true},{failed:true},{value:undefined},{download:"https:\/\/example.org"}]){
  assert.doesNotMatch(render(opts),/download=/)
}
const front="/api/wardrobe?image=123"
assert.equal(displayKey(front,type),front)
assert.equal(displayKey(front,"Cap",automatic),front)
assert.equal(new Set([displayKey(front,type),displayKey(front,type,automatic),displayKey(front,"T-shirt",automatic),
  displayKey(front,type,{...automatic,width:-5}),displayKey(front,type,{...automatic,axis:7})]).size,5)
async function batch(){
  const original=new Blob(["selected cutout"])
  const p:Piece={id:"one",name:"Black shirt",group:"Tops",kind:type,flatLay:automatic,color:"Black",pattern:"Solid",fit:"Regular"}
  const row={item:p,file:{} as File,mask:new Uint8ClampedArray(1),preview:{blob:original,url:"blob:one",color:p.color}}
  const queue=reviewQueue([row],[],"Men")
  assert.equal(queue[0].ready,true)
  const result=await saveQueue(queue,async(item,photo)=>{
    assert.deepEqual(item.flatLay,automatic)
    assert.equal(photo,original)
    return true
  },()=>{})
  assert.equal(result.saved,1)
  assert.equal(reviewQueue([{...row,item:{...p,kind:"Cap"}}],[],"Men")[0].item.flatLay,undefined)
  assert.equal(reviewEdit(p,{...p,flatLay:undefined},p).status,"conflict")
}
async function samples(){
  const supported=[...Object.keys(kinds.Tops),...Object.keys(kinds.Layers),...Object.keys(kinds.Bottoms)]
  const checked=new Set<string>()
  let n=0
  for(const p of combinedSamples){
    assert.equal(!!layShape(p.kind),supported.includes(p.kind))
    if(!layShape(p.kind))continue
    if(p.group==="Tops"||p.group==="Layers"){
      const cuff=sleeves(p.kind,p.group==="Layers")
      assert.equal(layShape(p.kind),!cuff?"vest":cuff<215?"short":cuff>250?"long":"mid",p.kind)
    }
    const {data,info:{width,height}}=await sharp("public"+p.photo).resize(164,190,{fit:"contain",background:"#0000"}).ensureAlpha().raw().toBuffer({resolveWithObject:true})
    const src:Raster={data:new Uint8ClampedArray(data),width,height}
    const alpha=silhouette(src),box=bounds(alpha,width,height)!
    const model=estimateFlatAspect(p.kind,alpha,width,box)
    assert(model&&model>.3&&model<1.8,p.name)
    const out=flatten(src,alpha,p.kind,automatic)
    assert(out,p.id)
    const kept=bounds(silhouette(out,0),out.width,out.height)
    assert(kept&&kept.h>.89*out.height&&kept.count>.2*out.height*out.width,p.name)
    checked.add(p.kind);n++
  }
  assert.deepEqual(checked,new Set(supported))
  console.log(n,"catalog masks across",checked.size,"types, two bent-arm poses, excluded pixels, adjustments and bulk save passed.")
}
batch().then(samples)
