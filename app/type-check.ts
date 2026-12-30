import type {Piece,Color} from "./catalog"
import {personalMatches} from "./personal-types"
import {identify,type TypeHint} from "./identify"
import {duplicate,similarPhoto,type Quality} from "./photo-review"

export type Trial={quality?:Quality;color:Color}
export type Comparison={without?:{kind:string;hint:TypeHint}[];catalog:TypeHint;personal:TypeHint;repeated:boolean;known:boolean}
export function compareTest(photo:Trial,wardrobe:Piece[],earlier:Trial[],sessionKeys:string[]=[]):Comparison{
  const key=photo.quality?.key
  const known=!!duplicate(key,wardrobe)
  const repeated=sessionKeys.some(k=>similarPhoto(k,key))||earlier.some(p=>similarPhoto(key,p.quality?.key))
  // Give the classifier neither the filename nor the expected answer.
  // Exclude any matching photo, even when the label was supplied manually.
  const heldOut=wardrobe.filter(p=>p.typeExample&&!p.sample&&!similarPhoto(key,p.imageKey))
  const catalog=identify(photo,""),personal=identify(photo,"",heldOut)
  // Only the two nearest personal types participate in the first-choice
  // tie check. Replay without each of them while we still have the trial.
  // Keep just the predictions. Never feed the supplied label into identify.
  const closest=known||repeated?[]:personalMatches(photo.quality,heldOut).slice(0,2)
  const without=closest.map(({kind})=>({kind,hint:identify(photo,"",heldOut.filter(p=>p.kind!==kind))}))
  return {known,repeated,catalog,personal,without}
}
export function scoreTrials(rows:Comparison[],expected:string){
  const usable=rows.filter(r=>!r.repeated&&!r.known)
  const count=(fn:(r:Comparison)=>boolean)=>usable.filter(fn).length
  return {
    total:usable.length,
    catalog:count(r=>r.catalog.kind===expected),
    personal:count(r=>r.personal.kind===expected),
    offered:count(r=>r.personal.kind===expected||r.personal.alternates.includes(expected)),
    review:count(r=>!r.personal.kind)
  }
}

// No pixels, file names or object URLs need to be retained across tests.
// The small image key is only used to reject repeats within this session.
export type ScoredPhoto={key:string;expected:string;comparison:Comparison}
export function addTrials(previous:ScoredPhoto[],incoming:ScoredPhoto[]){
  const accepted=[...previous]
  for(const r of incoming){
    if(!r.expected||r.key.length!==257||r.comparison.known||r.comparison.repeated||accepted.some(p=>similarPhoto(p.key,r.key)))continue
    accepted.push(r)
  }
  return accepted
}
export function sessionReport(rows:ScoredPhoto[]){
  const byType=new Map<string,Comparison[]>()
  for(const row of rows){
    if(!byType.has(row.expected))byType.set(row.expected,[])
    byType.get(row.expected)!.push(row.comparison)
  }
  const groups=[...byType].map(([expected,tests])=>{
    const stats=scoreTrials(tests,expected)
    const competing=new Map<string,number>()
    for(const r of tests){
      const name=r.personal.kind
      if(!r.known&&!r.repeated&&name&&name!==expected)competing.set(name,(competing.get(name)??0)+1)
    }
    const errors=[...competing].sort(([a,n],[b,m])=>m-n||a.localeCompare(b))
    return {expected,...stats,wrong:stats.total-stats.personal-stats.review,errors}
  }).filter(g=>g.total).sort((a,b)=>b.wrong-a.wrong||b.review-a.review||a.expected.localeCompare(b.expected))
  const sum=(key:"total"|"catalog"|"personal"|"review"|"offered"|"wrong")=>groups.reduce((n,g)=>n+g[key],0)
  return {groups,total:sum("total"),catalog:sum("catalog"),personal:sum("personal"),review:sum("review"),offered:sum("offered"),wrong:sum("wrong")}
}


export type Judged=Pick<ScoredPhoto,"comparison"|"expected">
export function impactReport(rows:Judged[]){
  const tests=rows.filter(({comparison:c})=>!c.repeated&&!c.known)
  const count=(fn:(hint:TypeHint,expected:string)=>boolean)=>tests.filter(t=>fn(t.comparison.personal,t.expected)).length
  const exact=count((p,k)=>p.kind===k)
  const helped=tests.filter(({comparison:c,expected:k})=>c.catalog.kind!==k&&c.personal.kind===k).length
  const lost=tests.filter(({comparison:c,expected:k})=>c.catalog.kind===k&&c.personal.kind!==k).length
  const confirm=count(p=>!!p.review)
  const missing=count(p=>!p.kind)
  const groups=new Map<string,{kind:string;regained:number;lost:number;correct:number;confirm:number;missing:number}>()
  for(const {expected,comparison:c} of tests)for(const {kind,hint} of c.without??[]){
    const row=groups.get(kind)??{kind,regained:0,lost:0,correct:exact,confirm,missing}
    const before=c.personal.kind===expected,after=hint.kind===expected
    row.correct+=Number(after)-Number(before)
    row.regained+=Number(!before&&after)
    row.lost+=Number(before&&!after)
    row.confirm+=Number(!!hint.review)-Number(!!c.personal.review)
    row.missing+=Number(!hint.kind)-Number(!c.personal.kind)
    groups.set(kind,row)
  }
  const variants=[...groups.values()].sort((a,b)=>b.correct-a.correct||b.regained-a.regained||a.kind.localeCompare(b.kind))
  return {total:tests.length,helped,lost,exact,confirm,missing,variants}
}
