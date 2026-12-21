import assert from "node:assert/strict"
import {samples,women,sectionOf,all,occasions,type Piece} from "../app/catalog"
import {finishLook} from "../app/finish"
import {asLayer,cleanStyle,defaults,dimensions,fresh,resolve,validSelection,wear} from "../app/closet"
import {clothing} from "../app/fit"
import {suggest} from "../app/complete"
import {arrange,buildOptions,copyTrip,events,fromCalendar,luggage,slot,startTrip,validLook,type HistoryTrip} from "../app/travel"
const at=(id:string)=>samples.find(p=>p.id===id)!
const tee=at("plain"),shirt=at("olive"),jeans=at("denim"),shoes=at("white")
const layer=asLayer(shirt)
const styled=wear([tee,jeans,shoes],layer)
const style=cleanStyle(undefined,styled)
assert.equal(style?.outerShirt,shirt.id)
assert.equal(shirt.group,"Tops")
assert.equal(layer.group,"Layers")
assert(validSelection(styled,"Men"))
assert(!validSelection([tee,shirt,jeans],"Men"))
assert(!validSelection([layer,shirt],"Men"))
assert.deepEqual(resolve(styled.map(p=>p.id),samples,style),styled)
assert(!cleanStyle(style,wear(styled,layer))?.outerShirt)
const cut=clothing(layer,dimensions(defaults("Men"),false,style),styled)
assert(cut.layer&&cut.closure==="open"&&cut.cuff<250&&cut.panels.some(p=>p.region==="jacket"))
const casual=finishLook(styled,"Casual")
assert.equal(casual.values.tuck,"out")
assert.equal(casual.values.cuffs,"single")
assert.equal(casual.values.closure,"open")
const work=finishLook([at("oxford"),at("navy"),at("loafer")],"Office")
assert.equal(work.values.tuck,"in")
assert.equal(work.values.sleeves,"down")
assert.equal(work.values.cuffs,"normal")
assert.equal(finishLook([tee,at("shorts")],"Vacation").values.cuffs,undefined)
for(const shirt of [at("olive"),at("oxford")]){
 const chosen=[asLayer(shirt)]
 const {pieces}=suggest({section:"Men",pool:samples,chosen,goal:all,pins:[shirt.id],saved:[],data:{calendar:[],wishes:[],votes:[],favorites:[],tastes:{}},retry:false,shuffle:false})
 assert(pieces.some(p=>p.kind==="T-shirt"))
 assert(pieces.some(p=>p.id===shirt.id&&p.group==="Layers"))
 assert(!pieces.some(p=>p.id===shirt.id&&p.group==="Tops"))
}
for(const stock of [samples,women]){
 const section=sectionOf(stock[0])
 const choices=buildOptions(stock,{},[])
 const days=Array.from({length:14},(_,i)=>Array.from({length:4},(_,j)=>slot(j,occasions[(i+j)%8])))
 const result=arrange(days,choices,false)
 assert.equal(result.flat().length,56)
 for(const cell of result.flat())assert(validLook(cell.look,stock,section))
 const plan={...startTrip(section,"Mild"),day:"2028-02-28",days:result,name:"Holiday",id:crypto.randomUUID(),packed:[stock[0].id]} as HistoryTrip
 const dated=events(plan)
 assert.equal(dated.filter(e=>e.day==="2028-02-29").length,4)
 assert.equal(dated.at(-1)?.day,"2028-03-12")
 assert.equal(new Set(dated.map(e=>e.id)).size,56)
 const copy=copyTrip(plan)
 assert.deepEqual(copy.days,plan.days)
 assert(!copy.packed.length&&!copy.id)
 const base=arrange(startTrip(section,"Hot").days,choices,false)
 const light=luggage(base,[],stock,section)
 const freshTops=luggage(arrange(startTrip(section,"Hot").days,choices,true),[],stock,section)
 assert(light.pieces.length<=freshTops.pieces.length)
 const first=base[0][0].look!
 const trial=arrange([[slot()],...base.slice(1)],choices,false,{day:0,pos:0,ids:first.ids})
 assert.deepEqual(trial.slice(1),base.slice(1))
 assert.notDeepEqual(trial[0][0].look!.ids,first.ids)
 const empty=arrange([[slot()]],buildOptions([],{},[]),false)
 assert.equal(empty[0][0].look,undefined)
}
const look={...fresh(styled),styling:style,title:"Linen over tee"}
const day={when:"Morning",goal:all,look} as const
const bag=luggage([[day,day]],[at("watch").id,jeans.id],samples,"Men")
assert.equal(bag.pieces.length,styled.length+1)
assert.equal(bag.counts.get(jeans.id),2)
assert(!validLook(look,samples.filter(p=>p.id!==shirt.id),"Men"))
assert(!validLook(look,samples.map(p=>p.id===shirt.id?{...p,unavailable:true}:p),"Men"))
const legacy=fromCalendar([1,2].map(i=>({...look,id:String(i),section:"Men" as const,day:"2027-04-0"+i,title:"Semarang · Day "+i+" · Weekend",worn:false})),"Men")
assert.equal(legacy.length,1)
assert.equal(legacy[0].days.length,2)
console.log("Shirt layering, styling, two wardrobes, legacy trip recovery, swaps, unique packing and 56-slot calendars passed.")
