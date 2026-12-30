import {handwear,socks,headwear,eyewear} from "./extra-types"
import {gloveShell} from "./knitwear"
import {accessoryFit} from "./accessory-size"
import {palette,type Piece} from "./catalog"
import type {Profile,Styling} from "./closet"
import type {Surface,Ring} from "./turn"

type Context={
  items:Piece[];styling:Styling;profile:Profile;detailed:boolean
  wrist:number;shoulder:number;waist:number;hip:number;seatD:number;waistD:number
  add:(tone:string,rows:Ring[],opt?:Partial<Surface>)=>void
  width:(y:number)=>number
  depth:(x:number,y:number,layer?:boolean,back?:boolean)=>number
}
const sides=[-1,1]
const tone=(c:string,f:number)=>"#"+c.slice(1).match(/../g)!.map(v=>Math.min(255,Math.round(f*parseInt(v,16))).toString(16).padStart(2,"0")).join("")
const brass="#cfaf79",metal="#acaeb4",shine="#eee9e1",black="#22232a"

// Use the same bind coordinates as the body. Small details get their own
// materials, so a front print cannot paint over a lens or watch dial.
export function accessories(ctx:Context){
  const {items,add,depth,profile,styling,detailed,wrist:r,shoulder:a,hip,seatD}=ctx
  const skull=1+(profile.portrait?.width??0)*.007
  const wide=items.some(p=>p.kind==="Hijab")
  const wrist=styling.watch==="right"?-1:1
  const watchOn=items.some(p=>p.kind==="Watch")
  const braceletSide=watchOn?-wrist:-1
  const occupied=[...(watchOn?[wrist]:[]),...(items.some(p=>p.kind==="Other accessory")?[braceletSide]:[])]
  for(const q of items.filter(t=>t.group==="Accessories")){
    const k=q.kind,c=palette[q.color],dark=tone(c,.62),light=tone(c,1.23)
    if(socks(k))continue // Formed over the calf and foot in turn.ts
    if(handwear(k)){gloveShell(q,r,add,occupied);continue}
    const joint:Surface["joint"]=headwear(k)||eyewear(k)?"head":k==="Handbag"?"carry":["Watch","Other accessory"].includes(k)?"arm":"torso"
    const cloth={texture:q.id,material:k,pattern:q.pattern}
    const scale=accessoryFit(k,q.garment)?.factor??1
    const carryX=-Math.max(r+11,hip+23),pouchX=Math.min(ctx.waist+10,r-26)
    const fall=(y:number,anchor:number)=>anchor+(y-anchor)*scale
    function resize(row:Ring):Ring{
      const [y,x,z,w,d]=row
      if(headwear(k)&&k!=="Hijab")return [y,x*scale,z*scale,w*scale,d*scale]
      switch(k){
        case "Eyeglasses":case "Sunglasses":return [y,x*scale,z,w*scale,d]
        case "Belt":return [fall(y,266),x,z,w,d]
        case "Other accessory":return [fall(y,317),x,z,w,d]
        case "Watch":{
          // Keep the band anchored and resize the dial and hands together.
          if(z<14)return row
          const pivot=wrist*r
          return [fall(y,317),pivot+(x-pivot)*scale,z,w*scale,d]
        }
        case "Handbag":{
          // Blend across the handle. The grip stays at the palm in all poses.
          const gain=1+(scale-1)*Math.min(1,Math.max(0,(y-346)/24))
          return [y,carryX+(x-carryX)*gain,z,y>=369?w*scale:w,d]
        }
        case "Bag":{
          const gain=1+(scale-1)*Math.min(1,Math.max(0,(y-248)/12))
          return [y,pouchX+(x-pouchX)*gain,z,y>=258&&w>10?w*scale:w,d]
        }
        case "Hijab":return [y<=133?y:fall(y,133),x,z,w,d]
        default:return row
      }
    }
    function part(color:string,rows:Ring[],opt:Partial<Surface>={}){
      add(color,scale===1?rows:rows.map(resize),{joint,accessoryId:q.id,...opt})
    }
    function bead(color:string,x:number,y:number,z:number,w:number,h:number,d:number,opt:Partial<Surface>={}){
      const steps=detailed&&w>8?10:6
      part(color,Array.from({length:steps+1},(_,i):Ring=>{
        const t=i*Math.PI/steps,f=Math.max(.025,Math.sin(t))
        return [y-h*Math.cos(t),x,z,w*f,d*f]
      }),opt)
    }
    if(k==="Eyeglasses"){
      const z=profile.portrait?38:detailed?35:33,span=skull*(wide?1.09:1)
      for(const side of sides){
        const x=side*14*span
        // Open rims leave the eyes visible. Each half is bowed at the sides.
        for(const half of sides){
          const rows:Ring[]=[]
          for(let i=0;i<=12;i++){
            const t=Math.PI*i/12
            rows.push([65.4-10.1*Math.cos(t),x+half*11.8*span*Math.sin(t),z+.85*Math.sin(t),1.23,1.65])
          }
          part(c,rows,cloth)
        }
        part(c,[[59.8,side*26*span,19,1.3,18],[62.2,side*26.7*span,18,1.45,20],[65,side*27*span,1,1.2,5]])
        bead(light,x-side*8,58,z+1,1.6,1.3,1)
      }
      bead(c,0,62,z+1.3,4.2,1.25,1.6)
    }else if(k==="Sunglasses"){
      const z=profile.portrait?38:detailed?35:33,span=skull*(wide?1.09:1)
      for(const side of sides){
        const x=side*14*span
        part(c,[[57.5,x,z-1,9*span,1.4],[58.5,x,z-1,13.8*span,2.8],[62,x,z,13*span,3],[70,x,z,10.7*span,2.9],[73,x,z,6*span,2.5],[73.8,x,z,2,1.2]],cloth)
        part("#323138",[[59.5,x,z+2.5,8.8*span,.7],[61,x,z+2.5,10.6*span,1.3],[68,x,z+2.5,9*span,1.1],[71.5,x,z+2.5,5.7*span,.8],[72,x,z+2.5,2,.4]])
        if(detailed){
          part("#717079",[[60,x-3,z+3.9,2.1,.27],[65,x-6,z+3.9,1.1,.2]])
          bead(brass,x+side*11,60,z+1.1,.98,.8,.6)
        }
        part(c,[[59,side*27*span,17,1.4,19],[62,side*27*span,17,1.9,19],[66,side*27*span,0,1.2,4]])
      }
      bead(c,0,61,z+1,5,1.7,2.3)
    }else if(k==="Beanie"){
      part(c,[[5,0,-7,3,3],[8,0,-6,15,18],[14,0,-4,24,28],[24,0,-4,31*skull,35],[39,0,-3,35*skull,40],[51,0,-3,35*skull,40]],{...cloth,finish:"rib"})
      part(dark,[[35,0,-3,36*skull,41],[38,0,-3,36*skull,41]])
      part(c,[[36,0,-3,35*skull,40],[38,0,-3,37*skull,42],[50,0,-3,37*skull,42],[53,0,-3,35*skull,40]],{finish:"rib"})
    }else if(k==="Bucket hat"){
      part(c,[[11,0,-4,1,1],[11.8,0,-4,29*skull,32],[14,0,-4,31*skull,34],[39,0,-4,35*skull,40],[43,0,-4,36*skull,41]],{...cloth,finish:"woven"})
      part(dark,[[36,0,-4,35.7*skull,40.6],[40,0,-4,36.2*skull,41.3]])
      part(c,[[40,0,-4,36*skull,41],[45,0,-3,42*skull,46],[54,0,-3,53*skull,55],[55,0,-3,52*skull,54]],{finish:"woven"})
      for(const j of [0,1,2])part(dark,[[49+j*2,0,-3,(47.6+j*2.45)*skull,50.7+j*2],[49.55+j*2,0,-3,(48+j*2.45)*skull,51.1+j*2]])
    }else if(k==="Beret"||k==="Flat cap"){
      const beret=k==="Beret",x=beret?-6:0
      part(dark,[[39,0,-3,34*skull,40],[49,0,-3,34.6*skull,40]])
      part(c,[[12,x,-6,4,5],[15,x,-9,24*skull,29],[23,x,-8,36*skull,36],[33,x,beret?-5:2,39*skull,beret?40:46],[41,x*.5,beret?-4:4,37*skull,beret?41:47],[45,0,-3,34*skull,40]],{...cloth,finish:beret?"cap":"woven"})
      if(beret)bead(c,x,11,-6,2,5,2)
      else part(dark,[[43,0,31,31*skull,14],[46,0,36,31*skull,21],[49,0,43,26*skull,16]],{finish:"visor"})
    }else if(k==="Peci"){
      part(c,[[8,0,-3,1,1],[8.7,0,-3,32*skull,36],[10,0,-3,33*skull,37],[45,0,-3,35*skull,40],[48,0,-3,35*skull,40]],{...cloth,finish:"woven"})
      part(light,[[10,0,-3,33.35*skull,37.45],[11.5,0,-3,33.5*skull,37.7]])
      part(dark,[[44,0,-3,35.6*skull,40.6],[48,0,-3,35.7*skull,40.8]])
    }else if(k==="Headband"||k==="Visor"){
      const visor=k==="Visor"
      part(c,[[36,0,-4,35*skull,41],[39,0,-4,36*skull,42],[50,0,-4,36*skull,42],[53,0,-4,35*skull,41]],{...cloth,finish:"woven"})
      part(dark,[[50,0,-4,36.1*skull,42.15],[51.4,0,-4,36*skull,42]])
      if(visor)part(c,[[45,0,27,30*skull,13],[48,0,40,34*skull,25],[50,0,46,31*skull,24],[51,0,49,30*skull,21]],{finish:"visor"})
    }else if(k==="Snapback"||k==="Trucker cap"){
      const reverse=k==="Snapback",dir=reverse?-1:1
      const rows:Ring[]=[[10,0,-4,2,3],[12,0,-4,18,21],[19,0,-4,28*skull,31],[32,0,-4,34*skull,39],[48,0,-4,35*skull,40]]
      if(reverse){
        part(c,rows,{...cloth,finish:"cap",cut:(x,y,z)=>z>12&&x*x+(y-46)**2<137})
        part(c,[[43,0,34,16,2.3],[48,0,34,16,2.3]])
        for(let i=-2;i<=2;i++)bead(dark,i*4.2,45.5,36,1,1.1,.9)
      }else{
        part("#eee9d9",rows,{...cloth,finish:"woven",cut:(_x,_y,z)=>z<6})
        part(c,rows,{finish:"rib",cut:(_x,_y,z)=>z>8})
      }
      bead(c,0,10,-4,4,2.3,4)
      part(c,[[44,0,dir*32-3,33*skull,12],[46,0,dir*42-3,34*skull,23],[49,0,dir*45-3,32*skull,23]],{finish:reverse?undefined:"visor"})
      part(dark,[[48,0,dir*45-3,32.3*skull,23.6],[50,0,dir*45-3,31*skull,23]])
    }else if(k==="Cap"||k==="Hat"){
      const sun=k==="Hat",w=35*skull
      part(c,[[11,0,-3,12,14],[14,0,-3,23,25],[21,0,-4,29*skull,34],[32,0,-4,w-1,39],[43,0,-4,w,40],[48,0,-4,w,40]],{...cloth,finish:sun?"woven":"cap"})
      part(sun?"#3e2a21":dark,[[sun?35:45,0,-4,w+.4,40.7],[48,0,-4,w+1,41]])
      if(sun){
        part(c,[[46,0,-3,w+1,42],[48,0,-3,53,57],[52,0,-3,66,69],[54,0,-3,66,69],[55,0,-3,64,67]],{finish:"woven"})
        part(dark,[[53,0,-3,66.2,69.4],[54.2,0,-3,66.2,69.4]])
      }else{
        bead(c,0,10,-3,4,2.4,4)
        part(c,[[44,0,31,27*skull,12],[46.5,0,39,33*skull,20],[49,0,43,32*skull,24],[50,0,45,29*skull,22]],{finish:"visor"})
        part(dark,[[49,0,44,32*skull,23.6],[50.8,0,46,29*skull,21]],{finish:"visor"})
      }
    }else if(k==="Hijab"){
      const w=37*skull
      const opening=(x:number,y:number,z:number)=>z>0&&(x/(25.8*skull))**2+((y-68)/38)**2<1
      const lower=Math.max(55,depth(0,168)+9,-depth(0,168,true,true)+9)
      const rows:Ring[]=[[13,0,-2,7,8],[16,0,-2,19,24],[23,0,-3,29*skull,34],[37,0,-2,w,42],
        [61,0,-1,w+1,43],[80,0,-2,w,41],[96,0,-1,w-2,37],[108,0,-2,w,36],[121,-1,-1,44,38],
        [133,-1,0,Math.max(52,a-8),44],[146,-1,0,Math.max(55,a-3),Math.max(50,depth(0,146)+9)],
        [159,-2,0,Math.max(56,a-5),lower],[171,-3,0,Math.max(54,a-7),lower+1],[182,-5,0,51,lower+1],[194,-8,0,44,lower+1]]
      part(c,rows,{...cloth,construction:"wrap",cut:(x,y,z)=>opening(x,y,z)||
        y>fall(190,133)-(x+7)**2*.016-(z<0?10:0),finish:"wrap"})
      // Inner trim follows the same oval around the face.
      part(dark,rows.slice(2,10).map(([y,x,z,u,v]):Ring=>[y,x,z,u-1,v-1.5]),{
        cut:(x,y,z)=>z<=0||(x/(24*skull))**2+((y-68)/36)**2<1||Math.abs(x)>30||y<26||y>112})
    }else if(k==="Belt"){
      const w=ctx.waist+3,d=ctx.waistD+4
      part(c,[[258,0,0,w,d],[260,0,0,w+.5,d+.5],[272,0,0,w+1,d+1],[274,0,0,w+1,d+.9]],cloth)
      for(const y of [259,273])part(dark,[[y-.6,0,0,w+1.4,d+1.5],[y+.6,0,0,w+1.4,d+1.5]])
      for(const sign of sides){
        part(metal,[[259,sign*9,d+1,1.4,2],[274,sign*9,d+1,1.4,2]])
        part(shine,[[265.2+sign*6.9,0,d+2,10,1.5],[267.3+sign*6.9,0,d+2,10,1.5]])
      }
      bead(metal,4,266,d+2,6,.9,1.7)
      part(dark,[[259,-18,d-1,2.2,2.7],[273,-18,d-1,2.2,2.7]])
    }else if(k==="Scarf"){
      const z=wide?12:0
      const cuff=Math.max(47,depth(0,142)+6)+z
      part(c,[[101,0,0,26+z,24+z],[108,0,0,38+z,33+z],[122,0,0,41+z,39+z],[136,0,1,38+z,cuff],[145,-2,2,28+z,cuff],[150,-3,2,20,cuff-3]],{...cloth,finish:"wrap"})
      for(const side of sides){
        const end=fall(side===1?206:228,127)
        const tail:Ring[]=[]
        for(let y=127;y<=end;y+=6){
          const x=side*(17+(y-127)*.09)+1.8*Math.sin(.056*y)+(side===1?-2:0)
          const d=Math.max(depth(x,y)+7+z,cuff-6-Math.max(0,y-148)*.18)
          tail.push([y,x,d,12+1.4*Math.sin(y*.18),5])
        }
        part(c,tail,{...cloth,finish:"fringe"})
        const [y,x,d]=tail.at(-1)!
        part(dark,[[y-2,x,d,12.4,5.5],[y,x,d,12.4,5.5]])
        if(detailed)for(let j=-2;j<=2;j++){
          part(c,[[y-1,x+j*4.6,d,1.75,1.5],[y+8+2*Math.cos(j*2),x+j*5.3,d+1,1.15,1.4]])
        }
      }
    }else if(k==="Tie"){
      // A tie lives under the jacket and over the shirt. Include the knot
      // and bend the blade at every change in the chest and waist slope.
      const path=(y:number)=>depth(0,y,false)+3
      const blade:Ring[]=[146,153,164,184,203,222,241,253].map((at,i)=>{
        const y=fall(at,146)
        return [y,0,path(y),[6,5,6,7.7,9,10.5,11,.5][i],2.7]
      })
      part(c,blade,{...cloth,finish:"tie"})
      part(dark,[[132,0,path(132)+.7,10,4],[143,0,path(143)+1,7,4],[148,0,path(148),5.8,3]])
      part(light,[[132,0,path(132)+3,9,3],[141,0,path(141)+3,6,3],[146,0,path(146)+2,5,3]],cloth)
      for(const side of sides)part(c,[[120,19*side,7,2,4],[126,15*side,21,3,4],[134,side*7,path(134)-2,3,4]])
    }else if(k==="Jewelry"){
      for(const side of sides){
        const chain:Ring[]=[]
        for(const at of [114,119,125,135,146,158,167]){
          const y=at<=125?at:fall(at,125)
          const x=side*(at<125?18+.4*(at-114):22*(167-at)/42)
          chain.push([y,x,y===114?6:y===119?16:depth(x,y,false)+3,1.25,1.7])
        }
        part(c,chain,cloth)
      }
      const end=fall(167,125),z=depth(0,end+4,false)+4
      bead(metal,0,end,z,2.3,3,2)
      part(dark,[[end+1,0,z,1.2,1],[end+8,0,z,6,3],[end+12,0,z,5,2.9],[end+15,0,z,1,1]])
      part(c,[[end+2,0,z+1.5,1,1],[end+9,0,z+2,4.8,2.6],[end+12,0,z+2,3.8,2],[end+14,0,z+1,1,.7]],cloth)
      bead(shine,-1,end+9,z+4,2.1,2.8,1)
    }else if(k==="Bag"){
      // One continuous strap wraps from the front of the bag around
      // the shoulder and across the back, meeting the far top corner.
      const x=pouchX,z=Math.max(seatD+9,depth(x,283)+8)
      const sx=-a*.63,edge=ctx.width(253)+5
      for(const back of [false,true]){
        const strap:Ring[]=[[124,sx,0,5.7,8]]
        for(const y of [130,135,146,159,170,184,203,222,239,248]){
          const t=(y-125)/136
          const px=back?Math.min(ctx.width(y)-3,sx+(edge-sx)*t*1.01):sx+(x-17-sx)*t
          const d=depth(px,y,true,back)+(back?-4:4)
          strap.push([y,px,d,5.5,3.2])
        }
        if(back){
          // Turn the strap around the hip before it reaches the pouch.
          strap.push([253,edge-3,-16,5,7],[257,edge,0,5,10],[261,edge-2,z*.43,5,10],
            [264,(edge+x+20)/2,z*.79,5,9],[268,x+20,z,5,5])
        }else strap.push([256,x-17,z-3,5,4],[264,x-20,z,5,4])
        part(c,strap)
      }
      part(c,[[258,x,z,25,8],[263,x,z,32,12],[274,x,z,34,14],[309,x,z,34,15],[317,x,z,30,12],[320,x,z,23,10]],{...cloth,finish:"case"})
      part(dark,[[272,x,z+7,31,9],[275,x,z+7,31,10]])
      part(light,[[279,x,z+8,29,8],[285,x,z+8,31,11],[308,x,z+8,29,10],[313,x,z+8,22,7]],{finish:"case"})
      part(metal,[[274,x-19,z+15,1.9,2],[285,x-20,z+19,2.4,2]])
    }else if(k==="Handbag"){
      const x=carryX,z=seatD*.56+8
      const soft=/crescent|hobo|bulan|half.moon/i.test(q.name)
      for(const side of sides){
        part(dark,[[346,-r,10,3,3],[349,-r+side*9-3,13,3,3],[355,(x-r)/2+side*17,18,2.5,3],[363,x+side*21,z-4,2.5,3],[373,x+side*23,z,3,3]])
        bead(brass,x+side*23,373,z+5,3,5,2.8)
      }
      if(soft){
        part(c,[[369,x,z,25,5],[374,x,z,29,7],[392,x,z,35,12],[404,x,z,38,14],[420,x,z,34,13],[426,x,z,24,10],[430,x,z,13,6]],{...cloth,finish:"crescent"})
      }else{
        part(c,[[373,x,z,25,8],[379,x,z,31,10],[417,x,z,39,14],[425,x,z,37,14],[428,x,z,33,11]],{...cloth,finish:"case"})
        part(dark,[[377,x,z+6,28,6],[398,x,z+7,30,8],[403,x,z+7,18,7]],{finish:"case"})
        part(c,[[376,x,z+7,27,6],[397,x,z+8,29,8],[401,x,z+8,17,7]],{finish:"case"})
        part(brass,[[395,x,z+16,4,2],[407,x,z+16,4,2]])
        part(shine,[[400,x,z+17,4,2],[402,x,z+17,4,2]])
      }
    }else{
      const watch=k==="Watch",side=watch?wrist:braceletSide
      const x=side*r
      if(watch){
        part(c,[[310,x,6,11,12.5],[323,x,6,10.6,12]],cloth)
        bead(metal,x,317,17.8,10.4,10.4,3.7)
        bead("#efede4",x,317,20.3,8.5,8.5,2)
        part(black,[[311,x+4,22.4,1,.7],[318,x,22.5,.8,.7]])
        part(black,[[314,x-4,22.5,.8,.7],[318,x,22.6,1,.7]])
        bead(brass,x,317,23,1.4,1.4,.9)
      }else{
        part(c,[[314,x,6,11.6,12.3],[319,x,6,11.9,12],[322,x,6,10.9,11]],{...cloth,finish:"links"})
        if(detailed)for(let i=0;i<10;i++){
          const angle=i*Math.PI/5
          bead(i%2?light:c,x+11*Math.sin(angle),317+Math.sin(angle)*2,6+11.4*Math.cos(angle),2.6,3.3,2)
        }
      }
    }
  }
}
