import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
const modal=readFileSync("app/ui.tsx","utf8")
const css=readFileSync("app/globals.css","utf8")
assert(!/document\.(body|documentElement)\.style\.overflow/.test(modal))
assert.match(css,/html:has\(dialog\[open\]\)\s*\{overflow:hidden\}/)
assert.match(modal,/el\.showModal\(\)/)
assert.match(modal,/return \(\)=>el\.close\(\)/)
console.log("Scroll lock tied to open native dialogs. No stale saved body overflow.")
