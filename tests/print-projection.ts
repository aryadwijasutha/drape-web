import assert from "node:assert/strict"
import {printY,stretch,surface} from "../app/warp"

function raster(width:number,height:number,pixel:(x:number,y:number)=>number[]){
  const data=new Uint8ClampedArray(width*height*4)
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)data.set(pixel(x,y),4*(width*y+x))
  return {width,height,data}
}
const cloth=[28,24,45,255],empty=[255,255,255,0],red=[255,12,3,255]
const im=raster(240,250,(x,y)=>{
  if(y<25||y>=225)return empty
  if(x>=50&&x<190)return (x-133)**2+(y-96)**2<=25**2?red:cloth
  if(y>=38&&y<211&&(x<30||x>=210))return [20,x<30?80+5*x:5*(x-210),12,255]
  return empty
})
const original=im.data.slice()
const src=surface(im)
assert.deepEqual(src.core,[50,189])
const errors:number[]=[]
for(const h of [145,175,200,235,270])for(const taper of [-.14,0,.08]){
  const target=raster(200,h,(x,y)=>Math.abs(x-100)<70+taper*(y-.54*h)?cloth:empty)
  const mask=target.data.slice()
  stretch(src,target,"torso",false,false)
  let t=h,b=-1,l=200,r=-1
  for(let y=0;y<h;y++)for(let x=0;x<200;x++){
    const j=4*(y*200+x)
    assert.equal(target.data[j+3],mask[j+3])
    if(mask[j+3]===0)continue
    assert.ok(target.data[j+1]<=24,"Sleeve or matte on chest")
    if(target.data[j]>145){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
  }
  assert.ok(l<r&&t<b&&l+r>200)
  const err=Math.abs((1+r-l)/(1+b-t)-1)
  errors.push(err)
  assert.ok(err<=.044,JSON.stringify({h,taper,err,t,b,l,r}))
}
for(const mirror of [true,false]){
  const target=raster(64,64,()=>cloth)
  stretch(src,target,"sleeve",mirror,true)
  const vals=Array.from({length:64},(_,x)=>target.data[4*(64*30+x)+1])
  assert.ok(new Set(vals).size>56,"The space between arm and chest must not smudge cuffs")
  assert.ok(vals.every((v,i)=>!i||v>=vals[i-1]))
  assert.ok(vals[0]===(mirror?80:0))
}
for(const rate of [.05,.9,1.2,4]){
  for(let i=1;i<=1000;i++)assert.ok(printY(i/1000,rate)>printY((i-1)/1000,rate))
}
// The sleeve photographed with a turned cuff ends at 52%, despite
// being a long-sleeve shirt in the catalogue.
const rolled=surface(raster(120,220,(x,y)=>x>=24&&x<96?cloth:
  y>=21&&y<116&&(x<15||x>=105)?[10,207,4,255]:empty))
for(const side of [true,false]){
  const sleeve=raster(40,136,()=>cloth)
  stretch(rolled,sleeve,"sleeve",side,true)
  assert.ok(sleeve.data.every((v,i)=>i%4!==1||v===207))
}
const check=raster(4,4,(x,y)=>x===0&&y===0?empty:[11,22,33,255])
const tile=raster(80,80,()=>red)
stretch(surface(check),tile,"skirt",false,false)
for(let i=0;i<tile.data.length;i+=4)assert.equal(tile.data[i],11)
assert.deepEqual(im.data,original)
console.log(errors.length,"print shapes. Maximum aspect error",Math.max(...errors).toFixed(4),"Both cuffs, edge colors and alpha passed.")
