import assert from "node:assert/strict"
import React from "react"
import {renderToStaticMarkup} from "react-dom/server"
import {entries} from "../app/api/admin/changelog/entries.ts"
import {ReleaseList} from "../app/admin/changelog/changelog.tsx"

// The TSX harness also supports the classic JSX transform.
globalThis.React=React
const releases=entries.filter(e=>e.id==="84")
const render=progress=>renderToStaticMarkup(React.createElement(ReleaseList,{entries:releases,progress}))
const initial=render({through:"",account:"account-secret",beta:{}})
assert.match(initial,/Beta checks · 11 open/)
assert.equal((initial.match(/Your result for /g)??[]).length,11)
assert.match(initial,/href="#cp-84"/)
const reviewed=render({through:"84",account:"account-secret",beta:{
  "84/iphone":{state:"Verified",revision:"private-revision"},
  "84/android":{state:"Retest",revision:"private-revision"}
}})
assert.match(reviewed,/Beta checks · 10 open/)
assert.match(reviewed,/data-level="Verified"/)
assert.match(reviewed,/data-level="Retest"/)
assert.match(reviewed,/Up to date/)
assert.doesNotMatch(reviewed,/private-revision|account-secret/)
const outage=render(null)
assert.match(outage,/Results are read-only/)
assert.doesNotMatch(outage,/Your result for /)
console.log("Owner beta checklist, saved results, account privacy, bookmark independence and read-only view passed.")
