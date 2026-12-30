"use client"
import {useState} from "react"
import {Activity,CalendarDays,ChartNoAxesCombined,LogIn,RefreshCw,ShieldCheck,Shirt,Users} from "lucide-react"
type Day={date:string;active:number;people:number;logins:number;outfits:number;failures:number;throttled:number}
const actions={add:"Added clothing",edit:"Edited a look",save:"Saved a look",plan:"Planned outfits",wear:"Logged wear"}
export type Report={started:string;today:string;days:Day[];guardStart:string|null;protection:"off"|"ready"|"unavailable"|"limit";approved:number;pending:number;weekly:number;monthly:number;outfits:number;features:Record<keyof typeof actions,number>}
const date=(d:string)=>new Date(d+"T00:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"short",timeZone:"UTC"})
const plots={active:"Active members",logins:"Logins",outfits:"Outfit users"}
export function Usage({data,refresh,loading}:{data:Report;refresh:()=>void;loading:boolean}){
  const [span,choose]=useState(7)
  const [metric,change]=useState<keyof typeof plots>("active")
  const [focus,pick]=useState<string>()
  const days=data.days.slice(-span)
  const today=days.at(-1)!
  const selected=days.find(d=>d.date===focus)??today
  const max=Math.max(1,...days.map(d=>d[metric]))
  const ready=data.protection==="ready"&&!!data.guardStart
  const metrics=[
    {name:"Active today",n:today.active,copy:"Members who took action",Icon:Activity},
    {name:"Weekly active",n:data.weekly,copy:"Last 7 days",Icon:Users},
    {name:"Monthly active",n:data.monthly,copy:"Last 30 days",Icon:CalendarDays},
    {name:"Weekly outfit users",n:data.outfits,copy:"Used their own clothes",Icon:Shirt}
  ]
  return <div className="usage">
    <div className="admin-title"><div><h1>Usage</h1><p>{date(today.date)} · Jakarta time · {data.approved} approved · {data.pending} pending</p></div>
      <button className="btn outline" disabled={loading} onClick={refresh}><RefreshCw size={16} className={loading?"spin":""}/>Refresh</button></div>
    <div className="usage-tiles">{metrics.map(({name,n,copy,Icon})=><article key={name}><span><Icon size={17}/>{name}</span><strong>{n.toLocaleString()}</strong><p>{copy}</p></article>)}</div>
    <div className="usage-main">
      <section className="usage-box">
        <div className="usage-heading"><h2>Daily activity</h2>
        <div className="usage-range" role="group" aria-label="Date range">{[7,30].map(n=><button key={n} aria-pressed={span===n} onClick={()=>{choose(n);pick(undefined)}}>{n} days</button>)}</div></div>
        <div className="plot-switch" role="group" aria-label="Metric">{(Object.keys(plots) as (keyof typeof plots)[]).map(key=><button key={key} aria-pressed={metric===key} onClick={()=>change(key)}>{plots[key]}</button>)}</div>
        <div className="plot" data-days={span} onMouseLeave={()=>pick(undefined)}>
          {days.map(d=>{
            const known=d.date>=data.started
            const hint=date(d.date)+" · "+(known?d[metric]+" "+plots[metric].toLowerCase():"Before tracking")
            return <button key={d.date} title={hint} aria-label={hint} aria-pressed={d===selected} onMouseEnter={()=>pick(d.date)} onFocus={()=>pick(d.date)} onClick={()=>pick(d.date)}>
              <i className={known?"":"before"} style={{height:known?Math.max(2,100*d[metric]/max)+"%":"2%"}}/>
            </button>
          })}
        </div>
        <div className="plot-axis"><span>{date(days[0].date)}</span><span>{date(today.date)}</span></div>
        <p className="usage-readout" aria-live="polite"><b>{date(selected.date)}</b>{selected.date<data.started?"Prior to tracking":<span>{selected[metric]} {plots[metric].toLowerCase()}</span>}</p>
      </section>
      <section className="usage-box"><h2>Feature use</h2><p>Unique members in the last 7 days</p>
        <div className="usage-features">{(Object.keys(actions) as (keyof typeof actions)[]).map(k=><div key={k}>
          <span>{actions[k]}<b>{data.features[k]}</b></span>
          <div><i style={{width:Math.min(100,100*data.features[k]/Math.max(data.weekly,1))+"%"}}/></div>
        </div>)}</div>
      </section>
    </div>
    <section className="usage-box auth-stats"><h2><LogIn size={21}/>Sign-ins today</h2>
      <div>{[["Successful logins",today.logins],["Members signed in",today.people],["Failed auth requests",ready?today.failures:"—"],["Rate limited",ready?today.throttled:"—"]].map(([label,n])=><p key={label}><b>{n}</b>{label}</p>)}</div>
      <p>{ready?"Failure totals cover Drape’s sign-in, signup, recovery and verification requests. Rate limits are counted separately.":data.protection==="off"?"Failure totals and extra email limits are off. Configure DRAPE_GUARD_KEY using supabase/guard-key.sql.":"The server could not verify the protection key. Check your deployment settings."}</p>
    </section>
    <details className="usage-box"><summary><ChartNoAxesCombined size={19}/>Daily breakdown and definitions</summary>
      <p>Active members added clothing, edited a look, saved, planned or logged wear. Outfit users saved, planned or logged a look with a personal item. Each period counts a member once. Login totals count successful password sessions for approved members. Automatic refreshes, guest demos and the owner are excluded.</p>
      <div className="usage-table"><table><thead><tr>{["Date","Active","Outfit users","Logins","Signed in","Failed","Limited"].map(k=><th key={k}>{k}</th>)}</tr></thead>
        <tbody>{days.filter(d=>d.date>=data.started).reverse().map(d=><tr key={d.date}><th>{date(d.date)}</th><td>{d.active}</td><td>{d.outfits}</td><td>{d.logins}</td><td>{d.people}</td>
        <td>{ready&&d.date>=(data.guardStart??"")?d.failures:"—"}</td><td>{ready&&d.date>=(data.guardStart??"")?d.throttled:"—"}</td></tr>)}</tbody>
      </table></div>
    </details>
    <p className="owner-hint"><ShieldCheck size={17}/>Aggregate counts only. Tracking started {data.started}. Earlier dates have no data.</p>
  </div>
}
