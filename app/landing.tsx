import {Brand} from "./brand"
import {DemoHero} from "./showcase"
import {Shirt,Sparkles,CalendarDays,PersonStanding,Plus} from "lucide-react"

const crop=["olive","white","knit","denim","rose","satin"]
const combo=["olive","khaki","white","shades"]
const days:[string,string][]=[["Mon","olive"],["Tue","khaki"],["Wed","rose"],["Thu","knit"],["Fri","denim"]]

export function Landing(){
  return (
    <div className="front">
      <div className="front-bar front-width">
        <a href="/" aria-label="Drape home"><Brand/></a>
        <span className="front-links">
          <a href="/privacy">Privacy and support</a>
          <a className="btn primary" href="/login">Sign in</a>
        </span>
      </div>

      <DemoHero/>

      <section className="tour-band">
        <div className="front-width">
          <h2>Everything starts with what you already own</h2>
          <div className="stages">
            <article>
              <div className="sample-crop">{crop.map(p=><span key={p}><img src={"/pieces/"+p+".webp"} alt=""/></span>)}</div>
              <h3><Shirt size={21}/>Collect your clothes</h3>
              <p>Photograph the pieces you wear most. Drape cuts each one out and records its type, colour and size.</p>
            </article>
            <article>
              <div className="sample-combo">{combo.map(p=><img key={p} src={"/pieces/"+p+".webp"} alt=""/>)}</div>
              <h3><Sparkles size={21}/>Mix &amp; match</h3>
              <p>Lock a favourite, pick an occasion and Drape ranks outfits made from your own wardrobe, not a catalogue.</p>
            </article>
            <article>
              <div className="sample-days">{days.map(([d,p])=><div key={d}><img src={"/pieces/"+p+".webp"} alt=""/>{d}</div>)}</div>
              <h3><CalendarDays size={21}/>Plan your week</h3>
              <p>Put looks on your calendar and pack trips in advance. Everything stays in sync on every device.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="questions front-width">
        <div>
          <h2>Answers</h2>
          <p>A few things people ask before they start.</p>
        </div>
        <div>
          <details><summary>Do I need an account to try it?<Plus size={18}/></summary><p>No. Try the sample wardrobe above — no sign-in, no email. Your changes reset when you refresh.</p></details>
          <details><summary>Is my wardrobe private?<Plus size={18}/></summary><p>Yes. Only you — and members the owner approves — can open your wardrobe. Clothes, outfits and photos are never public.</p></details>
          <details><summary>What do I need to get started?<Plus size={18}/></summary><p>Photos of the clothes you already own. Drape cuts a garment out of a picture and sizes it to your avatar. You can also begin with sample pieces.</p></details>
          <details><summary>Can I use it on my phone?<Plus size={18}/></summary><p>Yes. Open Drape in your phone's browser and add it to your home screen. Sign in with the same account to sync across devices.</p></details>
          <details><summary>How do I open my own wardrobe?<Plus size={18}/></summary><p>Create an account and confirm your email. The Drape owner reviews your request — existing members just sign in.</p></details>
        </div>
      </section>

      <section className="last-call front-width">
        <Sparkles size={26}/>
        <h2>Try a sample wardrobe first — no sign-up.</h2>
        <a className="btn primary" href="/demo"><PersonStanding size={20}/>Try dressing room</a>
      </section>

      <footer className="front-width">
        <a href="/" aria-label="Drape home"><Brand/></a>
        <span className="front-links">
          <a href="/privacy">Privacy and support</a>
          <a href="/login">Sign in</a>
        </span>
      </footer>
    </div>
  )
}