import {localCorrection,omitted} from "../app/cut-correction"
import assert from "node:assert/strict"
import sharp from "sharp"
import {silhouette,usable,type Raster} from "../app/silhouette"
import {isolate} from "../app/selection"

// Use only shipped sample garments. Artificial obstructions and a mannequin
// provide known ground truth for retained pixels without using a person's image.
const names=["olive","plain","rose","oxford","boxy","rib","blazer","knit","outer","jacket"]
const extraNames=["ink","batik","cardi","hoodie","flannel","rust","formal","merino","crop","bomber","tunic","wind"]
const w=200,h=240
async function fixture(name:string,mode:"single"|"worn"|"busy",tone?:number[]){
  const png=await sharp("public/pieces/"+name+".webp").resize(152,148,{fit:"contain",background:"#00000000"}).ensureAlpha().raw().toBuffer()
  const data=new Uint8ClampedArray(w*h*4)
  const expected=new Uint8Array(w*h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,dx=x-100
    const model=mode==="worn"&&((dx**2+(y-28)**2)<20**2||y>27&&y<105&&Math.abs(dx)<11||y>83&&y<211&&Math.abs(Math.abs(dx)-51)<8||y>158&&Math.abs(dx)<46)
    const prop=mode==="busy"&&(x<17&&x>4&&y>44&&y<97||x>180&&x<195&&y>170&&y<229)
    const j=4*((y-47)*152+x-24),cloth=x>=24&&x<176&&y>=47&&y<195&&png[j+3]>120
    const v=mode==="busy"?182+Math.round(14*Math.sin(.2*x)*Math.cos(y*.15)):tone?226:242
    data.set(cloth?[png[j],png[j+1],png[j+2],255]:model?[...(tone??[188,115,82]),255]:prop?[46,60,88,255]:tone?[v-8,v-12,v,255]:[v,v-2,v-6,255],4*i)
    expected[i]=cloth?1:model?2:0
  }
  return {source:{width:w,height:h,data} as Raster,expected}
}
function audit(mask:Uint8ClampedArray,expected:Uint8Array){
  let missing=0,model=0,extra=0,area=0
  for(let i=0;i<mask.length;i++){
    if(expected[i]===1){area++;if(mask[i]<128)missing++}
    else if(mask[i]>=128){if(expected[i]===2)model++;else extra++}
  }
  assert(area>900)
  return {missing,model,extra,area,review:!usable(mask,w,h)||missing+model+extra>area*.04}
}
async function run(){
  const sets:{mode:"single"|"worn"|"busy";tone?:number[];limit:number}[]=[
    {mode:"single",limit:0},{mode:"worn",limit:0},{mode:"busy",limit:1},
    {mode:"worn",tone:[104,69,53],limit:3},{mode:"worn",tone:[237,198,163],limit:1},
    {mode:"worn",tone:[200,145,100],limit:1},{mode:"busy",tone:[188,115,82],limit:1}
  ]
  for(const {mode,tone,limit} of sets){
    const pieces=tone?extraNames:names
    let review=0,after=0,ms=0
    for(const name of pieces){
      const {source,expected}=await fixture(name,mode,tone)
      const mask=silhouette(source)
      const before=audit(mask,expected)
      if(before.review)review++
      const start=performance.now()
      const marks=[
        {keep:true,radius:3,points:[{x:100,y:85},{x:100,y:139}]},
        {keep:false,radius:3,points:[{x:99,y:25}]},
        {keep:false,radius:3,points:[{x:49,y:203}]},
        {keep:false,radius:3,points:[{x:151,y:203}]},
        {keep:false,radius:3,points:[{x:91,y:221}]},
        {keep:false,radius:3,points:[{x:10,y:62}]},
        {keep:false,radius:3,points:[{x:187,y:198}]}
      ]
      const corrected=mode==="single"?mask:isolate(source,marks)
      ms+=performance.now()-start
      const stats=audit(corrected,expected)
      if(stats.review)after++
      if(mode==="worn"&&name==="jacket"){
        const retry=isolate(source,[...marks,{keep:true,radius:2,points:[{x:94,y:57},{x:104,y:57}]}])
        const a=audit(retry,expected)
        assert(a.missing<110&&a.model===0&&a.extra<=20,"A Keep stroke should recover the pale collar cleanly")
        console.log("Missing fabric after marking the collar",stats.missing,"to",a.missing)
      }
      if(process.env.DETAIL)console.log(mode,name,before,stats)
      assert.equal(corrected.length,w*h)
    }
    if(mode==="single")assert.equal(review,0)
    else assert.ok(after<=limit&&after<review,"Check foreground selection quality in "+mode)
    console.log(mode,"outside 4% pixel error or unusable",review,"/",pieces.length,"before,",after,"after fixed marks, processing time",Math.round(ms),"ms")
  }
}

async function verifyEdits(){
  const ids=[...names,...extraNames,"tank","cami","active","sport","coat","little","sage","daydress"]
  assert.equal(new Set(ids).size,30)
  let recovered=0,removed=0,hard=0,leaked=0,total=0
  for(const mode of ["worn","busy"] as const)for(const [index,id] of ids.entries()){
    const {source,expected}=await fixture(id,mode,[[95,62,48],[221,175,137],[187,124,85]][index%3])
    // Place a correction on an actual visible fabric patch in the left
    // half of the sample, using the original alpha as a test oracle only.
    let pick=0,best=-1
    for(let y=64;y<152;y++)for(let x=25;x<95;x++){
      let coverage=0
      for(let j=y-4;j<=y+4;j++)for(let k=x-4;k<=x+4;k++)coverage+=+(expected[j*w+k]===1)
      const score=coverage*100-x
      if(score>best){pick=y*w+x;best=score}
    }
    const x=pick%w,y=Math.floor(pick/w)
    const keep={keep:true,radius:2,points:[{x,y}]}
    const remove={keep:false,radius:3,points:[{x:100,y:27}]}
    const pre=[{keep:true,radius:2,points:[{x:100,y:89},{x:100,y:126}]},
      {keep:false,radius:2,points:[{x:52,y:208},{x:148,y:208}]}]
    const proposed=isolate(source,[...pre,remove,keep])
    if(audit(proposed,expected).review)hard++
    const before=proposed.slice()
    // A missing patch and unrelated residue elsewhere in the picture.
    for(let i=0;i<before.length;i++){
      if(Math.hypot(i%w-x,Math.floor(i/w)-y)<=4)before[i]=0
      if(Math.hypot(i%w-100,Math.floor(i/w)-27)<=6)before[i]=255
    }
    const original=before.slice()
    const next=localCorrection(before,proposed,w,h,keep)
    const clean=localCorrection(next,proposed,w,h,remove)
    assert.deepEqual(before,original)
    assert.equal(next[27*w+100],255)
    assert.equal(next[pick],clean[pick])
    for(let i=0;i<before.length;i++){
      assert(next[i]>=before[i]&&clean[i]<=next[i])
      assert.equal(omitted(clean[i],255)+clean[i],255)
      if(next[i]!==before[i]){
        assert(Math.hypot(i%w-x,Math.floor(i/w)-y)<=8.001)
        if(expected[i]!==1)leaked++
      }
      if(clean[i]!==next[i])assert(Math.hypot(i%w-100,Math.floor(i/w)-27)<=12.001)
      if(Math.hypot(i%w-x,Math.floor(i/w)-y)<=4&&expected[i]===1){total++;if(clean[i]>127)recovered++}
    }
    if(clean[27*w+100]===0)removed++
  }
  assert.equal(omitted(0,0),0)
  assert.equal(omitted(85,100),15)
  console.log("60 composites with marked corrections.",recovered,"of",total,"fabric pixels restored.",leaked,"extra pixels.",removed,"of 60 removal centers cleared.",hard,"guided full masks still need review.")
  assert(recovered/total>.93&&removed===60&&leaked<50)
}
void run().then(verifyEdits)
