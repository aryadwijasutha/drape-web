import {availableForMatching} from "./catalog"
import {colors,groups,type Piece,type Section,sectionOf} from "./catalog"
export function inventory(pieces:Piece[],section:Section|"Both",samples=false){
  const items=pieces.filter(p=>!!p.sample===samples&&(section==="Both"||sectionOf(p)===section))
  const categories=groups.map(group=>{
    const list=items.filter(p=>p.group===group)
    return {group,count:list.length,types:[...new Set(list.map(p=>p.kind))].length,first:list[0]}
  })
  const shades=colors.map(color=>({color,count:items.filter(p=>p.color===color).length}))
    .filter(v=>v.count).sort((a,b)=>b.count-a.count)
  const paused=items.filter(p=>p.unavailable&&!p.inLaundry).length
  return {items,count:items.length,ready:items.filter(availableForMatching).length,paused,categories,shades}
}
