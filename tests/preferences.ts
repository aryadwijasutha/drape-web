import assert from "node:assert/strict"
import {baseSettings,withLaundry,nameFor,initialsOf,initialSource,applyFit,fitOf} from "../app/preferences"
import {samples,women,availableForMatching,all,type Piece} from "../app/catalog"
import {defaults,wear,fresh} from "../app/closet"
import {rank} from "../app/style"
import {preferences,type ClosetData} from "../app/advisor"
import {inventory} from "../app/inventory"
import {suggest} from "../app/complete"
import {dayKey} from "../app/personal"
import {validLook,snapshot} from "../app/travel"

const owned:Piece[]=[...samples.slice(0,6),women[0]].map(p=>({...p,sample:false,photo:undefined}))
const [tee,pants,shoe]=owned
const settings={...baseSettings,laundry:true}
const queue={settings,laundryIds:[tee.id]}
assert.equal(baseSettings.laundry,false)
assert.equal(initialSource("Last used",null,[]),"Sample wardrobe")
assert.equal(initialSource("Last used",null,owned),"My wardrobe")
assert.equal(initialSource("Mine + samples","My wardrobe",owned),"Mine + samples")
assert.equal(initialsOf(nameFor({name:"A Test",email:"test@example.invalid"},"  My Profile  ")),"MP")
assert.equal(initialsOf(nameFor({name:null,email:"test@example.invalid"})),"T")
assert.equal(withLaundry(owned,{...queue,settings:baseSettings}),owned)
assert.ok(!withLaundry([samples[0]],queue)[0].inLaundry)
const during=withLaundry(owned,queue)
assert.ok(during[0].inLaundry&&!owned[0].inLaundry)
assert.ok(!availableForMatching(during[0]))
assert.ok(availableForMatching(during[1]))
assert.equal(inventory(during,"Both").ready,owned.length-1)
assert.equal(inventory(during,"Both").paused,0)
assert.ok(!validLook(snapshot({...fresh([tee,pants,shoe])}),during,"Men"))
assert.ok(validLook(snapshot({...fresh([tee,pants,shoe])}),owned,"Women"))
assert.ok(wear([pants],during[0]).some(p=>p.id===tee.id))
const ranked=rank(during,all,[],[],0,{collect:true})
assert.ok(ranked.looks.length)
assert.ok(ranked.options!.every(look=>!look.ids.includes(tee.id)))
const log:ClosetData={tastes:{},calendar:[{...fresh([tee]),id:"wear",section:"Men",day:dayKey(),worn:true,title:"Morning"}],votes:[],favorites:[],wishes:[]}
for(const mode of ["Today","Top picks"] as const){
  assert.ok(preferences(owned,log,"Men",mode).bias!(tee)<0)
  assert.equal(preferences(owned,{...log,settings:{favorFresh:false}},"Men",mode).bias!(tee),0)
}
assert.match(suggest({section:"Men",pool:during,chosen:[during[0]],pins:[tee.id],goal:all,saved:[],data:log,shuffle:false,retry:false}).reason,/laundry/)
const profile={...defaults("Women"),style:8,waist:6,arms:3}
assert.equal(applyFit(profile,"Women",{usualTop:"M"}).waist,6)
const measured=applyFit(profile,"Women",{usualBottom:"XL",measurements:{heightCm:170,weightKg:90}})
assert.equal(measured.style,8)
assert.equal(measured.arms,3)
assert.equal(measured.usualBottom,"XL")
assert.notEqual(measured.height,0)
assert.ok(!("style" in fitOf(measured)))
console.log("Settings, repeated wears, laundry, ranking, packing and manual wear passed.")
