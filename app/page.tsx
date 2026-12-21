import {cookies} from "next/headers"
import {redirect} from "next/navigation"
import {LockKeyhole,Plus,Shirt,CalendarDays,PersonStanding,Sparkles} from "lucide-react"
import {Brand} from "./brand"
import {canTryDemo,openDemo} from "../lib/demo-access"
import {DemoHero,Showcase} from "./showcase"
import {registration} from "../lib/server"

export default async function Front({searchParams}:{searchParams:Promise<{preview?:string}>}){
  const jar=await cookies()
  const returning=jar.getAll().some(c=>/^drape-auth(\.\d+)?$/.test(c.name)&&c.value)
  if(returning&&(await searchParams).preview!=="demo")redirect("/wardrobe")
  const demo=returning?await canTryDemo():openDemo()
  if(returning&&!demo)redirect("/wardrobe")
  const mode=await registration()
  const accepting=mode==="review"||mode==="open"
  const start=returning?"/wardrobe":accepting?"/register":"/login"
  const label=returning?"My wardrobe":mode==="review"?"Join the beta":mode==="open"?"Create account":"Sign in"
  const faq=[
    ["How do I get access?",mode==="review"?"Register and enter the code we email you. The owner reviews each verified account. Sign back in to check your request.":mode==="open"?"Register with your email and confirm the code in your inbox. Previously submitted requests still need review.":"New registrations are currently paused. Existing members can sign in."],
    ...(demo?[["What happens in the demo?","Try the sample clothes and plan outfits on a separate calendar. Your changes last until you reset the demo, refresh or leave the page. Your personal wardrobe stays separate."]]:[]),
    ["Do I have to photograph everything?","Start with a few favorites or explore the sample wardrobe. Try a top and a bottom, then add shoes or accessories when you’re ready."],
    ["Who can see my outfits?","Other members can’t see your wardrobe. The access dashboard shows your email and membership status. It has no view of your clothes or photos."],
    ["Do I need a selfie?","No. Choose an illustrated avatar, enter measurements or use an optional photo. The preview helps you compare styles. Check garment measurements for fit."],
    ["Can I use Drape on my phone?","Yes. Sign in with the same email on each device. From your account menu, choose Add to home screen. You’ll need an internet connection to sync your wardrobe."]
  ]
  return <div className="front">
    <div className="front-bar front-width">
      <a href="/" aria-label="Drape home"><Brand/></a>
      <div className="front-links"><a href="#guide">How it works</a><a href="#questions">FAQ</a></div>
      <div className="front-links">{!returning&&accepting&&<a href="/login">Sign in</a>}<a className="btn dark" href={start}>{label}</a></div>
    </div>
    <main>
      {demo?<DemoHero/>:<section className="hero front-width">
        <div className="pitch">
          <h1>New outfits.<br/><em>Same clothes.<svg viewBox="0 0 265 17" fill="none" aria-hidden><path d="M4 13Q112 -2 259 8Q174 6 123 14" stroke="currentColor" strokeLinecap="round" strokeWidth="5"/></svg></em></h1>
          <p>Turn the clothes you already own into outfits you’ll actually wear. Mix pieces, try them on an avatar and plan your week.</p>
          <div className="join-row"><a href={start} className="btn primary">{mode==="review"?"Request access":accepting?"Build my wardrobe":"Sign in to Drape"}</a>
          <a href="#guide" className="text">How it works</a></div>
          <small><LockKeyhole size={16}/>{mode==="review"?"Private beta. Each request is reviewed.":accepting?"Your wardrobe is private to your account.":"Registration is currently paused."}</small>
        </div>
        <Showcase/>
      </section>}
      <section id="guide" className="tour-band"><div className="front-width">
        <h2>From closet to calendar</h2>
        <div className="stages">
          <article><div className="sample-crop">
            {["oxford","rib","denim","white","cap","purse"].map(item=><span key={item}><img loading="lazy" src={"/pieces/"+item+".webp"} alt=""/></span>)}
          </div><h3><Shirt/>Collect your clothes</h3><p>Upload a batch of photos or paste a link. Refine the cutout and add details like size and fit.</p></article>
          <article><div className="sample-combo">
            <img loading="lazy" src="/pieces/knit.webp" alt="Cream polo"/><Plus/><img loading="lazy" src="/pieces/denim.webp" alt="Blue jeans"/><Plus/><img loading="lazy" src="/pieces/runner.webp" alt="Trainers"/>
          </div><h3><PersonStanding/>Style one favorite</h3><p>Pick a piece to keep. Compare a few matches or build your own look in the dressing room.</p></article>
          <article><div className="sample-days">{["Mon","Tue","Wed","Thu","Fri"].map((day,i)=><div key={day}>{day}<img loading="lazy" src={"/pieces/"+["rose","sage","rib","oxford","plain"][i]+".webp"} alt=""/></div>)}</div>
          <h3><CalendarDays/>Plan the week</h3><p>Save outfits to a date, wear a favorite again or turn a trip lineup into a packing list.</p></article>
        </div>
      </div></section>
      <section id="questions" className="questions front-width">
        <h2>Before you join</h2>
        <div>{faq.map(([q,a])=><details key={q}><summary>{q}<Plus size={21}/></summary><p>{a}</p></details>)}</div>
      </section>
      {(returning||accepting)&&<section className="last-call front-width"><Sparkles size={28}/><h2>Start with your favorite shirt.</h2><a className="btn primary" href={start}>{label}</a></section>}
    </main>
    <footer className="front-width"><Brand/><a href="/privacy">Privacy and support</a><a href={returning?"/wardrobe":"/login"}>{returning?"My wardrobe":"Sign in"}</a></footer>
  </div>
}
