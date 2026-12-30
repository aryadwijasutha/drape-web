import {readFileSync} from "node:fs"
import assert from "node:assert/strict"
import {combinedSamples,sections} from "../app/catalog"
import {readForm} from "../app/sculpt"
import {defaults,dimensions} from "../app/closet"
import {clothing} from "../app/fit"
import {cmReading,measurementPlans,trialValue} from "../app/garment-study"
import {study} from "../app/size-study"
import {supportedTypes} from "../app/item-types"
import {difference,tryPiece} from "../app/try-on"
import {clothingSize} from "../app/sizing"

async function run(){
  const full=await readForm(new Uint8Array(readFileSync("public/model/form-02.glb")).buffer)
  let checked=0,least=Infinity,weak=0
  const shirt=combinedSamples.find(p=>p.kind==="Dress shirt")!
  const jeans=combinedSamples.find(p=>p.kind==="Jeans")!
  const item={...shirt,garment:{chestCm:103.5,waistCm:96,sleeveCm:60}}
  assert.deepEqual(tryPiece(item,{chestCm:109}).garment,{chestCm:109,waistCm:96,sleeveCm:60})
  assert.equal(item.garment.chestCm,103.5)
  for(const invalid of ["","-3","12cm","0","401","1.000","1e2","NaN","Infinity"])assert.equal(trialValue(item,"chestCm",invalid),undefined)
  assert.equal(trialValue(item,"chestCm","103,75"),103.75)
  assert.equal(trialValue(item,"inseamCm","80"),undefined)
  const chest=measurementPlans(item,defaults("Women"),"Women",[item])[0]
  assert.equal(chest.key,"chestCm")
  const saved={...chest,body:98.25,reference:95}
  const a=trialValue(item,"chestCm","48,125",true)!,b=trialValue(item,"chestCm","49.13",true)!
  assert.deepEqual(cmReading(saved,a,b),{left:-2,right:.01,change:2.01,baseline:98.25,estimated:false})
  assert.deepEqual(cmReading(saved,b,a),{left:.01,right:-2,change:-2.01,baseline:98.25,estimated:false})
  assert.deepEqual(cmReading(chest,chest.reference!,chest.reference!),{left:0,right:0,change:0,baseline:chest.reference,estimated:true})
  assert.deepEqual(cmReading({...chest,key:"sleeveCm",reference:undefined},60.1,61.3),{change:1.2})
  for(const section of sections){
    const profile=defaults(section)
    const plans=measurementPlans(item,profile,section,[item,jeans],{sleeves:"rolled",tuck:"in"})
    assert.equal(plans[0].start,103.5)
    assert.equal(plans[0].origin,"Saved")
    assert(!plans.some(p=>p.key==="sleeveCm"||p.key==="lengthCm"))
    assert(!measurementPlans({...jeans,garment:{inseamCm:70}},profile,section,[jeans]).some(p=>p.key==="lengthCm"))
    for(const kind of supportedTypes){
      const item=combinedSamples.find(p=>p.kind===kind)!
      const before=JSON.stringify([profile,item])
      const plans=measurementPlans(item,profile,section,[item])
      assert.equal(plans.length>0,clothingSize(item))
      assert.equal(plans.length,new Set(plans.map(p=>p.key)).size)
      for(const plan of plans){
        assert.notEqual(plan.example,plan.start)
        if(plan.key==="chestCm"){
          const shape=dimensions(profile,section==="Women")
          const compare=(chestCm:number)=>clothing(tryPiece(item,{chestCm}),shape,[item])
          const a=compare(plan.start),b=compare(plan.example)
          assert.deepEqual([a.cuff,a.hem],[b.cuff,b.hem],kind+" chest changed garment length")
        }
        for(const form of [full,undefined]){
          const draw=(n:number)=>study(item,{[plan.key]:n},[item],profile,section,{},false,"#c38354","#483132",form)
          const a=draw(plan.start),b=draw(plan.example)
          const delta=difference(a,b),amount=delta.added+delta.removed
          if(process.env.DETAIL&&amount<160)console.log(section,kind,plan.key,form?"full":"fallback",amount)
          if(amount<10){
            weak++
            console.log("Check",section,kind,plan.key,form?"full":"fallback",plan.start,plan.example,amount)
          }
          least=Math.min(least,amount);checked++
        }
      }
      assert.equal(JSON.stringify([profile,item]),before)
    }
    console.log(section,checked,"pairs completed")
  }
  console.log(checked,"cm comparisons, smallest coverage change",least,"pixels,",weak,"weak pairs.")
  assert.equal(weak,0)
}
void run()
