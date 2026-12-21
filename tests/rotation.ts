import assert from "node:assert/strict"
import {samples,women,type Piece} from "../app/catalog"
import {defaults,type Styling} from "../app/closet"
import {clothing} from "../app/fit"
import {dimensions} from "../app/closet"
import {clothTone,surface} from "../app/warp"
import {mannequin,renderTurn,type Texture} from "../app/turn"

const model=defaults("Women")
const piece=(id:string)=>[...women,...samples].find(p=>p.id===id)!
const set=["heel","purse","rose","wide"].map(piece)
const width=300,height=660
const image={width,height,data:new Uint8ClampedArray(width*height*4)}
const depth=new Float32Array(width*height)
function render(degrees:number,items:Piece[]=set,style:Styling={},profile=model,maps=new Map<string,Texture>()){
  const section=items[0].section??"Men"
  const body=mannequin(profile,section,items,style,"#d99a6e","#25242a")
  renderTurn(body,degrees,maps,image,depth)
}
function blue(y1:number,y2:number,x1=0,x2=width){
  let count=0
  for(let y=y1;y<y2;y++)for(let x=x1;x<x2;x++){
    const off=4*(y*width+x)
    if(image.data[off+2]>image.data[off]+22)count++
  }
  return count
}
const leaks=[359,100,90,180,270,0,45,135,225,315].map(angle=>{
  render(angle)
  return {angle,pixels:blue(256,298)}
})
console.log("Denim above the untucked blouse hem",leaks)
assert.ok(leaks.every(l=>l.pixels===0))

// The same outfit should reveal the waistband only where a tuck opens it.
render(0,set,{tuck:"in"})
assert(blue(262,284,133,167)>670)
render(0,set,{tuck:"front"})
assert(blue(264,280,140,160)>275)
render(180,set,{tuck:"front"})
assert.equal(blue(256,298),0)
render(0,set,{tuck:"out",sleeves:"rolled"})
assert.equal(blue(256,298),0)

// Uploaded fabric and catalogue colours can differ. A back view should
// preserve the fabric's actual tone even without a rear photograph.
const swatch=new Uint8ClampedArray(64*4)
for(let i=6;i<42;i++)swatch.set([180,162,145,255],i*4)
for(let i=42;i<52;i++)swatch.set([245,220,205,255],i*4)
assert.equal(clothTone(surface({width:8,height:8,data:swatch})),"#b4a291")
const cloth={width:1,height:1,data:new Uint8ClampedArray([180,162,145,255]),fabric:"#b4a291"}
render(180,set,{},model,new Map([["rose",cloth]]))
const back=(width*225+150)*4
assert(image.data[back+1]>image.data[back+2])
const painted=(x:number,y:number)=>!!image.data[4*(width*y+x+150)+3]
render(0)
assert(!painted(0,452)&&!painted(0,500),"separate knees for wide-leg jeans")
assert(painted(66,575)&&painted(-66,575),"wide-leg silhouette")
render(90)
assert(painted(-8,630)&&painted(37,630)&&!painted(10,625),"heel, toe and arch")
for(const angle of [90,270]){
  render(angle)
  const sign=angle===90?1:-1
  for(let y=591;y<632;y++)assert(Array.from({length:78},(_,i)=>i-18).some(x=>painted(x*sign,y)),"detached shoe")
}

// Check one full revolution plus different body proportions and garment cuts.
let checks=0
for(let deg=0;deg<360;deg++){
  render(deg)
  assert.equal(blue(256,298),0,"waist at "+deg)
  checks++
}
for(const outfit of [set,[piece("olive"),piece("denim")],[piece("rose"),piece("pleat")],
   [piece("rose"),piece("wide"),piece("blazer")],[piece("knit"),piece("denim")]]){
  for(const shape of [{waist:0,hips:0},{waist:17,hips:11},{waist:-7,hips:12},{waist:22,hips:-10}]){
    const profile={...model,...shape}
    const upper=outfit.find(p=>p.group==="Tops")!,bottom=outfit.find(p=>p.group==="Bottoms")!
    const marked=outfit.map(p=>p===bottom?{...p,color:"Blue" as const,fit:"Oversized" as const}:{...p,color:"Pink" as const})
    const cut=clothing(upper,dimensions(profile,upper.section==="Women"),marked)
    for(const angle of [0,45,89,100,160,180,225,270,311,359]){
      render(angle,marked,{tuck:"out"},profile)
      assert.equal(blue(256,Math.min(312,Math.floor(cut.hem))),0,upper.name+" "+JSON.stringify(shape)+" "+angle)
      checks++
    }
  }
}
console.log("Passed",checks,"waist checks, tuck positions, fabric tone and high heel geometry.")
