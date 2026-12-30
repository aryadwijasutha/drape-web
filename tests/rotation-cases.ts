import assert from "node:assert/strict"
import {caseNames,outfits,builds} from "../app/rotation-cases"
import {demoStart,initialDemo} from "../app/demo/session"
import {resolve} from "../app/closet"
import {catalogSamples} from "../app/catalog"

assert.equal(caseNames.length,outfits.length)
for(const [i,[section,list,,styling]] of outfits.entries())for(const build of builds){
 const open=()=>initialDemo(demoStart("?view=outfit&case="+(i+1)+"&build="+build+"&chestCm=190&ids=private"))
 const trial=open()
 assert.equal(trial.section,section)
 assert.deepEqual(trial.draft.ids,list.split(" "))
 assert.deepEqual(trial.draft.styling,styling)
 assert.equal(trial.profile.measurements,undefined)
 assert.equal(trial.profile.waist,build==="Regular"?0:build==="Full"?18:-7)
 const set=resolve(trial.draft.ids,catalogSamples,trial.draft.styling)
 assert.equal(set.length,trial.draft.ids.length)
 assert(set.every(p=>p.sample))
 trial.draft.ids=[]
 assert.deepEqual(open().draft.ids,list.split(" "))
}
for(const extra of ["&case=-1","&case=01","&case=18","&case=__proto__","&case=1&build=Tall","&case=500","&case=1.5"])assert.equal(demoStart("?view=outfit"+extra).check,undefined)
console.log("48 isolated wardrobe and build combinations, resets and invalid URL fallbacks passed.")
