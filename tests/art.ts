import {strict as check} from "node:assert"
import {silhouette,usable,bounds} from "../app/silhouette"
import {vectorize,svgFile} from "../app/vector"
const w=200,h=205
const data=new Uint8ClampedArray(w*h*4)
const raster={data,width:w,height:h}
const index=(x:number,y:number)=>y*w+x
function make(bg:number[],shade:number){
  for(let x=0;x<w;x++)for(let y=0;y<h;y++){
    const t=(x/w-.5)*shade+Math.sin(y/68)*10
    const cloth=(x>49&&x<151&&y>24&&y<186)||(x>20&&x<180&&y>39&&y<81)
    const graphic=(x-100)**2+(y-89)**2
    const fill=cloth?graphic<450&&graphic>140?[250,250,250]:[26,22,23]:bg.map(c=>c+t)
    data.set([...fill,255],index(x,y)*4)
  }
}
for(const [bg,shade] of [[[225,193,145],95],[[126,170,220],80],[[242,240,239],10]] as const){
  make([...bg],shade)
  const old=data.slice()
  const a=silhouette(raster)
  check.deepEqual(data,old)
  check(usable(a,w,h))
  check.equal(a[index(4,115)],0)
  check.equal(a[index(172,140)],0)
  check.equal(a[index(39,55)],255)
  check.equal(a[index(100,71)],255)
  check.equal(a[index(100,89)],255)
  const box=bounds(a,w,h)!
  check.equal(box.x,21);check.equal(box.y,25)
  check.equal(box.w,159);check.equal(box.h,161)
  for(let i=0;i<a.length;i++)data[i*4+3]=a[i]
  check.deepEqual(silhouette(raster),a)
  const art=vectorize(raster)
  const svg=svgFile(art)
  check(svg.includes("<path"))
  check(!/image|data:|NaN|undefined|script|Infinity/.test(svg))
  check(svg.includes("#1a1617")&&svg.includes("#fafafa"))
  check(art.layers.some(l=>l.d.split("M").length>=3))
}
data.fill(255)
check(!usable(silhouette(raster),w,h))
check(!usable(new Uint8ClampedArray(w*h).fill(255),w,h))
console.log("Checked gradients, sleeves, enclosed graphics, alpha retention, SVG contours and empty masks.")

