import assert from "node:assert/strict"
import {sampleSet} from "../app/catalog"
import {resolve,validSelection} from "../app/closet"
import {looks} from "../app/sample-looks"
import {applyDemo,demoStart,samples} from "../app/demo/session"
import {slot,startTrip,snapshot} from "../app/travel"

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
