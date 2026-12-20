import {strict as assert} from "node:assert"
import {all,samples,women,sectionOf,type Piece,type Focus} from "../app/catalog"
import {fresh,dimensions,defaults} from "../app/closet"
import {clothing,accessoryBox} from "../app/fit"
import {dayKey,climates} from "../app/personal"
import {preferences,neglected,signature,learn,brandHistory,pack,gaps,tripDate,type ClosetData} from "../app/advisor"
import {rank} from "../app/style"
const empty:ClosetData={votes:[],calendar:[],tastes:{},favorites:[],wishes:[]}
const ids=["olive","khaki","white","shades"]
const look=samples.filter(p=>ids.includes(p.id))
const high:ClosetData={...empty,tastes:{Men:["Smart casual","Minimalist"]},votes:[{ids,like:true,section:"Men"}],calendar:[{
  ...fresh(look),section:"Men",id:"test",worn:true,day:dayKey(),title:"Outfit",rating:{comfort:4,confidence:4,appearance:5}
}]}
const disliked:ClosetData={...empty,votes:[{ids,like:false,section:"Men"}]}
const learned=learn(samples,high,"Men")
assert.ok(learned.bias(look[0])>0&&learned.pair(look)>0)
assert.ok(learn(samples,disliked,"Men").bias(look[1])<0)
assert.equal(learn(women,high,"Women").points.size,0)
const plain=preferences(samples,empty,"Men","Top picks")
assert.equal(plain.bias!(look[1]),0)
const rare=preferences(samples,high,"Men","Rediscover")
assert.ok(rare.bias!(look[1])<rare.bias!(samples[5]))
assert.equal(neglected(samples,high).at(-1)?.count,1)
assert.ok(preferences(samples,high,"Men","Today").bias!(look[0])<0)
assert.equal(tripDate("2026-12-29",4),"2027-01-02")
assert.equal(tripDate("2028-02-28",1),"2028-02-29")
for(const wardrobe of [samples,women]){
  const section=sectionOf(wardrobe[0])
  for(const climate of climates){
    const p=preferences(wardrobe,high,section,"Pack a trip",climate)
    const result=pack(wardrobe,Array(7).fill(all),p,[])
    assert.equal(result.days.length,7)
    assert.equal(result.repeats,0)
    assert.equal(new Set(result.days.map(d=>signature(d.ids))).size,7)
    assert.deepEqual(new Set(result.pieces.map(v=>v.id)),new Set(result.days.flatMap(d=>d.ids)))
    const goals:Focus[]=["Casual","Office","Smart casual"]
    const varied=pack(wardrobe,goals,p,[])
    assert.deepEqual(varied.days.map(l=>l.occasion),goals)
    assert.ok(varied.days.every(l=>l.score>=77))
    const picks=rank(wardrobe,all,[],[],0,preferences(wardrobe,high,section,"Today",climate))
    assert.equal(picks.looks.length,3)
  }
  const pool=wardrobe.map((p,i)=>i? p:{...p,unavailable:true})
  const list=gaps(pool,section,plain)
  assert.ok(list.length>0)
  list.forEach(({item,count,best},i)=>{
    assert.ok(count>0&&(!i||list[i-1].count>=count))
    assert.ok(best.ids.includes(item.id)&&best.pieces.every(p=>!p.unavailable))
    assert.ok(!pool.some(p=>p.color===item.color&&p.kind===item.kind))
    assert.equal(count,rank([...pool,item],all,item.id,[],0,plain).total)
  })
}
assert.equal(pack(look.slice(0,2),[all,all,all],{},[]).repeats,2)
assert.deepEqual(pack([],["Office"],{},[]).missing,["Office"])
const item:Piece={...samples[0],sample:false,brand:"Acme",size:"XL",fitNote:"Just right"}
const history=brandHistory([item,{...item,size:"L",fitNote:"Tight"},{...item,section:"Women"},{...item,kind:"Hoodie"},{...item,sample:true}],{...item,brand:" ACME "})
assert.deepEqual(history,[{size:"XL",good:1,large:0,small:0},{size:"L",good:0,large:0,small:1}])
const normal=dimensions(defaults("Men"),false)
const mod=dimensions({...defaults("Men"),torso:6,arms:3,thighs:5},false,{cuffs:"double",watch:"right",buttons:"two",layerFit:"relaxed"})
assert.ok(mod.chest>normal.chest)
assert.ok(accessoryBox("Watch",normal)[0]>0&&accessoryBox("Watch",mod)[0]<0)
for(const p of look.slice(0,2)){
  const a=clothing(p,normal,look),b=clothing(p,mod,look)
  assert.notDeepEqual(a.panels,b.panels)
  if(b.pants)assert.equal(a.hem-b.hem,30)
  else assert.ok(a.neckline<b.neckline)
}
const jacket=samples.find(p=>p.group==="Layers")!
assert.ok(clothing(jacket,normal,look).pad<clothing(jacket,mod,look).pad)
console.log("Stylist checks passed for swipes, ratings, recency, sizes, avatars, gaps and trips in both wardrobes.")
