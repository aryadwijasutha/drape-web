import assert from "node:assert/strict"
import {samples,women,type Piece} from "../app/catalog"
import {backLabel,changeFor,defaultBack,expectedSource,imageFor,outerPiece,placement,settingsFor,supportsBack,type BackEdit} from "../app/back-panel"
import {backTexture} from "../app/warp"
import {defaults} from "../app/closet"
import {mannequin,renderTurn} from "../app/turn"
import {reviewQueue,saveQueue,type Row} from "../app/import-queue"

const shirt:Piece=samples[0],layer=samples.find(p=>p.group==="Layers")!,dress=women.find(p=>p.group==="One-pieces")!
assert.equal(outerPiece([shirt,layer]),layer)
assert.equal(outerPiece([layer,shirt]),layer)
assert.equal(outerPiece([dress]),dress)
assert.equal(outerPiece(samples.filter(p=>p.group==="Shoes")),undefined)
for(const p of [...samples,...women])assert.equal(supportsBack(p.group),["Layers","Tops","One-pieces"].includes(p.group))
const saved:Piece={...shirt,rear:{...defaultBack,version:1,mode:"photo",revision:"a",image:"a/b"}}
const file=new Blob(["photo"])
const edit:BackEdit={prior:"a",revision:"b",settings:{mode:"photo",x:10,y:-15,zoom:130},remove:false,file}
assert.deepEqual(placement(defaultBack,380,500),{left:0,top:0,width:380,height:500})
const rect=placement(edit.settings,400,500)
assert.ok(Math.abs(rect.left+20)<.001&&Math.abs(rect.top+150)<.001&&rect.width===520&&rect.height===650)
assert.deepEqual(settingsFor(shirt),defaultBack)
assert.equal(imageFor(saved),"/api/wardrobe?image=a%2Fb")
assert.equal(imageFor(saved,edit),file)
assert.deepEqual(changeFor(edit),{settings:edit.settings,remove:false,prior:"a",revision:"b"})
assert.equal(imageFor(saved,{...edit,file:undefined,remove:true}),undefined)
assert.equal(expectedSource(-180,saved,true),"Back photo")
assert.equal(expectedSource(135,saved,false),"Estimated back")
assert.equal(expectedSource(225,shirt,true),"Estimated back")
assert.equal(expectedSource(180,shirt,true,{...edit,example:true}),"Sample print")
assert.equal(expectedSource(90,saved,true),"Estimated side")
assert.equal(expectedSource(359,saved,true),"")
assert.equal(backLabel(saved,{...edit,settings:{...defaultBack,mode:"plain"}}),"Plain back")

// Green sleeves surround a dark torso with a red off-centre graphic. A
// second photo must retain the graphic's handedness and omit both sleeves.
const flat={width:200,height:220,data:new Uint8ClampedArray(200*220*4)}
for(let y=0;y<220;y++)for(let x=0;x<200;x++){
  if(x>=45&&x<155)flat.data.set([x>=108&&x<137&&y>53&&y<120?245:10,10,15,255],4*(200*y+x))
  else if(y>=30&&y<95)flat.data.set([10,240,10,255],4*(200*y+x))
}
const target={width:96,height:128,data:new Uint8ClampedArray(96*128*4)}
const sample=(x:number,y:number)=>target.data[(96*y+x)*4]
const untouched=flat.data.slice()
assert.equal(backTexture(flat,target,false,shirt.kind),true)
assert.ok(flat.data.every((b,i)=>b===untouched[i]))
assert.equal(sample(66,50),245)
assert.equal(sample(30,50),10)
assert.ok(target.data.every((value,i)=>i%4!==1||value===10))
const full={width:100,height:260,data:new Uint8ClampedArray(100*260*4)}
for(let n=0;n<26000;n++)full.data.set([n<10000?100:200,80,90,255],4*n)
assert.ok(backTexture(full,target,true,"Midi dress"))
assert.equal(sample(45,120),100)
flat.data.fill(0)
flat.data.set([250,250,250,255],0)
assert.equal(backTexture(flat,target,false,shirt.kind),false)
const w=300,h=660
const frame={width:w,height:h,data:new Uint8ClampedArray(w*h*4)}
const tint=(r:number,g:number,b:number)=>({width:1,height:1,data:new Uint8ClampedArray([r,g,b,255])})
const rear=tint(255,0,255)
for(const items of [[shirt],[shirt,layer],[dress]]){
  const id=outerPiece(items)!.id
  const section=items[0].section??"Men"
  const model=mannequin(defaults(section),section,items,{},"#d99a6e","#25242a")
  const render=(angle:number,target?:string)=>{
    renderTurn(model,angle,new Map([[id,tint(0,255,0)]]),frame,new Float32Array(w*h),660,target?{id:target,map:rear}:undefined)
    let pink=0
    const data=frame.data
    for(let n=0;n<data.length;n+=4)if(data[n+1]<30&&data[n]>145&&data[n+2]>145)pink++
    return pink
  }
  render(0)
  const front=frame.data.slice()
  assert.equal(render(0,id),0)
  assert.ok(front.every((b,i)=>b===frame.data[i]),"Adding a back must preserve every front pixel")
  assert.equal(render(180,"different"),0)
  for(const a of [135,180,225])assert.ok(render(a,id)>500,id+" at "+a)
}
async function batch(){
  const row:Row={file:new File(["front"],"olive.webp"),item:shirt,preview:{url:"blob:test",blob:new Blob(["front"]),color:shirt.color},rear:edit}
  row.accepted=reviewQueue([row],[],"Men")[0].token
  const rows=reviewQueue([row],[],"Men")
  const received:BackEdit[]=[]
  const result=await saveQueue(rows,async(p,front,back)=>{
    assert.equal(p.id,shirt.id)
    assert.equal(front,row.preview?.blob)
    received.push(back!)
    return true
  },()=>{})
  assert.equal(result.saved,1)
  assert.deepEqual(received,[edit])
  console.log("Back panel metadata, garment selection, placement, source labels, classic rendering and bulk imports passed.")
}
void batch()
