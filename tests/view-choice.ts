import assert from "node:assert/strict"
import {angles,bestDrawing,type Angle} from "../app/view-choice"
import {catalogSamples} from "../app/catalog"
import {defaults} from "../app/closet"
import {study} from "../app/size-study"
import {difference} from "../app/try-on"

async function check(){
  const count:Angle[]=[]
  const cache=new Map<Angle,{area:number}>()
  const draw=(a:Angle)=>{count.push(a);return {area:a==="Side"?150:a==="Front"?30:70}}
  const ok=()=>false,pass=async()=>{}
  assert.equal((await bestDrawing("Back",cache,draw,ok,pass))?.angle,"Back")
  assert.deepEqual(count,["Back"])
  assert.equal((await bestDrawing("Auto",cache,draw,ok,pass))?.angle,"Side")
  assert.equal((await bestDrawing("Front",cache,draw,ok,pass))?.angle,"Front")
  assert.equal((await bestDrawing("Auto",cache,draw,ok,pass))?.angle,"Side")
  assert.deepEqual(count,["Back","Front","Side"])
  assert.equal((await bestDrawing("Auto",new Map(),()=>({area:0}),ok,pass))?.angle,"Front")
  assert.equal((await bestDrawing("Auto",new Map(),a=>({area:a==="Back"?1:0}),ok,pass))?.angle,"Back")
  let stop=false
  count.length=0
  assert.equal(await bestDrawing("Auto",new Map(),draw,()=>stop,async()=>{stop=true}),undefined)
  assert.deepEqual(count,["Front"])
  await assert.rejects(bestDrawing("Auto",new Map(),()=>{throw Error("Unavailable")},ok,pass),/Unavailable/)
  const item=catalogSamples.find(p=>p.id==="rose")!,profile=defaults("Women")
  const views=new Map<Angle,{area:number}>()
  const best=await bestDrawing("Auto",views,a=>{
    const render=(size:string)=>study(item,size,[item],profile,"Women",{},a==="Side"?"side":a==="Back","#bb8757","#423124")
    const {added,removed}=difference(render("S"),render("XXL"))
    return {area:added+removed}
  },ok,pass)
  assert.ok(best&&best.drawing.area>0)
  assert.deepEqual([...views.keys()],angles)
  assert.equal(best.drawing.area,Math.max(...Array.from(views.values(),v=>v.area)))
  console.log("Manual, automatic, cached, canceled, ties and real garment passed.",best.angle)
}
check().catch(e=>{console.error(e);process.exitCode=1})
