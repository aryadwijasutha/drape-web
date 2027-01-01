import {readRotationCase} from "../rotation-cases"
import {sampleSet,catalogSamples,type Section} from "../catalog"
import {type CustomLook,type Draft,type Profile,defaults} from "../closet"
import {type Entry,dayKey,passReasons,type Vote} from "../personal"
import {type ClosetData,tripDate} from "../advisor"
import {type HistoryTrip,events} from "../travel"
import {type Removal,afterRemoval} from "../calendar-actions"
import {looks} from "../sample-looks"

export function demoStart(search:string){
  const params=new URLSearchParams(search)
  const n=Number(params.get("look"))
  const look=Number.isInteger(n)&&looks[n]?looks[n]:looks[0]
  const view=params.get("view")
  // Only sample-safe panels may be opened by a link. Never pass an
  // arbitrary editor tab or user measurements through the URL.
  const editor=view==="body"?"Body" as const:view==="hair"?"Hair" as const:undefined
  const sizes=view==="sizes"?"Side" as const:view==="auto"?"Auto" as const:view==="fabric"?"Fabric" as const:view==="cm"?"Cm" as const:undefined
  // A phone test always opens the same four sample pieces. Starting
  // the rotation still requires an explicit tap on the test button.
  const rotation=view==="rotation"
  const check=readRotationCase(params)
  const start=check?looks.find(l=>l.section===check.section)!:rotation?looks[0]:look
  return {look:start,planner:view==="planner",editor,sizes,rotation,...(check?{check}:{}),...(view==="swap"?{swap:true}:{}),...(view==="compare"?{compare:true}:{})}
}
export function initialDemo(initial:ReturnType<typeof demoStart>){
  const state=samples(initial.look.section,initial.look)
  if(initial.compare){
    // Reuse only this fixed sample set. A link cannot supply draft contents.
    state.compared=state.data.calendar.slice(0,4).map(({ids,title,view,layout,styling})=>({ids:[...ids],title,view,layout,styling}))
  }
  if(initial.check){
    const {offsets,ids,styling,title}=initial.check
    state.profile={...state.profile,...offsets}
    state.draft={...state.draft,ids,styling,title}
  }
  return state
}
export type DemoState={
  section:Section;draft:Draft;profile:Profile;data:ClosetData
  saved:CustomLook[];trips:HistoryTrip[];compared:Draft[]
}
export function samples(section:Section,chosen:typeof looks[number],today=dayKey()):DemoState{
  const options=looks.filter(l=>l.section===section).map(({name,pieces})=>({name,pieces}))
  if(section==="Women")options.push(
    {name:"Coffee run",pieces:["rib","wide","flats"]},
    {name:"Sunny afternoon",pieces:["sage","sandals","purse"]}
  )
  const first=section===chosen.section?chosen:options[0]
  const outfits=[first,...options.filter(l=>l.name!==first.name)]
  const calendar=outfits.map(({name,pieces},i):Entry=>({
    section,id:"example-"+section+i,ids:[...pieces],view:"Illustrated",layout:{},
    day:tripDate(today,[0,1,3][i]),worn:false,title:name
  }))
  return {
    section,profile:defaults(section),draft:{ids:[...first.pieces],view:"Illustrated",layout:{},title:first.name},
    data:{calendar,tastes:{},favorites:[],votes:[],wishes:[]},
    saved:[],trips:[],compared:[]
  }
}

// These are the only actions the demo accepts. No account, storage or sync adapter.
type Action=
  |{op:"vote";vote:Vote;undo?:boolean}
  |{op:"design";look:CustomLook}
  |{op:"avatar";profile:Profile;section:Section}
  |{op:"schedule";entry:Entry}
  |{op:"calendarRemove";changes:Removal[];undo:boolean}
  |{op:"saveTrip";plan:HistoryTrip;schedule:boolean}
  |{op:"forgetTrip";id:string}

function put<T extends {id:string}>(list:T[],item:T){
  return [item,...list.filter(row=>row.id!==item.id)]
}
export function applyDemo(state:DemoState,body:object):DemoState|undefined{
  const a=body as Action
  const {data,section}=state
  const {calendar}=data
  const items=catalogSamples
  const allowed=(e:CustomLook)=>e.section===section&&e.ids.length>0&&e.ids.every(id=>items.some(p=>p.id===id))
  switch(a.op){
    case "vote":{
      const v=a.vote
      if(v.reason!==undefined&&(v.like||!passReasons.includes(v.reason)))return
      if(v.section!==section||v.ids.length<2||!v.ids.every(id=>items.some(p=>p.id===id)))return
      const key=(e:Vote)=>e.section+"/"+[...e.ids].sort().join("~")
      const votes=data.votes.filter(other=>key(other)!==key(v))
      return {...state,data:{...data,votes:a.undo?votes:[v,...votes]}}
    }
    case "avatar":
      if(a.section===section&&!a.profile.portrait)return {...state,profile:a.profile}
      break
    case "design":
      if(allowed(a.look))return {...state,saved:put(state.saved,a.look)}
      break
    case "schedule":
      if(allowed({...a.entry,section}))return {...state,data:{...data,calendar:put(calendar,a.entry)}}
      break
    case "calendarRemove":{
      let next=calendar
      for(const change of a.changes){
        if(!allowed({...change.entry,section}))return
        const entry=a.undo?change.entry:afterRemoval(change,items)
        next=entry?put(next,entry):next.filter(e=>e.id!==change.entry.id)
      }
      return {...state,data:{...data,calendar:next}}
    }
    case "saveTrip":{
      if(a.plan.section!==section||a.schedule&&calendar.some(e=>e.tripId===a.plan.id))return
      const days=events(a.plan)
      if(!days.every(allowed))return
      return {...state,trips:put(state.trips,a.plan),data:a.schedule?{...data,calendar:[...calendar,...days]}:data}
    }
    case "forgetTrip":
      return {...state,trips:state.trips.filter(t=>t.id!==a.id)}
  }
}
