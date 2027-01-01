"use client"
import {useRef,useState} from "react"
import {History,ArrowLeft,ArrowUpRight,Box,Check,CheckCircle2,ChevronRight,Cloud,CloudCheck,MonitorSmartphone,Ruler,Settings2,Shirt,Sparkles,UserRound,WashingMachine} from "lucide-react"
import type {Cloud as Sync,SignedIn} from "./cloud"
import {AccountDetails,type Install} from "./account"
import {Modal,PieceImage} from "./ui"
import {samples,women,palette,sections,type Color,type Piece,type Section} from "./catalog"
import {aesthetics,climates,themes,type Aesthetic} from "./personal"
import {defaults,type Profile} from "./closet"
import {initialValues,MeasurementFields,readValues} from "./measurements"
import {Figure} from "./figure"
import {modes,storedMode,type Mode} from "./graphics"
import {baseSettings,nameFor,initialsOf,fitOf,starts,type CollectionChoice,type SettingsChange} from "./preferences"

const pages=[
  ["Profile",UserRound,"Avatar, clothes to show and name"],
  ["Body & sizes",Ruler,"Measurements and usual sizes"],
  ["Wardrobe",Shirt,"Laundry and starting collection"],
  ["Style & matches",Sparkles,"Personal style, weather and rewears"],
  ["Dressing room",Box,"3D, movement and graphics quality"],
  ["Account & sync",Cloud,"Sign-in, privacy, help and installation"]
] as const
const portraits={Men:[samples[3],samples[4],samples[2]],Women:[women[2],women[1],women[4]]}
const label=(section:Section)=>section==="Men"?"Male":"Female"
function Portrait({profile,section}:{profile:Profile;section:Section}){
  return <div className="prefs-portrait" aria-hidden="true"><Figure items={portraits[section]} profile={profile} section={section}/></div>
}
function Switch({title,detail,value,set}:{title:string;detail:string;value:boolean;set:(on:boolean)=>void}){
  return <button className="prefs-switch" role="switch" aria-label={title} aria-checked={value} onClick={()=>set(!value)}>
    <span><b>{title}</b><small>{detail}</small></span><i aria-hidden="true"/>
  </button>
}
function Choices<T extends string>({title,options,value,change}:{title:string;options:readonly T[];value:T;change:(v:T)=>void}){
  return <div role="group" aria-label={title} className="prefs-choices">
    {options.map(o=><button key={o} onClick={()=>change(o)} aria-pressed={value===o}>{o}</button>)}
  </div>
}
type Props={
  current:SignedIn;cloud:Sync;install:Install;choice:CollectionChoice
  close:()=>void;guide:()=>void;appearance:()=>void;basket:()=>void
  save:(change:SettingsChange|undefined,quality:Mode|undefined,editAvatar:boolean)=>Promise<void>
}
export function Settings({current,cloud,install,choice,close,guide,appearance,basket,save}:Props){
  const {account,wardrobe}=current
  const [original]=useState(wardrobe)
  const [first]=useState(choice)
  const [selection,pick]=useState(first)
  const [value,set]=useState(original.settings??baseSettings)
  const [initialMode]=useState(storedMode)
  const [quality,qualityChange]=useState(initialMode)
  const [styles,style]=useState(original.tastes)
  const [profiles,edit]=useState(()=>({Men:original.profiles.Men??defaults("Men"),Women:original.profiles.Women??defaults("Women")}))
  const [raw,change]=useState(()=>({Men:initialValues(profiles.Men),Women:initialValues(profiles.Women)}))
  const [page,show]=useState(0)
  const [detail,open]=useState(false)
  const [target,select]=useState(selection.avatar)
  const panel=useRef<HTMLDivElement>(null)
  const links=useRef<(HTMLButtonElement|null)[]>([])
  const name=nameFor(account,value.displayName)
  const changed=(a:unknown,b:unknown)=>JSON.stringify(a)!==JSON.stringify(b)
  const fits:SettingsChange["fits"]={},tastes:SettingsChange["styles"]={}
  const invalid=sections.find(s=>readValues(raw[s]).invalid)
  for(const s of sections){
    const fit=fitOf(profiles[s])
    if(changed(fit,fitOf(original.profiles[s]??defaults(s))))fits[s]=fit
    if(changed(styles[s]??[],original.tastes[s]??[]))tastes[s]=styles[s]??[]
  }
  const payload:SettingsChange={op:"settings",prior:original.settingsVersion??null,value:{...value,displayName:value.displayName.trim()}}
  if(selection.avatar!==first.avatar||selection.filter!==first.filter)payload.collection=selection
  if(Object.keys(fits).length)payload.fits=fits
  if(Object.keys(tastes).length)payload.styles=tastes
  const accountChanged=!!(payload.collection||payload.fits||payload.styles)||changed(payload.value,original.settings??baseSettings)
  const dirty=accountChanged||!!invalid||initialMode!==quality
  const conflict=original.settingsVersion!==wardrobe.settingsVersion
  const busy=cloud.busy
  const count=wardrobe.laundryIds?.length??0
  const active=styles[target]??[]
  function go(i:number,section=selection.avatar){
    if(busy)return
    show(i);open(true);select(section)
    requestAnimationFrame(()=>{panel.current?.scrollTo(0,0);panel.current?.focus({preventScroll:true})})
  }
  function back(){open(false);requestAnimationFrame(()=>links.current[page]?.focus())}
  function commit(avatar=false){
    if(busy||conflict)return
    if(invalid){go(1,invalid);return}
    if(!dirty){if(avatar)appearance();else close();return}
    if(accountChanged&&!original.preference)payload.collection=selection
    void save(accountChanged?payload:undefined,quality!==initialMode?quality:undefined,avatar)
  }
  function toggleStyle(s:Aesthetic){
    style({...styles,[target]:active.includes(s)?active.filter(t=>t!==s):[...active,s]})
  }
  return <Modal wide tour="settings" title="Settings" close={close}>
    <div className={"prefs"+(detail?" prefs-detail":"")} data-unsaved={dirty}>
      <div className="prefs-menu">
        <h2>Settings</h2>
        <div className="prefs-person"><b>{initialsOf(name)}</b><div><strong>{name}</strong><small>{account.email}</small></div></div>
        {account.admin&&<a className="prefs-changes" href="/admin" target="_blank" rel="noopener noreferrer"><Settings2 size={19}/>Admin dashboard<ArrowUpRight size={16}/></a>}
        {account.canReadChangelog&&<a className="prefs-changes" href="/admin/changelog" target="_blank" rel="noopener noreferrer"><History size={19}/>Admin changelog<ArrowUpRight size={16}/></a>}
        <div role="group" aria-label="Settings sections">
          {pages.map(([title,Icon,summary],i)=><button key={title} ref={n=>{links.current[i]=n}} aria-current={page===i?"page":undefined} onClick={()=>go(i)}>
            <Icon size={19}/><span>{title}<small>{summary}</small></span><ChevronRight size={17}/>
          </button>)}
        </div>
      </div>
      <div className="prefs-content">
        <div className="prefs-head"><button className="icon" aria-label="Back to settings" onClick={back}><ArrowLeft size={20}/></button><h2 id="setting-title">{pages[page][0]}</h2></div>
        <div className="prefs-body" ref={panel} tabIndex={-1} role="region" aria-labelledby="setting-title">
          <fieldset key={page} disabled={busy}>
          {page===0&&<>
            <label className="prefs-name">Display name
              <input maxLength={50} placeholder={nameFor(account)} value={value.displayName} autoComplete="nickname" onChange={e=>set({...value,displayName:e.target.value})}/>
            </label>
            <p className="prefs-note">Used in Drape only. Leave blank to use your account name.</p>
            <h3>Avatar</h3>
            <div className="prefs-avatars" role="group" aria-label="Avatar">
              {sections.map(s=><button key={s} aria-pressed={selection.avatar===s} onClick={()=>pick({...selection,avatar:s})}>
                <Portrait section={s} profile={{...profiles[s],height:0}}/>
                <span>{label(s)}</span><i>{selection.avatar===s&&<Check size={14}/>}</i>
              </button>)}
            </div>
            <p className="prefs-note">Each avatar keeps its own measurements and style choices.</p>
            <h3>Clothes to show</h3>
            <Choices title="Clothes to show" options={["Men","Women","Both"] as const} value={selection.filter} change={filter=>pick({...selection,filter})}/>
            <p className="prefs-note">This filters the clothes you browse. It keeps your current outfit, saved looks and plans.</p>
            <button className="prefs-jump" disabled={!!invalid||conflict} onClick={()=>commit(true)}><UserRound size={17}/>{dirty?"Save & edit appearance":"Edit appearance"}<ChevronRight size={16}/></button>
            <button className="prefs-jump" onClick={()=>go(1)}><Ruler size={17}/>Body &amp; sizes<ChevronRight size={16}/></button>
          </>}
          {page===1&&<>
            <div className="prefs-fit">
              <Portrait section={target} profile={profiles[target]}/>
              <div><b>{label(target)} avatar</b><p className="prefs-note">Use your usual sizes or add measurements for a closer preview. The fit is approximate.</p>
              <button className="text" disabled={!!invalid||conflict} onClick={()=>commit(true)}>{dirty?"Save & edit appearance":"Edit appearance"}<ArrowUpRight size={16}/></button></div>
            </div>
            <MeasurementFields raw={raw[target]} section={target} change={next=>change({...raw,[target]:next})} p={profiles[target]} set={p=>edit({...profiles,[target]:p})}/>
          </>}
          {page===2&&<>
            <Switch title="Show sample clothes" detail="Include sample options when browsing and creating outfits. Hiding them keeps saved outfits and plans intact." value={!value.samplesHidden} set={show=>set({...value,samplesHidden:!show})}/>
            <div className="prefs-line"/>
            <h3>Start with</h3>
            <p className="prefs-note">Choose the clothes to browse when you open Drape.</p>
            <select disabled={value.samplesHidden} className="prefs-select" aria-label="Starting wardrobe" value={value.samplesHidden?"My wardrobe":value.start} onChange={e=>set({...value,start:e.target.value as typeof value.start})}>{starts.map(s=><option key={s}>{s}</option>)}</select>
            <div className="prefs-line"/>
            <Switch title="Laundry tracking" detail="Choose which pieces are in the wash. Logging a wear never moves an item automatically." value={value.laundry} set={laundry=>set({...value,laundry})}/>
            {value.laundry?<div className="prefs-tip"><WashingMachine size={21}/><div><b>{count} in laundry</b>
              <p>In Wardrobe, open a piece or select several to send to laundry. Suggestions and packing skip them until you mark them clean. You can still try them on or log a wear.</p>
              {original.settings?.laundry&&!dirty&&<button className="text" onClick={basket}>View laundry<ChevronRight size={16}/></button>}
            </div></div>:<p className="prefs-note">{count?"Your laundry list is kept. Turning this off makes those pieces available again unless paused.":"Wear an item as often as you like. Pausing matches stays separate."}</p>}
          </>}
          {page===3&&<>
            <h3>{label(target)} avatar styles</h3>
            <p className="prefs-note">Pick up to three. Matches and shopping suggestions use these preferences.</p>
            <div className="prefs-styles">{aesthetics.map(s=><button key={s} aria-pressed={active.includes(s)} disabled={!active.includes(s)&&active.length>=3} onClick={()=>toggleStyle(s)}>
              <span>{themes[s].colors.slice(0,3).map(c=><i key={c} style={{background:palette[c as Color]}}/>)}</span>{s}{active.includes(s)&&<Check size={15}/>}
            </button>)}</div>
            <h3>Usual weather</h3>
            <Choices title="Usual weather" options={climates} value={value.weather} change={weather=>set({...value,weather})}/>
            <p className="prefs-note">The starting weather for Today. You can change it for the day.</p>
            <div className="prefs-line"/>
            <Switch title="Prioritize variety" detail="Rank recently worn clothes lower in Top picks, Today and Complete look. Turn this off to ignore recent wears." value={value.favorFresh} set={favorFresh=>set({...value,favorFresh})}/>
          </>}
          {page===4&&<>
            <h3>Starting view</h3>
            <Choices title="Starting view" value={value.use3D?"3D":"Classic"} options={["3D","Classic"] as const} change={v=>set({...value,use3D:v==="3D"})}/>
            <p className="prefs-note">Classic loads a lighter preview. Switch views anytime in the dressing room.</p>
            <Switch title="Idle movement" detail="Let the 3D avatar move gently when your device and motion preferences allow it. You can always drag to rotate." value={value.idleMotion} set={idleMotion=>set({...value,idleMotion})}/>
            <div className="prefs-line"/>
            <h3>3D quality</h3>
            <Choices title="3D quality" options={modes} value={quality} change={qualityChange}/>
            <p className="prefs-note">{quality==="Auto"?"Adjusts detail for this device.":quality==="Performance"?"Lighter graphics and no idle movement by default.":"Sharper fabric and extra detail on devices with WebGL."}</p>
            <div className="prefs-tip"><MonitorSmartphone size={20}/><p>Graphics quality stays on this device. Your other settings sync with your account.</p></div>
          </>}
          {page===5&&<AccountDetails current={current} cloud={cloud} install={install} guide={guide} dirty={dirty}/>}
          </fieldset>
        </div>
      </div>
      {conflict?<div className="prefs-bottom" role="alert"><span>Settings changed elsewhere. Reopen to load the latest version.</span><button className="btn outline" disabled={busy} onClick={close}>{dirty?"Discard & close":"Close"}</button></div>:
        <div className="prefs-bottom">
          <span role="status">{invalid?<>Check {label(invalid).toLowerCase()} measurements</>:dirty?<><Settings2 size={16}/>Unsaved changes</>:cloud.error?<><Cloud size={16}/>Sync interrupted</>:<><CloudCheck size={16}/>Up to date</>}</span>
          {dirty&&<button disabled={busy} className="btn outline" onClick={close}>Cancel</button>}
          <button className={dirty?"btn primary":"btn dark"} disabled={busy} onClick={()=>commit()}>{busy?"Saving…":invalid?"Check sizes":dirty?"Save settings":"Done"}</button>
        </div>}
    </div>
  </Modal>
}

export function Laundry({pieces,close,busy,clean,browse}:{pieces:Piece[];close:()=>void;busy:boolean;clean:(p:Piece[])=>void;browse:()=>void}){
  return <Modal tour="laundry" title="Laundry" close={close}><div className="inset laundry-list">
    <h2>Laundry</h2>
    {pieces.length?<><p className="muted">{pieces.length} {pieces.length===1?"piece":"pieces"} across both collections. Clean items return to matching unless you paused them separately.</p>
      {pieces.map(p=><div key={p.id} className="laundry-row">
        <span className="tiny"><PieceImage p={p}/></span>
        <span>{p.name}{p.unavailable&&<small>Matching paused</small>}</span>
        <button className="text" aria-label={"Mark "+p.name+" clean"} disabled={busy} onClick={()=>clean([p])}>Mark clean</button>
      </div>)}
      <div className="footer"><button className="btn outline" onClick={browse}>Wardrobe</button><button disabled={busy} className="btn primary" onClick={()=>clean(pieces.slice(0,100))}><Check size={16}/>{pieces.length>100?"Clean first 100":"Mark all clean"}</button></div>
    </>:<div className="laundry-empty"><CheckCircle2 size={38}/><h3>Nothing in the wash</h3><p>Open a piece in Wardrobe or select several to send them to laundry.</p><button className="btn primary" onClick={browse}>Browse wardrobe</button></div>}
  </div></Modal>
}
