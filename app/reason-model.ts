import {type Piece,typeScore} from "./catalog"
import {asLayer} from "./closet"
import type {PassReason,Vote} from "./personal"

const colors=(pieces:Piece[])=>{
  const clothes=pieces.filter(p=>p.group!=="Accessories"&&p.group!=="Shoes")
  const compared=clothes.length>1?clothes:pieces.filter(p=>p.group!=="Accessories")
  const use=compared.length>1?compared:pieces
  return use.flatMap((a,i)=>use.slice(i+1).map(b=>a.color<b.color?a.color+"/"+b.color:b.color+"/"+a.color))
}
const countPrints=(ps:Piece[])=>ps.filter(p=>p.pattern!=="Solid").length
const formality=(p:Piece)=>(typeScore(p,"Formal")+typeScore(p,"Office")-typeScore(p,"Casual")-typeScore(p,"Streetwear"))/2

export function applicableReasons(ps:Piece[],choices:readonly PassReason[],selected?:PassReason){
  return choices.filter(reason=>reason===selected||
    (reason==="Too many layers"?ps.some(p=>p.group==="Layers"):
     reason==="Too many patterns"?countPrints(ps)>0:true))
}

// Compile once per matching request. Reasons never change eligibility or
// penalise a garment on its own. Keep the effect bounded for small closets.
export function reasonPenalty(votes:Vote[],byId:Map<string,Piece>){
  const clashes=new Map<string,number>(),prints=new Map<number,number>()
  const dressier=new Map<string,number>()
  let layers=0
  const score=new Map<Piece,number>()
  for(const v of votes){
    if(!v.reason||v.like||v.reason==="Just this combination")continue
    const ps=v.ids.map(id=>byId.get(id)).filter((p):p is Piece=>!!p).map(p=>p.id===v.outerShirt?asLayer(p):p)
    if(ps.length!==v.ids.length)continue
    switch(v.reason){
      case "Colors clash":
        for(const key of new Set(colors(ps)))clashes.set(key,(clashes.get(key)??0)+1)
        break
      case "Too many patterns":{
        const n=countPrints(ps)
        if(n)prints.set(n,(prints.get(n)??0)+1)
        break
      }
      case "Too many layers":
        if(ps.some(p=>p.group==="Layers"))layers++
        break
      case "Too casual":
      case "Too formal":
        // A dress-code observation applies with at least one of the same
        // main pieces. Opposing preferences cancel on shared pieces.
        for(const p of ps)if(p.group!=="Accessories"){
          dressier.set(p.id,(dressier.get(p.id)??0)+(v.reason==="Too casual"?1:-1))
        }
    }
  }
  if(!clashes.size&&!prints.size&&!layers&&!dressier.size)return ()=>0
  return (pieces:Piece[])=>{
    let penalty=0
    if(layers&&pieces.some(p=>p.group==="Layers"))penalty+=Math.min(8,4+layers)
    if(clashes.size){
      let times=0
      for(const key of colors(pieces))times=Math.max(times,clashes.get(key)??0)
      if(times)penalty+=Math.min(8,4+times)
    }
    if(prints.size){
      const n=countPrints(pieces)
      let times=0
      for(const [threshold,count] of prints)if(n>=threshold)times+=count
      if(times)penalty+=Math.min(8,4+times)
    }
    if(dressier.size){
      let direction=0,sum=0,count=0
      for(const p of pieces)if(p.group!=="Accessories"){
        direction+=dressier.get(p.id)??0
        if(!score.has(p))score.set(p,formality(p))
        sum+=score.get(p)!
        count++
      }
      if(direction&&count)penalty+=Math.min(7,Math.max(0,3.5-Math.sign(direction)*sum*1.6/count))
    }
    return Math.min(10,penalty)
  }
}
