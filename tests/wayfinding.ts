import assert from "node:assert/strict"
import {findTools,shortcuts,type Shortcut} from "../app/tool-search"
assert.equal(new Set(shortcuts.map(t=>t[0])).size,shortcuts.length)
for(const [label] of shortcuts)assert.equal(findTools(label,true)[0]?.[0],label)
const routes:[string,Shortcut][]=[
 ["switch avatar","Settings"],["clothes to show","Settings"],["women","Settings"],["ganti pria","Settings"],["  BEARD  ","Hair and facial hair"],["kumis","Hair and facial hair"],["height cm","Measurements"],["ukuran kaki","Measurements"],
 ["closet","Wardrobe"],["lemari","Wardrobe"],["hide samples","Manage wardrobe"],["delete all","Manage wardrobe"],["bulk delete","Manage wardrobe"],
 ["hapus semua","Manage wardrobe"],["start page","Drape home"],["test photos","Test photos"],["train","Type examples"],["type example","Type examples"],
 ["recognition","Type examples"],["jenis pakaian","Type examples"],["pulihkan","Trash"],["restore","Trash"],["recycle bin","Trash"],
 ["bulk upload","Bulk add photos"],["banyak foto","Bulk add photos"],["paste photo","Paste image link"],["photo url","Paste image link"],
 ["worn photo","Worn photo"],["on person","Worn photo"],["foto orang","Worn photo"],["tambah baju","Add item"],
 ["favorites","Favorite clothes"],["favorit","Favorite clothes"],["hari ini","Today"],["jarang dipakai","Rediscover"],["cuaca","Today"],
 ["mix-and-match","Mix & Match"],["try on","Dressing Room"],["style profile","Style profile"],["calendar","Calendar"],["perjalanan","Pack a trip"]
]
for(const [q,dest] of routes)assert.equal(findTools(q,false)[0]?.[0],dest,q)
assert.equal(findTools("laundry",false)[0][0],"Settings")
assert.equal(findTools("laundry",true)[0][0],"Laundry")
assert.equal(findTools("cuci",false)[0][0],"Settings")
assert.equal(findTools("cuci",true)[0][0],"Laundry")
assert.equal(findTools("unknown item xyz",true).length,0)
assert.ok(!findTools(" ",true).find(t=>t[1]==="Go to"||t[1]==="Quick actions"))
assert.deepEqual([...new Set(findTools("",false).map(t=>t[1]))],["Plan","My clothes","Account"])
assert.equal(findTools("",false).some(t=>t[0]==="Laundry"),false)
assert.equal(findTools("shopping",false)[0][1],"My clothes")
console.log(shortcuts.length,"direct tools and",routes.length,"aliases passed, with opt-in laundry.")
