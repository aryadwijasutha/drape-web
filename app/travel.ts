import {availableForMatching} from "./catalog"
import {all,sectionOf,type Focus,type Piece,type Saved,type Section} from "./catalog"
import {fresh,resolve,validSelection,type Draft} from "./closet"
import {rank,type Look} from "./style"
import {dayKey,type Climate,type Preferences} from "./personal"
import {signature,tripDate} from "./advisor"

export type TripLook=Pick<Draft,"ids"|"layout"|"view"|"styling">&{title:string}
export type Slot={when:string;goal:Focus;look?:TripLook}
export type TripSetup={id:string;name:string;day:string;section:Section;climate:Climate;freshTops:boolean;days:Slot[][];packed:string[];extras:string[]}
export type HistoryTrip=Omit<TripSetup,"days">&{days:(Slot&{look:TripLook})[][]}
export const times=["Morning","Afternoon","Evening","Night"]
export const slot=(index=0,goal:Focus=all):Slot=>({when:times[index],goal})
export function startTrip(section:Section,climate:Climate):TripSetup{
  return {id:"",name:"",day:dayKey(),section,climate,freshTops:false,days:Array.from({length:7},()=>[slot()]),packed:[],extras:[]}
}
export function copyTrip(plan:TripSetup):TripSetup{
  return {...plan,id:"",name:(plan.name+" copy").slice(0,30),packed:[],day:dayKey()}
}
export function snapshot(d:Draft):TripLook{
  return {ids:d.ids,title:(d.title||"My outfit").slice(0,60),view:d.view,styling:d.styling,layout:Object.fromEntries(Object.entries(d.layout).filter(([key])=>d.ids.includes(key.slice(3))))}
}
export function validLook(look:TripLook|undefined,items:Piece[],section:Section){
  if(!look)return false
  const ps=resolve(look.ids,items,look.styling)
  return ps.length===look.ids.length&&ps.every(availableForMatching)&&validSelection(ps,section)
}
export function buildOptions(stock:Piece[],prefs:Preferences,saved:Saved[]){
  const cache=new Map<Focus,Look[]>()
  return (goal:Focus)=>{
    if(!cache.has(goal))cache.set(goal,(rank(stock,goal,[],saved,0,{...prefs,collect:true}).options??[]).slice(0,100))
    return cache.get(goal)!
  }
}
export function arrange(days:Slot[][],options:ReturnType<typeof buildOptions>,freshTops:boolean,exclude?:{day:number;pos:number;ids:string[]}){
  const used=new Map<string,number>(),seen=new Set<string>()
  function include(look:TripLook){
    seen.add(signature(look.ids))
    for(const id of look.ids)used.set(id,(used.get(id)??0)+1)
  }
  for(const cell of days.flat())if(cell.look)include(cell.look)
  const wornToday=days.map(row=>new Set(row.flatMap(s=>s.look?.ids??[])))
  return days.map((row,i)=>row.map((cell,j)=>{
    if(cell.look)return cell
    const except=exclude?.day===i&&exclude.pos===j?signature(exclude.ids):undefined
    let best:Look|undefined,merit=-Infinity
    for(const [index,look] of options(cell.goal).entries()){
      const key=signature(look.ids)
      if(key===except)continue
      const wears=used.get(look.ids[0])??0
      const newCount=look.ids.filter(id=>!used.has(id)).length
      const specialist=cell.goal===all&&["Workout","Formal"].includes(look.occasion)
      const sameDay=wornToday[i].has(look.ids[0])
      const score=look.score-index*.23-(seen.has(key)?120:0)-(freshTops?80:2)*wears-(used.size?9*newCount:0)
        -(sameDay?45:0)-(specialist?40:0)
      if(score>merit){best=look;merit=score}
    }
    if(!best)return cell
    const look={...fresh(best.pieces),title:best.title}
    include(look)
    wornToday[i].add(look.ids[0])
    return {...cell,look}
  }))
}
export function luggage(days:Slot[][],extras:string[],items:Piece[],section:Section){
  const counts=new Map<string,number>()
  for(const s of days.flat())for(const id of s.look?.ids??[])counts.set(id,(counts.get(id)??0)+1)
  const ids=[...new Set([...counts.keys(),...extras])]
  const pieces=resolve(ids,items).filter(p=>availableForMatching(p))
  const missing=ids.filter(id=>!pieces.some(p=>p.id===id))
  const repeated=pieces.filter(p=>["Tops","One-pieces"].includes(p.group)&&(counts.get(p.id)??0)>1)
  return {pieces,missing,repeated,counts}
}
export function events(plan:HistoryTrip){
  return plan.days.flatMap((row,i)=>row.map((cell,j)=>({
    ...cell.look,id:crypto.randomUUID(),section:plan.section,day:tripDate(plan.day,i),worn:false,tripId:plan.id,
    title:(plan.name+" · "+(j+1)+" "+cell.when+" · "+cell.look.title).slice(0,60)
  })))
}

// Earlier versions scheduled one entry per day and had no trip records.
// Read only the original generated title format, without changing the calendar.
export function fromCalendar(entries:import("./personal").Entry[],section:Section){
  const groups=new Map<string,Map<number,Slot>>()
  const plans=new Map<string,TripSetup>()
  const ambiguous=new Set<string>()
  for(const e of entries){
    if(e.tripId)continue
    const m=e.title.match(/^(.+) · Day ([1-9]|1[0-4]) · (.+)$/)
    if(!m)continue
    const i=Number(m[2])-1,day=tripDate(e.day,-i),key=day+"|"+m[1]
    if(!plans.has(key)){
      plans.set(key,{...startTrip(section,"Mild"),day,name:m[1],days:[]})
      groups.set(key,new Map())
    }
    const days=groups.get(key)!
    if(days.has(i))ambiguous.add(key)
    days.set(i,{...slot(),look:snapshot({...e,title:m[3]})})
  }
  const result:TripSetup[]=[]
  for(const [key,plan] of plans){
    const row=groups.get(key)!
    if(ambiguous.has(key)||row.size!==Math.max(...row.keys())+1)continue
    result.push({...plan,days:Array.from({length:row.size},(_,i)=>[row.get(i)!])})
  }
  return result.sort((a,b)=>b.day.localeCompare(a.day))
}
