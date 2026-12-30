"use client"
import {useEffect,useState,type FormEvent} from "react"
import {Eye,EyeOff,LoaderCircle,LockKeyhole} from "lucide-react"
import type {Registration} from "../lib/server"
import {Brand} from "./brand"
import {Showcase} from "./showcase"

const labels={login:"Sign in",signup:"Create account",verify:"Verify email",forgot:"Send recovery code",reset:"Set new password"}
type Mode=keyof typeof labels
export function Login({policy,signup}:{policy:Registration;signup:boolean}){
  const [mode,choose]=useState<Mode>(signup?"signup":"login")
  const [email,address]=useState("")
  const [password,secret]=useState("")
  const [token,code]=useState("")
  const [notice,setNotice]=useState("")
  const [problem,failed]=useState("")
  const [waiting,busy]=useState(false)
  const [remaining,count]=useState(0)
  useEffect(()=>{
    if(!remaining)return
    const timer=window.setTimeout(()=>count(n=>Math.max(0,n-1)),1000)
    return ()=>window.clearTimeout(timer)
  },[remaining])
  const [visible,show]=useState(false)
  const join=policy==="open"||policy==="review"
  const unavailable=policy==="setup"||policy==="offline"
  const blocked=unavailable||(mode==="signup"&&!join)
  const titles={login:"Welcome back",signup:policy==="review"?"Join the beta":"Create your account",verify:"Check your inbox",forgot:"Forgot your password?",reset:"Choose a password"}
  const copy={login:"Sign in to open your personal wardrobe.",signup:policy==="review"?"The Drape owner will review your request. If we ask for a code, check your email.":"Create your account to start building your wardrobe.",verify:"If you received a code, enter it here. Check "+email+". If you already have an account, sign in.",forgot:"Enter your email to request a recovery code.",reset:"If this email has an account, check your inbox for a recovery code."}
  function change(next:Mode,message=""){
    choose(next);secret("");code("");failed("");show(false);setNotice(message)
  }
  async function submit(e?:FormEvent,resend=false){
    e?.preventDefault()
    if(waiting||(remaining>0&&(resend||mode==="forgot"||mode==="signup")))return
    busy(true);failed("");setNotice("")
    try{
      const res=await fetch("/api/auth",{method:"POST",headers:{"Content-Type":"application/json","X-Drape":"auth"},
        body:JSON.stringify({mode:resend?"resend":mode,email:email.trim(),password,token})})
      const result=await res.json()
      if(!res.ok){if(res.status===429)count(60);failed(result.message||"Please try again.");return}
      if(mode==="forgot"||result.checkEmail)count(60)
      if(mode==="forgot"){change("reset");return}
      if(result.checkEmail){change("verify",resend?"Check your inbox for a new code.":"");return}
      window.location.replace("/wardrobe")
    }catch{failed("Can’t reach Drape. Please try again.")}
    finally{busy(false)}
  }
  return <div className="front entry front-width">
    <div className="front-bar"><a href="/" aria-label="Drape home"><Brand/></a><a href="/privacy">Privacy and support</a></div>
    <main>
      <section className="account-entry">
        <h1>{blocked?(unavailable?"Sign-in unavailable":"Registration paused"):titles[mode]}</h1>
        {blocked?<><p>{unavailable?"The account service isn’t connected. Please try again later.":"The owner has closed new requests. Existing members can still sign in."}</p>
          <a className="btn primary" href={unavailable?"/":"/login"}>{unavailable?"Back home":"Sign in"}</a></>:<>
        <p>{copy[mode]}</p>
        <form onSubmit={submit} className="auth-form">
          <label>Email<input autoComplete="username" name="email" type="email" placeholder="you@example.com" required maxLength={254} value={email} onChange={e=>address(e.target.value)} disabled={waiting} readOnly={mode==="verify"||mode==="reset"}/></label>
          {(mode==="reset"||mode==="verify")&&<label>{mode==="reset"?"Recovery code":"Confirmation code"}<input name="code" required autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6,10}" maxLength={10} placeholder="Enter the code" value={token} onChange={e=>code(e.target.value.trim())}/></label>}
          {mode!=="forgot"&&mode!=="verify"&&<label>{mode==="reset"?"New password":"Password"}<span>
            <input name="password" type={visible?"text":"password"} required minLength={mode==="login"?1:10} maxLength={mode==="login"?256:128} autoComplete={mode==="login"?"current-password":"new-password"} placeholder={mode==="login"?"Your password":"At least 10 characters"} value={password} onChange={e=>secret(e.target.value)} disabled={waiting}/>
            <button type="button" aria-label={visible?"Hide password":"Show password"} onClick={()=>show(!visible)}>{visible?<EyeOff size={19}/>:<Eye size={19}/>}</button>
          </span></label>}
          {mode==="signup"&&<p className="terms">Read how Drape handles email and photos in <a href="/privacy" target="_blank" rel="noopener">Privacy and support</a>.</p>}
          {notice&&<p role="status">{notice}</p>}{problem&&<p role="alert">{problem}</p>}
          <button className="btn primary" type="submit" disabled={waiting||(remaining>0&&(mode==="forgot"||mode==="signup"))}>{waiting&&<LoaderCircle className="spin" size={18}/>}{labels[mode]}{remaining>0&&(mode==="forgot"||mode==="signup")?" ("+remaining+"s)":""}</button>
          <div>
            {mode==="login"&&<button type="button" className="text" disabled={waiting} onClick={()=>change("forgot")}>Forgot password?</button>}
            {mode==="login"&&join&&<a className="text" href="/register">Create account</a>}
            {mode==="verify"&&join&&<button type="button" className="text" disabled={waiting||remaining>0} onClick={()=>submit(undefined,true)}>Resend code{remaining?" ("+remaining+"s)":""}</button>}
            {mode==="verify"&&join&&<button type="button" className="text" disabled={waiting} onClick={()=>{count(0);change("signup")}}>Change email</button>}
            {mode==="reset"&&<button type="button" className="text" disabled={waiting} onClick={()=>change("forgot")}>Request another code</button>}
            {mode!=="login"&&<a className="text" href="/login">{mode==="signup"?"Already registered? Sign in":"Back to sign in"}</a>}
          </div>
          {mode==="login"&&join&&<button type="button" className="text" disabled={waiting} onClick={()=>{if(email.includes("@"))change("verify");else failed("Enter your email above first.")}}>I have a confirmation code</button>}
        </form></>}
        {mode==="signup"&&<a className="text" href="/">Back to Drape home</a>}
        <small><LockKeyhole size={16}/>Your wardrobe is private to your account.</small>
      </section>
      <Showcase start={signup?1:0}/>
    </main>
  </div>
}
