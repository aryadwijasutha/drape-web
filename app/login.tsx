"use client"
import {useEffect,useRef,useState,type FormEvent} from "react"
import {Eye,EyeOff,LoaderCircle,LockKeyhole,ShieldCheck} from "lucide-react"
import type {Registration} from "../lib/server"
import {Brand} from "./brand"
import {Showcase} from "./showcase"

const labels={login:"Sign in",signup:"Create account",verify:"Verify email",forgot:"Send recovery code",reset:"Set new password"}
type Mode=keyof typeof labels
type Props={policy:Registration;signup:boolean;admin?:boolean;recover?:boolean;confirmation?:"code"|"direct"|"unknown"}

export function Login({policy,signup,admin=false,recover=false,confirmation="unknown"}:Props){
  const [mode,choose]=useState<Mode>(signup?"signup":recover?"forgot":"login")
  const [email,address]=useState("")
  const [password,secret]=useState("")
  const [token,code]=useState("")
  const [notice,setNotice]=useState("")
  const [problem,failed]=useState("")
  const [waiting,busy]=useState(false)
  const [remaining,count]=useState(0)
  const [visible,show]=useState(false)
  const title=useRef<HTMLHeadingElement>(null)
  const prior=useRef(mode)
  useEffect(()=>{
    if(prior.current!==mode){prior.current=mode;title.current?.focus()}
  },[mode])
  useEffect(()=>{
    if(!remaining)return
    const timer=window.setTimeout(()=>count(n=>Math.max(0,n-1)),1000)
    return ()=>window.clearTimeout(timer)
  },[remaining])

  const join=policy==="open"||policy==="review"
  const unavailable=policy==="setup"||policy==="offline"
  const blocked=unavailable||(mode==="signup"&&!join)
  const loginPath=admin?"/login?next=admin":"/login"
  const cooling=remaining>0&&(mode==="forgot"||mode==="signup")
  const titles={login:admin?"Admin sign in":"Welcome back",signup:policy==="review"?"Join the beta":"Create your account",verify:"Confirm your email",forgot:"Reset your password",reset:"Choose a new password"}
  const review=confirmation==="direct"?"Create your account to request access. The Drape owner will review your request.":
    confirmation==="code"?"Confirm your email with a code. The Drape owner will then review your request.":
    "The Drape owner will review your request. If we ask for a code, check your email."
  const copy={
    login:admin?"Use the Drape owner account. You’ll need an authenticator app to open the dashboard.":"Sign in to open your personal wardrobe.",
    signup:policy==="review"?review:"Create your account to start building your wardrobe.",
    verify:"Enter the confirmation code from your email. If you already have an account, sign in instead.",
    forgot:"Enter the email you use for Drape to request a recovery code.",
    reset:"If this account exists, check your email for a recovery code. Use the latest code below."
  }
  function change(next:Mode,message=""){
    choose(next);secret("");code("");failed("");show(false);setNotice(message)
  }
  async function submit(e?:FormEvent,resend=false){
    e?.preventDefault()
    if(waiting||blocked||cooling||(resend&&remaining>0))return
    const clean=email.trim()
    if(resend&&!clean){failed("Enter your email to request a code.");return}
    address(clean);busy(true);failed("");setNotice("")
    try{
      const res=await fetch("/api/auth",{method:"POST",headers:{"Content-Type":"application/json","X-Drape":"auth"},
        body:JSON.stringify({mode:resend?"resend":mode,email:clean,...(!resend&&{password,token})})})
      const result=await res.json()
      if(!res.ok){if(res.status===429)count(60);failed(result.message||"Please try again.");return}
      if(mode==="forgot"){count(60);change("reset");return}
      if(result.checkEmail){
        if(mode==="signup"&&confirmation==="direct"){
          change("login","If you’ve registered before, sign in or use Forgot password to recover your account.")
          return
        }
        count(60);change("verify",resend?"Check your inbox for a new code.":"");return
      }
      if(!result.ok){failed("We couldn’t confirm your sign-in. Please try again.");return}
      window.location.replace(admin?"/admin":"/wardrobe")
    }catch{failed("Can’t reach Drape. Please try again.")}
    finally{busy(false)}
  }
  return <div className="front entry front-width">
    <div className="front-bar"><a href="/" aria-label="Drape home"><Brand/></a><a href="/privacy">Privacy and support</a></div>
    <main>
      <section className="account-entry" aria-labelledby="entry-title">
        <h1 id="entry-title" ref={title} tabIndex={-1}>{blocked?(unavailable?"Sign-in unavailable":"Registration paused"):titles[mode]}</h1>
        {blocked?<><p>{unavailable?"The account service is unavailable. Please try again later.":"New requests are closed. Existing members can still sign in."}</p>
          <a className="btn primary" href={unavailable?"/":"/login"}>{unavailable?"Back home":"Sign in"}</a></>:<>
        <p>{copy[mode]}</p>
        <form method="post" onSubmit={submit} className="auth-form" aria-busy={waiting}>
          <label>Email<input autoComplete="username" name="email" type="email" placeholder="you@example.com" required maxLength={254} value={email} onChange={e=>address(e.target.value)} disabled={waiting} readOnly={mode==="reset"}/></label>
          {(mode==="reset"||mode==="verify")&&<label>{mode==="reset"?"Recovery code":"Confirmation code"}<input name="code" required autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6,10}" maxLength={10} placeholder="Enter the code" value={token} disabled={waiting} onChange={e=>code(e.target.value.replace(/\s/g,""))}/></label>}
          {mode!=="forgot"&&mode!=="verify"&&<div className="password-field">
            <label htmlFor="drape-password">{mode==="reset"?"New password":"Password"}</label>
            {mode==="login"&&<button type="button" className="text" disabled={waiting} onClick={()=>change("forgot")}>Forgot password?</button>}
            <span>
              <input id="drape-password" name="password" type={visible?"text":"password"} required minLength={mode==="login"?1:10} maxLength={mode==="login"?256:128} autoComplete={mode==="login"?"current-password":"new-password"} value={password} onChange={e=>secret(e.target.value)} disabled={waiting} aria-describedby={mode==="login"?undefined:"password-hint"}/>
              <button type="button" aria-label={visible?"Hide password":"Show password"} onClick={()=>show(!visible)}>{visible?<EyeOff size={19}/>:<Eye size={19}/>}</button>
            </span>
            {mode!=="login"&&<p id="password-hint">Use at least 10 characters.</p>}
          </div>}
          {mode==="signup"&&<p className="terms">Learn how Drape handles your email and photos in <a href="/privacy" target="_blank" rel="noopener">Privacy and support</a>.</p>}
          {notice&&<p role="status">{notice}</p>}{problem&&<p role="alert">{problem}</p>}
          <button className="btn primary" type="submit" disabled={waiting||cooling}>{waiting&&<LoaderCircle className="spin" size={18}/>}{labels[mode]}{cooling?" ("+remaining+"s)":""}</button>
          {mode==="login"&&join&&!admin&&<p className="entry-switch">New to Drape? <a className="text" href="/register">{policy==="review"?"Join the beta":"Create account"}</a></p>}
          {mode==="signup"&&<p className="entry-switch">Already registered? <a className="text" href="/login">Sign in</a></p>}
          {mode==="login"&&admin&&<a className="text entry-switch" href="/login">Member sign in</a>}
          {mode==="verify"&&join&&<button type="button" className="text" disabled={waiting||remaining>0} onClick={()=>submit(undefined,true)}>Resend code{remaining?" ("+remaining+"s)":""}</button>}
          {mode==="reset"&&<button type="button" className="text" disabled={waiting} onClick={()=>change("forgot")}>Request another code</button>}
          {mode==="forgot"&&<button type="button" className="text" disabled={waiting} onClick={()=>{if(email.includes("@"))change("reset");else failed("Enter your email above first.")}}>I have a recovery code</button>}
          {mode!=="login"&&mode!=="signup"&&<a className="text entry-switch" href={loginPath}>Back to sign in</a>}
          {mode==="login"&&join&&!admin&&confirmation!=="direct"&&<button type="button" className="text" disabled={waiting} onClick={()=>change("verify")}>I have a confirmation code</button>}
        </form></>}
        <div className="entry-meta">
          <small><LockKeyhole size={15} aria-hidden="true"/>Private to your account</small>
          {!blocked&&!admin&&mode==="login"&&<a href="/login?next=admin"><ShieldCheck size={16} aria-hidden="true"/>Admin sign in</a>}
        </div>
      </section>
      <Showcase start={signup?1:0}/>
    </main>
  </div>
}
