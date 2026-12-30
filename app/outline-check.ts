import type {Piece} from "./catalog"
import {ambiguityGap,exampleDistance,markedExample,shape,shapeDistance} from "./personal-types"
import {similarPhoto} from "./photo-review"

export const checkLimit=256
type Outline=NonNullable<ReturnType<typeof shape>>
type Example={kind:string;key:string;outline:Outline}
type Row={kind:string;selected:number;distinct:number;tested:number;matches:number;uncertain:number;other:number;rival?:string}

// Hold out one outline per test. This checks the user's own examples,
// without guessing missing aspect ratios or feeding the catalog a label.
// Work is bounded even if a wardrobe contains thousands of examples.
export function auditExamples(items:Piece[]){
  const groups=new Map<string,Piece[]>()
  let selected=0
  for(const item of items){
    if(!markedExample(item))continue
    if(!groups.has(item.kind))groups.set(item.kind,[])
    groups.get(item.kind)!.push(item)
    selected++
  }
  const distinct:Example[]=[],counts=new Map<string,number>()
  let included=0,repeats=0
  const buckets=[...groups.values()].sort((a,b)=>a[0].kind.localeCompare(b[0].kind))
  // Prioritize breadth over taking every T-shirt before a single pair of shoes.
  for(let i=0;included<Math.min(checkLimit,selected);i++){
    for(const group of buckets){
      if(included>=checkLimit)break
      const p=group[i]
      if(!p)continue
      included++
      const outline=shape(p.imageKey)!,key=p.imageKey!
      const copy=distinct.some(e=>e.kind===p.kind&&(shapeDistance(outline,e.outline)<ambiguityGap||similarPhoto(key,e.key)))
      if(copy){repeats++;continue}
      distinct.push({kind:p.kind,key,outline})
      counts.set(p.kind,(counts.get(p.kind)??0)+1)
    }
  }
  const rows:Row[]=buckets.map(bucket=>{
    const kind=bucket[0].kind,n=counts.get(kind)??0
    const row:Row={kind,selected:bucket.length,distinct:n,tested:0,matches:0,uncertain:0,other:0}
    if(n<2)return row
    const rivals=new Map<string,number>()
    for(const sample of distinct){
      if(sample.kind!==kind)continue
      const nearest=new Map<string,number>()
      for(const e of distinct){
        if(e===sample)continue
        const d=shapeDistance(sample.outline,e.outline)
        if(d<=exampleDistance)nearest.set(e.kind,Math.min(nearest.get(e.kind)??Infinity,d))
      }
      row.tested++
      const [a,b]=[...nearest].sort((x,y)=>x[1]-y[1])
      if(!a||b&&b[1]-a[1]<ambiguityGap)row.uncertain++
      else if(a[0]===kind)row.matches++
      else row.other++
      const rival=a?.[0]===kind?b?.[0]:a?.[0]
      if(rival&&a&&(a[0]!==kind||b&&b[1]-a[1]<ambiguityGap))rivals.set(rival,(rivals.get(rival)??0)+1)
    }
    row.rival=[...rivals].sort((x,y)=>y[1]-x[1])[0]?.[0]
    return row
  })
  const rank=(r:Row)=>r.other?0:r.uncertain?1:!r.tested?2:3
  rows.sort((a,b)=>rank(a)-rank(b)||b.other-a.other||b.uncertain-a.uncertain||a.kind.localeCompare(b.kind))
  const sum=(key:"tested"|"matches"|"uncertain"|"other")=>rows.reduce((total,r)=>total+r[key],0)
  return {selected,included,limited:included<selected,repeats,rows,tested:sum("tested"),matches:sum("matches"),
    uncertain:sum("uncertain"),other:sum("other")}
}
