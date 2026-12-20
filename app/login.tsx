"use client"
import {useState,type FormEvent} from "react"
import {Eye,EyeOff,LoaderCircle} from "lucide-react"

const labels={login:"Sign in",signup:"Create account",forgot:"Send recovery code",reset:"Set new password"}
type Mode=keyof typeof labels
export function Login({access}:{access:string}){
  const [mode,choose]=useState<Mode>("login")
  const [email,address]=useState("")
  const [password,secret]=useState("")
  const [token,code]=useState("")
  const [notice,setNotice]=useState("")
  const [problem,failed]=useState("")
  const [waiting,busy]=useState(false)
  const [visible,show]=useState(false)
  if(access==="setup")return <div className="auth-form"><strong>Connect your Supabase project</strong>
    <p>Follow the setup guide in the project README, then redeploy to enable sign-in. No account data is available yet.</p></div>
  function change(m:Mode,message=""){
    choose(m);secret("");code("");failed("");show(false);setNotice(message)
  }
  async function submit(e:FormEvent){
    e.preventDefault()
    if(waiting)return
    busy(true);failed("");setNotice("")
    try{
      const res=await fetch("/api/auth",{method:"POST",headers:{"Content-Type":"application/json","X-Drape":"auth"},
        body:JSON.stringify({mode,email:email.trim(),password,token})})
      const result=await res.json()
      if(!res.ok){failed(result.message||"Please try again.");return}
      if(mode==="forgot"){change("reset","If this email has an account, check your inbox for the code.");return}
      if(result.checkEmail){change("login","Check your inbox to confirm your email, then sign in.");return}
      window.location.replace("/")
    }catch{failed("Can’t reach Drape. Please try again.")}
    finally{busy(false)}
  }
  return <form onSubmit={submit} className="auth-form">
    <label>Email<input autoComplete="username" name="email" type="email" placeholder="you@example.com" required maxLength={254} value={email} onChange={e=>address(e.target.value)} disabled={waiting}/></label>
    {mode==="reset"&&<label>Recovery code<input required name="code" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6,10}" value={token} onChange={e=>code(e.target.value.trim())}/></label>}
    {mode!=="forgot"&&<label>{mode==="reset"?"New password":"Password"}<span>
      <input name="password" type={visible?"text":"password"} required minLength={mode==="login"?1:10} maxLength={mode==="login"?256:128} autoComplete={mode==="login"?"current-password":"new-password"} placeholder={mode==="login"?"Your password":"At least 10 characters"} value={password} onChange={e=>secret(e.target.value)} disabled={waiting}/>
      <button type="button" aria-label={visible?"Hide password":"Show password"} onClick={()=>show(!visible)}>{visible?<EyeOff size={19}/>:<Eye size={19}/>}</button>
    </span></label>}
    {notice&&<p role="status">{notice}</p>}{problem&&<p role="alert">{problem}</p>}
    <button className="btn primary" type="submit" disabled={waiting}>{waiting?<LoaderCircle className="spin" size={18}/>:null}{labels[mode]}</button>
    <div>
      {mode==="login"&&<button type="button" className="text" disabled={waiting} onClick={()=>change("forgot")}>Forgot password?</button>}
      {mode==="login"&&access==="signup"&&<button type="button" className="text" disabled={waiting} onClick={()=>change("signup")}>Create account</button>}
      {mode!=="login"&&<button type="button" className="text" disabled={waiting} onClick={()=>change("login")}>Back to sign in</button>}
      {mode==="reset"&&<button type="button" className="text" disabled={waiting} onClick={()=>change("forgot")}>Resend code</button>}
    </div>
  </form>
}
