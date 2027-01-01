import assert from "node:assert/strict"
import {sampleSet} from "../app/catalog"
import {resolve,validSelection} from "../app/closet"
import {looks} from "../app/sample-looks"
import {applyDemo,demoStart,samples,initialDemo} from "../app/demo/session"
import {slot,startTrip,snapshot} from "../app/travel"

for(const [view,mode] of [["sizes","Side"],["auto","Auto"],["fabric","Fabric"],["cm","Cm"]] as const){
  const entry=demoStart("?look=1&view="+view+"&section=Men&garmentId=mine&chestCm=999&size=XS")
  assert.equal(entry.look,looks[1])
  assert.equal(entry.sizes,mode)
  assert.equal(entry.editor,undefined)
  assert.equal(entry.planner,false)
  assert.deepEqual(Object.keys(entry).sort(),["editor","look","planner","rotation","sizes"])
}
for(const view of ["body","hair","settings","admin","planner","measurement","auto/sizes","sizes%3F",""])assert.equal(demoStart("?view="+view).sizes,undefined)
const swapStart=demoStart("?view=swap&look=1&item=private&apply=true")
assert.deepEqual(swapStart,{look:looks[1],planner:false,editor:undefined,sizes:undefined,rotation:false,swap:true})
assert.equal(demoStart("?view=swap-all").swap,undefined)
const phoneTest=demoStart("?look=1&view=rotation&test=start")
assert.deepEqual(phoneTest,{look:looks[0],planner:false,editor:undefined,sizes:undefined,rotation:true})
assert.equal(demoStart("?view=body").rotation,false)
assert.equal(demoStart("?look=1&view=rotate").rotation,false)
const tryBody=demoStart("?look=1&view=body")
assert.equal(tryBody.look.section,"Women")
assert.equal(tryBody.editor,"Body")
assert.equal(tryBody.planner,false)
assert.equal(demoStart("?look=0&view=hair").editor,"Hair")
for(const view of ["Measurements","From photo","admin","settings","photo","planner",""])assert.equal(demoStart("?view="+view).editor,undefined)
assert.equal(demoStart("?look=some-id").look,looks[0])
assert.equal(demoStart("?look=-1&view=admin").planner,false)
assert.equal(demoStart("?look=999&view=planner").planner,true)
for(const [i,l] of looks.entries()){
  const start=demoStart("?look="+i+"&view=planner")
  assert.equal(start.look,l)
  const section=l.section,items=sampleSet(section)
  const s=samples(section,l,"2026-12-31")
  assert.deepEqual(s.draft.ids,l.pieces)
  assert.deepEqual(s.data.calendar[0].ids,l.pieces)
  assert.deepEqual(s.data.calendar.map(e=>e.day),["2026-12-31","2027-01-01","2027-01-03"])
  for(const e of s.data.calendar){
    const pieces=resolve(e.ids,items)
    assert.equal(pieces.length,e.ids.length)
    assert(pieces.every(p=>p.sample))
    assert(validSelection(pieces,section))
  }
  const [first,second]=s.data.calendar
  const changes=[{entry:first,remove:first.ids.slice(0,1)},{entry:second,remove:second.ids}]
  const edited=applyDemo(s,{op:"calendarRemove",changes,undo:false})!
  assert.equal(edited.data.calendar.length,2)
  assert.equal(edited.data.calendar.find(e=>e.id===first.id)?.ids.length,first.ids.length-1)
  const restored=applyDemo(edited,{op:"calendarRemove",changes,undo:true})!
  for(const e of s.data.calendar)assert.deepEqual(restored.data.calendar.find(r=>r.id===e.id),e)
  assert.equal(applyDemo(s,{op:"schedule",entry:{...first,ids:["private-upload"]}}),undefined)
  assert.equal(applyDemo(s,{op:"design",look:{...first,section:section==="Men"?"Women":"Men"}}),undefined)
  assert.equal(applyDemo(s,{op:"add"}),undefined)
  const saved=applyDemo(s,{op:"design",look:first})!
  assert.equal(saved.saved.length,1)
  const updated=applyDemo(saved,{op:"design",look:{...first,title:"Renamed"}})!
  assert.equal(updated.saved.length,1)
  assert.equal(updated.saved[0].title,"Renamed")
  const worn=applyDemo(updated,{op:"schedule",entry:{...first,worn:true}})!
  assert.equal(worn.data.calendar.filter(e=>e.worn).length,1)
  const plan={...startTrip(section,"Mild"),id:"test-trip",days:[[{...slot(0),look:snapshot(first)},{...slot(1),look:snapshot(second)}]]}
  const trip=applyDemo(worn,{op:"saveTrip",plan,schedule:true})!
  assert.equal(trip.trips.length,1)
  assert.equal(trip.data.calendar.filter(e=>e.tripId===plan.id).length,2)
  assert.equal(applyDemo(trip,{op:"saveTrip",plan,schedule:true}),undefined)
  assert.deepEqual(s,samples(section,l,"2026-12-31"))
}
console.log("Guest demo passed for every showcase, sample calendar, save, removal, undo, reset and multi-outfit trip.")

for(const [i,look] of looks.entries()){
  const state=initialDemo(demoStart("?look="+i+"&view=compare&ids=private&title=ignore&photo=unknown"))
  assert.equal(state.compared.length,3)
  assert.equal(state.compared[0].title,look.name)
  assert.equal(state.saved.length,0)
  assert.equal(new Set(state.compared.map(d=>d.title)).size,3)
  for(const [j,d] of state.compared.entries()){
    assert.notEqual(d.ids,state.data.calendar[j].ids)
    assert.equal(d.id,undefined)
    assert(!d.photo)
    assert(d.ids.every(id=>sampleSet(look.section).some(p=>p.id===id)))
    const worn=resolve(d.ids,sampleSet(look.section),d.styling)
    assert.equal(worn.length,d.ids.length)
    assert(validSelection(worn,look.section))
  }
}
assert.equal(initialDemo(demoStart("?view=compare-all")).compared.length,0)
console.log("Twelve comparison previews across the four starting looks contain only valid sample items.")
