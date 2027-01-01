import assert from "node:assert/strict"
import {topics,sections,helpSearch,menuHelp} from "../app/help/topics"
import {answers} from "../app/help/answers"

const ids=new Set(topics.map(t=>t.slug))
assert.equal(ids.size,topics.length)
assert.equal(Object.keys(answers).length,ids.size)
for(const topic of topics){
  assert(/^[a-z0-9-]+$/.test(topic.slug))
  assert(answers[topic.slug].length>45)
  assert.equal(helpSearch(topic.title,undefined,answers)[0]?.slug,topic.slug)
}
for(const group of sections){
  const hits=helpSearch("",group,answers)
  assert(hits.length&&hits.every(t=>t.group===group))
}
const cases={
  "ganti sepatu":"swap","swap one piece":"swap","tempel ukuran":"paste","LD PB":"paste",
  "foto duplikat":"duplicate","redo cutout":"redo","cost per wear":"insights","most versatile":"insights",
  "perangkat":"sync","newer edit":"sync",
  "sarung tangan":"accessory-layers","kaos kaki":"accessory-layers",
  "check my examples":"outline-check","cek contoh":"outline-check","baju favorit":"reference","just right":"reference","lebar dada":"flat","pit to pit":"flat","flat size chart":"flat","how to remove a person":"cutout","worn photo":"cutout","hapus latar belakang":"cutout",
  "recover missing fabric":"cutout","my shoes":"shoes","ukuran sepatu":"shoes",
  "jenis pakaian":"types","ganti profil":"settings","ukuran baju":"sizes","mata":"face",
  "kacamata":"accessories","why is the avatar small":"mobile","hp sempit":"mobile",
  "walking":"walk","train":"teach","hapus semua":"remove","restore deleted":"restore",
  "undo calendar":"calendar","kembalikan":"restore","pack trip":"trip","riwayat perjalanan":"trip",
  "background":"cutout","install":"settings","graphics quality":"quality","cuci":"laundry",
  "collar":"cutout","size XXL":"sizes","ctrl k":"tools","how to reset password":"access"
} as const
for(const [term,slug] of Object.entries(cases)){
  const result=helpSearch(term,undefined,answers)
  assert.equal(result[0]?.slug,slug,term+" returned "+result.map(t=>t.slug).join(", "))
}
assert.equal(helpSearch("remove person","Account",answers).length,0)
assert.equal(helpSearch("not-found-9999",undefined,answers).length,0)
assert.deepEqual(menuHelp(""),[])
assert.deepEqual(menuHelp("  ?  "),[])
assert.deepEqual(menuHelp("how do i remove a person").map(t=>t.slug),["cutout"])
assert(menuHelp("avatar").length<=2)
for(const query of ["replay tutorial","turn off tutorials","walkthrough","ulangi panduan","matikan tutorial"]){
  assert.equal(menuHelp(query)[0]?.slug,"tools",query)
  assert.equal(helpSearch(query,undefined,answers)[0]?.slug,"tools",query)
}
assert(answers.types.includes("sample dressing room")&&answers.feedback.startsWith("Prepare feedback"))
console.log(ids.size,"answers in",sections.length,"topics and",Object.keys(cases).length,"English and Indonesian searches passed.")
