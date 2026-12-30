import assert from "node:assert/strict"
import React from "react"
import {renderToStaticMarkup} from "react-dom/server"
import {Login} from "../app/login.tsx"
import {loginOptions,entrySettings} from "../lib/account-entry.ts"

globalThis.React=React
const render=(extra={})=>renderToStaticMarkup(React.createElement(Login,{policy:"review",confirmation:"direct",signup:false,...extra}))
const member=render()
assert.match(member,/method="post"/i)
assert.match(member,/autoComplete="current-password"/i)
assert.match(member,/href="\/register">Join the beta/)
assert.match(member,/href="\/login\?next=admin"/)
assert.doesNotMatch(member,/confirmation code/i)
assert.match(render({confirmation:"code"}),/I have a confirmation code/)
const admin=render(loginOptions({next:"admin"}))
assert.match(admin,/Admin sign in/)
assert.match(admin,/authenticator app/)
assert.doesNotMatch(admin,/href="\/register"/)
assert.match(render(loginOptions({next:"admin",mode:"forgot"})),/href="\/login\?next=admin">Back to sign in/)
assert.doesNotMatch(render(loginOptions({mode:"forgot"})),/name="password"/)
for(const next of ["/admin","https://outside.example","//outside.example",["admin","admin"],"constructor"]){
  assert.deepEqual(loginOptions({next}),{admin:false,recover:false})
}
const signup=render({signup:true})
assert.match(signup,/Join the beta/)
assert.match(signup,/10 characters/)
assert.match(signup,/owner will review/)
assert.doesNotMatch(signup,/code from|check your email/i)
assert.match(render({signup:true,confirmation:"code"}),/Confirm your email with a code/)
assert.match(render({signup:true,policy:"open"}),/Create your account/)
assert.match(render({signup:true,policy:"closed"}),/Registration paused/)
assert.doesNotMatch(render({policy:"closed"}),/href="\/register"/)
assert.doesNotMatch(render({policy:"offline"}),/<form/)
assert.doesNotMatch(render({policy:"setup"}),/<form/)

// Match the public mail setting without sending an email or using a live account.
Object.assign(process.env,{SUPABASE_URL:"https://mock-project.supabase.co",SUPABASE_PUBLISHABLE_KEY:"sb_publishable_fixture"})
const original=globalThis.fetch
let settings={},policy="review"
globalThis.fetch=async(url,options)=>{
  const req=new Request(url,options)
  assert.equal(new URL(req.url).origin,process.env.SUPABASE_URL)
  const path=new URL(req.url).pathname
  if(path==="/rest/v1/rpc/drape_registration")return Response.json(policy)
  assert.equal(path,"/auth/v1/settings")
  assert.equal(req.headers.get("apikey"),process.env.SUPABASE_PUBLISHABLE_KEY)
  if(!settings)throw Error("timeout")
  return Response.json(settings)
}
try{
  settings={mailer_autoconfirm:true}
  assert.deepEqual(await entrySettings(),{policy:"review",confirmation:"direct"})
  settings={mailer_autoconfirm:false}
  assert.deepEqual(await entrySettings(),{policy:"review",confirmation:"code"})
  settings={disable_signup:true}
  assert.equal((await entrySettings()).policy,"closed")
  settings={external:{email:false}}
  assert.equal((await entrySettings()).policy,"offline")
  settings=null
  assert.deepEqual(await entrySettings(),{policy:"review",confirmation:"unknown"})
  settings={mailer_autoconfirm:true}
  policy="closed"
  assert.equal((await entrySettings()).policy,"closed")
}finally{globalThis.fetch=original}
console.log("Member, owner, reset, beta, email modes and restricted destinations passed.")
