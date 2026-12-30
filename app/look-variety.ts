import type {Piece} from "./catalog"
import {slot} from "./closet"

type Candidate={pieces:Piece[];score:number}
function sameCut(a:Piece,b:Piece){
  return a.kind===b.kind&&a.color===b.color&&a.fit===b.fit&&a.pattern===b.pattern
}
export function changes(next:Piece[],base:Piece[]){
  return next.filter(p=>!base.some(q=>slot(q)===slot(p)&&sameCut(p,q)))
}

// Count a dress-to-separates swap once. Hair, body and wardrobe IDs do
// not influence the distance between garments. A different physical copy
// with identical styling is a zero-distance match.
export function distance(a:Piece[],b:Piece[]){
  const diff=(p:Piece,q?:Piece)=>!q?1:
    Math.min(1,Number(p.kind!==q.kind)*.64+Number(p.color!==q.color)*.62+
      Number(p.pattern!==q.pattern)*.35+Number(p.fit!==q.fit)*.24)
  const value=(p:Piece)=>p.group==="Accessories"?.36:p.group==="Shoes"?1.3:p.group==="Layers"?1.5:p.group==="One-pieces"?3.5:2
  const side=(ps:Piece[],qs:Piece[])=>ps.reduce((sum,p)=>sum+value(p)*diff(p,qs.find(q=>slot(p)===slot(q))),0)
  return (side(a,b)+side(b,a))/2
}

export function varied<T extends Candidate>(options:T[],first:T){
  const picks=[first]
  // The input is ordered by personalized relevance. Keep the first look
  // intact, and trade a small score difference for visible variety.
  while(picks.length<3){
    let best:T|undefined,top=-Infinity
    const candidates=options.map((option,index)=>({option,index,delta:Math.min(...picks.map(p=>distance(p.pieces,option.pieces)))})).filter(c=>c.delta>0)
    if(!candidates.length)break
    const reference=candidates[0].option.score
    for(const {option,index,delta} of candidates){
      const gap=reference-option.score
      if(gap>3||option.score<options[0].score-13)continue
      const value=delta-.68*gap-index*.095
      if(value>top){best=option;top=value}
    }
    if(!best)break
    picks.push(best)
  }
  return picks
}

function description(p:Piece,others:Piece[]){
  const similar=others.filter(q=>q.kind===p.kind&&q.color===p.color)
  const cut=similar.some(q=>q.fit!==p.fit)?p.fit.toLowerCase()+" ":""
  const pattern=similar.some(q=>q.pattern!==p.pattern)?p.pattern.toLowerCase()+" ":""
  return p.color.toLowerCase()+" "+cut+pattern+p.kind.toLowerCase()
}

// Each alternate is compared against the same anchor even when the user
// switches between cards. Put the actual change first in tiny thumbnails.
export function cardPieces(pieces:Piece[],base:Piece[],keepers:string[]){
  const different=changes(pieces,base)
  return [...different,...pieces.filter(p=>!different.includes(p)&&!keepers.includes(p.id)),...pieces.filter(p=>!different.includes(p)&&keepers.includes(p.id))].slice(0,3)
}
export function changeText(next:Piece[],base:Piece[]){
  const added=changes(next,base)
  const removed=changes(base,next)
  if(!added.length)return removed.length?"Leave out the "+removed.map(p=>description(p,next)).join(" and ")+".":""
  const descriptionOf=(p:Piece)=>description(p,base)
  return "Try the "+added.slice(0,2).map(descriptionOf).join(" with the ")+"."
}
