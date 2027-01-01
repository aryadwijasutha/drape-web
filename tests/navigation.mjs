import assert from "node:assert/strict"
import React from "react"
import {renderToStaticMarkup} from "react-dom/server"
import {build} from "esbuild"
import {readFileSync} from "node:fs"
import {createRequire} from "node:module"
import {samples,women} from "../app/catalog.ts"
import {baseSettings} from "../app/preferences.ts"

// Compile a test-only entry to exercise each initial page without a real account.
const source=readFileSync("app/drape.tsx","utf8")
assert.ok(source.includes('useState<Page>("Overview")'))
const {outputFiles}=await build({stdin:{contents:source.replace('useState<Page>("Overview")','useState<Page>(globalThis.navPage)')+"\nexport {Wardrobe}",
  resolveDir:process.cwd()+"/app",loader:"tsx"},bundle:true,write:false,platform:"node",define:{"import.meta.url":JSON.stringify(import.meta.url)},format:"cjs",packages:"external",jsx:"automatic",loader:{".css":"empty"}})
const mod={exports:{}}
new Function("module","require",outputFiles[0].text)(mod,createRequire(import.meta.url))
const account={name:"Sample",tag:"fixture",email:"test@example.org",signOut:"/out"}
for(const stock of [[],[samples[0]],[women[0],women[1],women[2]]]){
  const pieces=stock.map((piece,i)=>({...piece,id:"owned"+i,sample:false}))
  const wardrobe={guided:true,pieces,settings:{...baseSettings,samplesHidden:true},calendar:[],saved:[],designs:[],favorites:[],wishes:[],votes:[],tastes:{},profiles:{},trips:[]}
  for(const page of ["Overview","Wardrobe","Mix & Match","Dressing Room","Shopping","Saved","Calendar"]){
    globalThis.navPage=page
    const html=renderToStaticMarkup(React.createElement(mod.exports.Wardrobe,{current:{wardrobe,account,checked:0},cloud:{},install:{}}))
    const buttons=html.match(/<button\b[^>]*>.*?<\/button>/gs)??[]
    const adds=buttons.filter(tag=>/aria-label="Add item"|>Add (?:an )?item</i.test(tag))
    const help=buttons.filter(tag=>/aria-label="Replay [^"]+ tutorial"/.test(tag))
    assert.equal(help.length,1,page)
    const name=({"Dressing Room":"Dressing room",Calendar:"Outfit calendar","Mix & Match":"Mix &amp; Match"})[page]??page
    assert(help[0].includes('aria-label="Replay '+name+' tutorial"'),page)
    assert(html.slice(0,html.indexOf("</header>")).includes(help[0]))
    assert.match(help[0],/type="button"/)
    assert.equal(adds.length,1,page+" / "+pieces.length)
    assert.ok(html.slice(0,html.indexOf("</header>")).includes(adds[0]))
    assert.ok(html.includes('aria-current="page"'),page)
    assert.doesNotMatch(html,/filter-trigger|collection-picker|rack-add|hair-shortcut|new-tile|aria-label="Clothes to show"/)
    assert.match(html,/aria-label="Settings and account"/)
    if(page==="Dressing Room")assert.match(html,/aria-label="Clothes"/)
  }
}
globalThis.navPage="Overview"
const newMember={guided:false,pieces:[],settings:baseSettings,calendar:[],saved:[],designs:[],favorites:[],wishes:[],votes:[],tastes:{},profiles:{},trips:[]}
const welcome=renderToStaticMarkup(React.createElement(mod.exports.Wardrobe,{current:{wardrobe:newMember,account,checked:0},cloud:{},install:{}}))
assert.match(welcome,/Getting started with Drape/)
assert.doesNotMatch(welcome,/Replay Overview tutorial/)
delete globalThis.navPage
console.log("Add item and tutorial buttons across seven destinations, three wardrobe states and the welcome screen passed.")

// Landing links follow both registration and sample visibility, including a
// returning member who deliberately reopens the start page.
const page=await build({entryPoints:["app/landing.tsx"],platform:"node",format:"cjs",packages:"external",bundle:true,write:false,jsx:"automatic",define:{"import.meta.url":JSON.stringify(import.meta.url)}})
const publicModule={exports:{}}
new Function("module","require",page.outputFiles[0].text)(publicModule,createRequire(import.meta.url))
for(const demo of [true,false])for(const returning of [true,false])for(const mode of ["review","open","closed","offline","setup"]){
  const html=renderToStaticMarkup(React.createElement(publicModule.exports.Landing,{returning,demo,mode}))
  assert.equal(html.includes('href="/demo"'),demo)
  assert.equal(html.includes('href="/demo?view=planner"'),demo)
  assert.equal(html.includes('href="/register"'),!returning&&["review","open"].includes(mode))
  assert.equal(html.includes('href="/wardrobe"'),returning)
  if(!returning&&mode==="review")assert.match(html,/Try beta/)
}
console.log("Landing page passed all 20 combinations of sample access, membership and registration.")
