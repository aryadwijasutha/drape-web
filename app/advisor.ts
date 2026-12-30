import {reasonPenalty} from "./reason-model"
import {insulating,sunny} from "./accessory-pairing"
import {availableForMatching} from "./catalog"
import {type Piece,type Section,type Focus,type Saved,all,sectionOf,groupOf,type Color} from "./catalog"
import {type Climate,type Personal,type Studio,type Preferences,dayKey,confirmedDays,usage} from "./personal"
import {type Look,rank} from "./style"
import {brandKey,sizeLabel,type SizeKey} from "./sizing"
export type ClosetData=Personal&Studio&{settings?:{favorFresh:boolean}}
export type Mode="Top picks"|"Today"|"Rediscover"|"Learn my taste"|"Pack a trip"
export const signature=(ids:string[])=>[...ids].sort().join("~")
const clamp=(n:number,max:number)=>Math.max(-max,Math.min(max,n))
const warm=new Set(["Coat","Hoodie","Sweater","Cardigan","Jacket","Blazer","Denim jacket"])
const cool=new Set(["Shorts","Athletic shorts","Tank top","T-shirt","Camp shirt","Sundress","Linen trousers","Sandals","Camisole","Crop top","Mini skirt"])
export function weatherFit(p:Piece,c:Climate){
  if(c==="Mild")return 0
  if(c==="Hot")return insulating(p)?-12:warm.has(p.kind)?-10:cool.has(p.kind)?5:p.group==="Layers"?-6:sunny(p)?2:0
  if(c==="Rainy")return ["Windbreaker","Boots"].includes(p.kind)?8:["Sandals","Heels","Sunglasses","Ballet flats"].includes(p.kind)?-7:p.group==="Layers"?2:0
  return warm.has(p.kind)?8:cool.has(p.kind)?-7:p.kind==="Boots"||insulating(p)?6:p.group==="Layers"?4:0
}
const traits=(p:Piece)=>["item:"+p.id,"color:"+p.color,"cut:"+p.kind,"shape:"+p.group+p.fit,"print:"+p.pattern]
const colorPairs=(ps:Piece[])=>ps.flatMap((p,i)=>ps.slice(i+1).map(q=>[p.color,q.color].sort().join("/")))
export function learn(stock:Piece[],data:ClosetData,section:Section){
  const points=new Map<string,number>(),exact=new Map<string,number>()
  const byId=new Map(stock.map(p=>[p.id,p]))
  const inc=(k:string,n:number)=>points.set(k,(points.get(k)??0)+n)
  function observe(ids:string[],strength:number){
    const ps=ids.map(i=>byId.get(i)).filter((p):p is Piece=>!!p)
    if(ps.length!==ids.length)return
    const key=signature(ids)
    exact.set(key,(exact.get(key)??0)+strength)
    for(const p of ps)traits(p).forEach((k,i)=>inc(k,strength*[1.3,.46,.8,.5,.15][i]))
    colorPairs(ps).forEach(k=>inc(k,strength*.32))
  }
  const votes=data.votes.filter(v=>v.section===section)
  const penalty=reasonPenalty(votes,byId)
  for(const v of votes)if(v.like||!v.reason)observe(v.ids,v.like?1:-1)
  for(const e of data.calendar)if(e.worn&&e.rating&&e.day<=dayKey()){
    const {comfort,confidence,appearance}=e.rating
    observe(e.ids,(comfort+confidence+appearance-9)/4.5)
  }
  const weight=(key:string)=>clamp(points.get(key)??0,2)
  return {points,bias:(p:Piece)=>clamp(traits(p).reduce((n,k)=>n+weight(k),0),5),
    pair:(ps:Piece[])=>clamp(colorPairs(ps).reduce((n,k)=>n+weight(k),0),4)+clamp((exact.get(signature(ps.map(p=>p.id)))??0)*7,13)-penalty(ps)}
}
export function preferences(stock:Piece[],data:ClosetData,section:Section,mode:Mode,climate:Climate="Mild"):Preferences{
  const profile=learn(stock,data,section)
  const weights=new Map<string,number>()
  const today=dayKey(),days=confirmedDays(data.calendar,today)
  for(const p of stock){
    const {count,last}=usage(p,days)
    const ago=last?(Date.parse(today)-Date.parse(last))/86400000:Infinity
    const frequency=data.settings?.favorFresh===false&&mode!=="Rediscover"?0:mode==="Today"?ago<1?-10:ago<3?-6:ago<7?-2:0:
      mode==="Rediscover"?(count===0?11:clamp((ago-7)/4,6)-Math.min(count,10)):
      mode==="Top picks"?(ago<1?-3:ago<3?-1.5:0):0
    const climateScore=mode==="Today"||mode==="Pack a trip"?weatherFit(p,climate):0
    weights.set(p.id,frequency+climateScore+profile.bias(p))
  }
  const passed=new Set(data.votes.filter(v=>!v.like&&v.section===section).map(v=>signature(v.ids)))
  return {excluded:passed,favorites:data.favorites,styles:data.tastes[section],climate,
    bias:p=>weights.get(p.id)??profile.bias(p),pair:ps=>profile.pair(ps)+
      ((mode==="Today"||mode==="Pack a trip")&&climate==="Cold"&&!ps.some(p=>p.group==="Layers"||warm.has(p.kind))?-9:0)}
}
export function neglected(items:Piece[],data:Personal){
  const days=confirmedDays(data.calendar)
  return items.filter(p=>availableForMatching(p)).map(p=>({p,...usage(p,days)}))
    .sort((a,b)=>a.count-b.count||(a.last??"").localeCompare(b.last??""))
}
export function brandHistory(items:Piece[],key:SizeKey){
  if(!brandKey(key.brand))return []
  const relevant=items.filter(p=>!p.sample&&p.fitNote&&p.size&&sectionOf(p)===sectionOf(key)&&p.kind===key.kind&&brandKey(p.brand)===brandKey(key.brand))
  return [...new Set(relevant.map(p=>sizeLabel(p.size)))].map(size=>{
    const same=relevant.filter(p=>sizeLabel(p.size)===size)
    const count=(v:Piece["fitNote"])=>same.filter(p=>p.fitNote===v).length
    return {size,good:count("Just right"),small:count("Tight"),large:count("Loose")}
  }).sort((a,b)=>(b.good-b.small-b.large)-(a.good-a.small-a.large)||b.good-a.good)
}

const basics:Record<Section,[string,Color][]> = {
  Men:[["Oxford shirt","White"],["T-shirt","Black"],["Camp shirt","Olive"],["Polo shirt","Cream"],["Dress shirt","Light blue"],["Athletic top","Navy"],["Batik shirt","Brown"],
    ["Jeans","Blue"],["Chinos","Beige"],["Dress trousers","Navy"],["Shorts","Beige"],["Athletic shorts","Black"],["Linen trousers","Cream"],
    ["Loafers","Brown"],["Sneakers","White"],["Dress shoes","Black"],["Running shoes","Gray"],["Blazer","Navy"],["Denim jacket","Blue"],["Windbreaker","Black"],["Watch","Brown"],["Belt","Black"],["Cap","Navy"]],
  Women:[["Blouse","White"],["Knit top","Cream"],["T-shirt","Black"],["Athletic top","Gray"],["Oxford shirt","Light blue"],
    ["Jeans","Blue"],["Wide-leg trousers","Beige"],["Dress trousers","Black"],["Midi skirt","Navy"],["Satin skirt","Black"],["Leggings","Black"],["Midi dress","Black"],["Sundress","Cream"],["Jumpsuit","Navy"],
    ["Heels","Black"],["Ballet flats","Tan"],["Sneakers","White"],["Running shoes","Gray"],["Cardigan","Cream"],["Blazer","Black"],["Denim jacket","Blue"],["Handbag","Brown"],["Jewelry","Silver"],["Sunglasses","Black"]]
}
export function gaps(pool:Piece[],section:Section,prefs:Preferences,focus:Focus=all){
  const stock=pool
  return basics[section].filter(([kind,color])=>!stock.some(p=>p.kind===kind&&p.color===color)).map(([kind,color])=>{
    const item:Piece={id:"proposed",name:color+" "+kind.toLowerCase(),kind,section,group:groupOf(kind),fit:"Regular",pattern:"Solid",color}
    const result=rank([...stock,item],focus,item.id,[],0,prefs)
    return {item,count:result.total,partners:result.partners.length,best:result.looks[0]}
  }).filter(g=>g.count>0).sort((a,b)=>b.count-a.count||b.partners-a.partners||b.best.score-a.best.score)
}

type Pack={days:Look[];ids:Set<string>;used:Set<string>;merit:number;repeats:number}
const cost=(v:Pack)=>v.repeats*10000+v.ids.size*500-v.merit
// Keep several competing small capsules. Prioritize distinct looks, then fewer pieces and better matches.
export function pack(stock:Piece[],goals:Focus[],prefs:Preferences,saved:Saved[]){
  const options=new Map<Focus,Look[]>()
  for(const goal of new Set(goals)){
    const result=rank(stock,goal,[],saved,0,{...prefs,collect:true})
    let pool=result.options??[]
    // Keep weather and taste relevant even when minimizing luggage.
    if(pool.length){
      const fitness=(l:Look)=>l.score+(prefs.pair?.(l.pieces)??0)+l.pieces.reduce((n,p)=>n+(prefs.bias?.(p)??0)*.76,0)
      const best=Math.max(...pool.map(fitness))
      const withinRange=pool.filter(l=>fitness(l)>=best-14)
      // A few strong votes can put one outfit far above the rest. Every
      // option already passed the 77-point style threshold, so expand the
      // pool to cover the trip before considering any repeats.
      pool=[...new Set([...withinRange,...pool.slice(0,Math.max(12,goals.length*2))])]
    }
    options.set(goal,pool.slice(0,80))
  }
  const missing=[...options].filter(([,v])=>!v.length).map(([goal])=>goal)
  if(missing.length||!goals.length)return {missing,days:[],pieces:[],repeats:0}
  let frontier:Pack[]=[{days:[],ids:new Set(),used:new Set(),merit:0,repeats:0}]
  for(const goal of goals){
    const next:Pack[]=[]
    for(const state of frontier)for(const [i,look] of options.get(goal)!.entries()){
      const key=signature(look.ids)
      const ids=new Set([...state.ids,...look.ids])
      next.push({days:[...state.days,look],ids,used:new Set([...state.used,key]),repeats:state.repeats+Number(state.used.has(key)),
        merit:state.merit+16-i/5-(state.days.at(-1)?.ids[0]===look.ids[0]?6:0)})
    }
    const seen=new Set<string>()
    frontier=[]
    for(const choice of next.sort((a,b)=>cost(a)-cost(b))){
      const key=signature([...choice.ids])+"|"+choice.days.at(-1)?.ids[0]
      if(seen.has(key))continue
      seen.add(key)
      frontier.push(choice)
      if(frontier.length===36)break
    }
  }
  const {days,ids,repeats}=frontier[0]
  return {missing,days,repeats,pieces:stock.filter(p=>ids.has(p.id))}
}
export function tripDate(day:string,n:number){
  const date=new Date(day+"T12:00:00")
  date.setDate(date.getDate()+n)
  return dayKey(date)
}
