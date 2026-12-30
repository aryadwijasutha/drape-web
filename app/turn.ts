import {profileShape} from "./side-shape"
import {bustPanel,bustRise,frontOffset,type BustPanel} from "./bust"
import {sockShaft,cuffLevel} from "./knitwear"
import {headwear,socks,handwear} from "./extra-types"
import {belowCuff,enclose} from "./sleeve-fit"
import {clothResponse,hasYoke,type ClothResponse} from "./cloth-response"
import {neckLine,armOpening,layerGap} from "./top-pattern"
import {legSections} from "./trousers"
import {accessories} from "./accessories"
import {gradeRing,shoeFit} from "./shoe-size"
import {footwear} from "./footwear"
import {styledHair,facialHair,facial,tone} from "./groom"
import {renderFace,type Head} from "./face-surface"
import {clamp,dimensions,type Profile,type Styling} from "./closet"
import {palette,type Piece,type Section} from "./catalog"
import {clothing} from "./fit"
import {neckEdge,skirtPanels} from "./dress-pattern"

// Horizontal sections of the model, in the same coordinates as the SVG.
// Each ring describes height, lateral centre, depth centre and two radii.
export type Ring=[number,number,number,number,number]
// Every ring in either garment can change its slope. Sampling at the union
// of those heights keeps the outer shell outside the inner one between seams.
function atHeight(rings:Ring[],y:number):Ring|undefined{
  const i=rings.findIndex(row=>row[0]>=y)
  if(i<0||y<rings[0][0])return
  const b=rings[i]
  if(b[0]===y)return b
  const a=rings[i-1],t=(y-a[0])/(b[0]-a[0])
  return [y,0,a[2]+t*(b[2]-a[2]),a[3]+t*(b[3]-a[3]),a[4]+t*(b[4]-a[4])]
}
// Round off a sharp waist-to-hip corner without cutting the garment into
// the waistband underneath it. Samples are taken from the unmodified panel.
function fallFromWaist(shell:Ring[],pad:number){
  const strength=.56+.27*clamp(pad/15,0,1)
  return shell.map((row):Ring=>{
    const y=row[0]
    if(y<222||y>=295)return row
    const a=atHeight(shell,y-29)!,b=atHeight(shell,Math.min(y+29,shell.at(-1)![0]))!
    const k=(y-a[0])/(b[0]-a[0])
    const spread=(i:3|4)=>row[i]+clamp(a[i]+k*(b[i]-a[i])-row[i],0,9)*strength
    return [y,row[1],row[2],spread(3),spread(4)]
  })
}
function drape(outer:Ring[],inner:Ring[],ease:number){
  const levels=new Set(outer.map(r=>r[0]))
  for(const [y] of inner)if(y>outer[0][0]&&y<outer.at(-1)![0])levels.add(y)
  return [...levels].sort((a,b)=>a-b).map((y):Ring=>{
    const row=atHeight(outer,y)!,under=atHeight(inner,y)
    if(!under)return row
    // Allow for the seat sitting behind the torso's centre line.
    const growth=1+Math.abs(row[2]-under[2])/under[4]
    return [y,0,row[2],Math.max(row[3],under[3]*growth+ease),Math.max(row[4],under[4]*growth+ease)]
  })
}
export type Surface={
  bust?:BustPanel;
  response?:ClothResponse
  accessoryId?:string
  finish?:"rib"|"hood"|"wrap"|"case"|"cap"|"woven"|"tie"|"visor"|"links"|"crescent"|"fringe"
  covered?:number;
  sewn?:{compression:number;pad:number;pull:number;layer:boolean;closure:string;clasp:number;opening:number;collar:boolean;neckline:number;front:boolean;tuck:boolean;zip:boolean;one:boolean;cuff:number;rolled:boolean}
  inner?:"torso"|"leg"|"shorts";inseam?:number;construction?:string;material?:string
  joint?:'head'|'arm'|'leg'|'torso'|'carry';rings:Ring[];color:number[];texture?:string;pattern?:Piece["pattern"];cut?:(x:number,y:number,z:number)=>boolean;folds?:boolean;trousers?:number;waistband?:boolean;bodice?:boolean;one?:boolean;shoe?:boolean;neck?:boolean;fiber?:boolean;ear?:boolean;cheek?:boolean}
export type Texture=Pick<ImageData,"data"|"width"|"height">&{fabric?:string}
const rgb=(c:string)=>c.slice(1).match(/../g)!.map(v=>parseInt(v,16))
export function mannequin(p:Profile,section:Section,items:Piece[],styling:Styling,skin:string,hair:string,originalTone=skin,detailed=false){
  if(p.portrait){originalTone=p.portrait.tone;if(p.skin===p.portrait.skin)skin=originalTone}
  const s=dimensions(p,section==="Women",styling)
  const {wrist:r,hip:h,chest:b,waist:w,shoulder:a}=s
  const parts:Surface[]=[]
  let joint:Surface["joint"]="head"
  const add=(color:string,rings:Ring[],props:Partial<Surface>={})=>{
    parts.push({rings,joint,color:rgb(color),...props})
  }
  const oval=(c:string,x:number,y:number,z:number,rx:number,ry:number,rz:number,props:Partial<Surface>={})=>{
    const rings:Ring[]=Array.from({length:17},(_,k)=>{
      const t=Math.PI*k/16
      return [y-ry*Math.cos(t),x,z,Math.max(.1,rx*Math.sin(t)),Math.max(.1,rz*Math.sin(t))]
    })
    add(c,rings,props)
  }
  const get=(group:string)=>items.find(q=>q.group===group)
  const has=(kind:string)=>items.some(q=>q.kind===kind)
  const one=get("One-pieces"),top=one||get("Tops"),bottom=one||get("Bottoms"),coat=get("Layers"),shoes=get("Shoes")
  const sock=items.find(q=>socks(q.kind)),coveredHands=items.some(q=>handwear(q.kind)&&q.kind!=="Fingerless gloves")
  const upper=top&&clothing(top,s,items),lower=bottom&&clothing(bottom,s,items),over=coat&&clothing(coat,s,items)
  const cloth=(q:Piece,m?:ReturnType<typeof clothing>)=>({response:m?clothResponse(q,s,m):undefined,texture:q.id,material:q.kind,pattern:q.pattern,folds:true})
  const seams=({compression,pad,pull,layer,closure,clasp,opening,collar,neckline,front,tuck,zip,one,cuff,rolled}:ReturnType<typeof clothing>)=>detailed?{compression,pad,pull,layer,closure,clasp,opening,collar,neckline,front,tuck,zip,one,cuff,rolled}:undefined
  // Distribute volume through the profile as well as the front view.
  // Use the same depths for skin, clothing, belts and bag straps.
  const trunk=clamp((p.waist-.36*p.shoulders)*.23,-2.7,4.6)
  const chestD=b*(s.woman?.72:.63)+3+clamp((b-a+6)*.2,-2,3)
  const waistD=w*.61+6+trunk,seatD=h*.61+6+clamp(p.hips*.13,-1.3,2.1)
  const waistDepth=(m:ReturnType<typeof clothing>)=>Math.max(waistD+3+m.waistPad*.48,one?.kind==="Abaya"?Math.min(chestD,seatD)+m.pad*.69:0)
  const base="#e0ddd8"
  const armR=15+s.arm*.68
  const {long,wide}=shoeFit(shoes?.garment,p.measurements)
  const trainer=shoes&&detailed&&["Trainers","Sneakers","Running shoes","Canvas shoes"].includes(shoes.kind)?{id:shoes.id,kind:shoes.kind,long,wide,tone:rgb(palette[shoes.color])}:undefined
  const heeled=shoes?.kind==="Heels"||shoes?.kind==="Wedges"
  // The neck, chin and back of the skull overlap rather than sharing a pivot.
  add(skin,detailed?[[79,0,-3,14,15],[99,0,-3,s.woman?13:16,16],[109,0,-2,s.woman?13:16,17],[117,0,-2,s.woman?16:19,18],[124,0,0,26,21],[135,0,0,37,20]]:[[79,0,-2,14,16],[114,0,-2,17,18],[129,0,0,23,19]],{neck:!!p.portrait||detailed})
  const hat=items.some(q=>headwear(q.kind)&&q.kind!=="Hijab")
  if(p.portrait||detailed){
    const skull=1+(p.portrait?.width??0)*.007
    if(p.portrait){
    // Recess the skull behind the fitted facial mesh. The lower jaw, ears
    // and nose have separate depths, including when viewed from the side.
    add(skin,[[22,0,-5,3,4],[26,0,-6,17,19],[35,0,-5,25*skull,28],[46,0,-5,27*skull,32],[61,0,-7,26*skull,31],[75,0,-6,25*skull,26],[87,0,-1,21*skull,21],[98,0,9,13*skull,13],[102,0,17,5,6]])
    for(const side of [-1,1]){
      oval(skin,side*26*skull,71,-1,5.5,9.4,5.5)
      oval(skin,side*29*skull,71,1,2.8,5.7,4,{ear:true})
      oval(skin,side*28*skull,74,4,2.2,3,2)
    }
    }
    const style=p.style,long=[3,4,9].includes(style)
    if(!has("Hijab")&&(style>=10||style===6||style===8))styledHair(style,hair,skin,hat,chestD,add,oval,skull)
    if(!has("Hijab")&&style<10&&style!==6&&style!==8){
      const close=style===1
      const volume=hat?0:style===2?6:close?1:4
      const texture={fiber:true}
      // Fill behind the temples and across the nape, leaving room for the ears.
      add(hair,[[26,0,-13,12,13],[42,0,-13,27*skull,22],[55,0,-14,(27+volume*.65)*skull,22],[67,0,-16,26*skull,20],[79,0,-18,24*skull,18],[89,0,-19,20,15],[96,0,-16,15,11]],texture)
      for(const side of [-1,1]){
        add(hair,[[39,side*21*skull,8,6,8],[51,side*26*skull,8,5,13],[62,side*26*skull,8,3.8,8],[67,side*25*skull,8,1.5,4]],texture)
      }
      const line=(x:number)=>{
        const ax=Math.abs(x),fringe=style===7||long?10-10*Math.exp(-(x*x)/45):style===0?7*Math.exp(-((x+12)**2)/130):0
        return 43+fringe+Math.max(0,ax-17)*1.25+1.3*Math.sin(x*.23)+.6*Math.sin(x*1.2)
      }
      add(hair,[[20-volume,0,-6,4,7],[23-volume,0,-5,16,20],[30-volume,0,-5,24*skull,30],[39,0,-4,(28+volume)*skull,35+volume],[52,0,-6,(29+volume)*skull,36+volume],[69,0,-7,(26+volume*.1)*skull,31],[83,0,-13,24*skull,22],[94,0,-15,18,14],[98,0,-16,9,8]],{
        ...texture,cut:(x,y,z)=>z>2&&y>line(x)&&z>19-(y-49)*.64||y>64&&z>4
      })
      if(!hat&&(style===0||style===7||long)){
        // Overlapping curved locks follow the hairline, rather than a flat decal.
        for(const sign of [-1,1]){
          const sweep=style===0,part=sweep?9:0
          const length=sign===-1&&sweep?15:13
          for(let j=0;j<length;j++){
            const stride=j/(length-1)
            const ox=part+(27*sign-part)*stride
            const curl=sign*(sweep?12:9)*(1-stride)
            const ex=ox+curl
            const top=18+8*stride**2+1.7*Math.sin(j*2)+(detailed&&!long?-3:0)
            const front=32-12*stride*stride
            const locks:Ring[]=[]
            for(let i=0;i<=10;i++){
              const t=i/10,swell=Math.sin(Math.PI*t)**.53,arc=Math.sin(Math.PI*t)
              const x=ox+curl*t+sign*arc*2+(sweep?2.2:.86)*Math.sin(4.9*t+j*.34)*arc
              const z=front-21*(1-t)**2+arc*(detailed?5:3)
              const radius=.21+(4.67+.54*Math.sin(3*j))*swell
              locks.push([top+(line(ex)+2*Math.sin(j*2.8)-top)*t,x,z,radius,radius*.74])
            }
            add(hair,locks,texture)
            if(detailed){
              const gloss=rgb(hair).map(v=>Math.min(255,Math.round(v*1.13)+7).toString(16).padStart(2,"0")).join("")
              add("#"+gloss,locks.slice(1,-1).map(([y,x,z,r,d],i):Ring=>[y,x+r*.13,z+d-.27,.21+.42*Math.sin(i*.38),.42]),texture)
            }
          }
        }
      }
      if(style===2&&!hat)for(let i=0;i<40;i++){
        const a=i*2.4,t=Math.acos(1-(i+.5)/40)
        oval(hair,30*Math.sin(t)*Math.cos(a),43-21*Math.cos(t),-4+34*Math.sin(t)*Math.sin(a),6,7,7,texture)
      }
      if(long){
        const end=style===9?204:style===4?117:163
        const rest=style===4?22:chestD+3
        add(hair,[[37,0,-13,28,20],[65,0,-18,35,24],[95,0,-23,36,20],[end-7,0,-rest,37,13],[end,0,-rest+2,27,7]],texture)
        for(const side of [-1,1]){
          const locks:Ring[]=[]
          for(let j=0;j<=26;j++){
            const t=j/26,wave=style===3?Math.sin(t*13)*3:0
            locks.push([36+(end-36)*t,side*(26+6*t+wave),10+Math.max(0,t-.5)*(style===4?9:chestD*1.65),1+7*Math.sin(Math.PI*t)**.52,3+14*Math.sin(Math.PI*t)])
          }
          add(hair,locks,texture)
        }
      }
      if(style===5&&!hat)oval(hair,0,28,-28,20,19,20,texture)
    }
  }else{
  add(skin,[[25,0,-2,10,12],[32,0,-2,23,26],[47,0,-1,28,33],[68,0,0,27,33],[84,0,4,24,27],[96,0,10,16,20],[103,0,16,5,11]],{texture:"face",cheek:true})
  add(skin,[[62,0,31,1,1],[76,0,33,4,5],[79,0,31,5,3]],{texture:"face"})
  for(const side of [-1,1]){
    oval(skin,side*26,69,0,5,9,5)
    oval("#9a5945",side*29,69,1,2,5,2)
  }
  if(!has("Hijab")&&(p.style>=10||p.style===6||p.style===8))styledHair(p.style,hair,skin,hat,chestD,add,oval)
  if(!has("Hijab")&&p.style<10&&p.style!==6&&p.style!==8){
    const long=p.style===3||p.style===4||p.style===9
    const volume=hat?0:p.style===2?7:long?5:p.style===1?0:3
    add(hair,[[22-volume,0,-3,6,8],[26-volume,0,-4,20,23],[36,0,-4,28+volume,33+volume],[48,0,-5,30+volume,35+volume],[74,0,-5,28+volume,34],[92,0,-9,22,23],[101,0,-14,14,10]],{
      texture:"face",cut:(x,y,z)=>z>3&&y>44+Math.abs(x)*.42&&z>18-(y-50)*.58
    })
    if(long){
      const end=p.style===9?198:p.style===4?118:165
      add(hair,[[42,0,-13,27,20],[70,0,-18,35,25],[106,0,-24,36,18],[end-6,0,-chestD-3,43,11],[end,0,-chestD-1,25,7]],{folds:true})
    }
    if(p.style===5&&!hat)oval(hair,0,24,-23,18,19,18)
  }
  }
  // Open-top bands tuck the fringe in, leaving the crown visible.
  if((has("Headband")||has("Visor"))&&p.style!==10){
    const skull=1+(p.portrait?.width??0)*.007,lift=p.style===2||p.style===15?6:0
    add(hair,[[15-lift,0,-5,4,6],[18-lift,0,-5,16*skull,20],[23-lift,0,-4,24*skull,29],[30-lift*.5,0,-4,29*skull,35],[39,0,-4,32*skull,38],[43,0,-4,31*skull,37]],{fiber:true})
  }
  const stubble=detailed&&!p.portrait&&!has("Hijab")&&facial(p)===1?rgb(tone(p)):undefined
  if(!has("Hijab")&&!stubble)facialHair(p,skin,s.woman,add)
  const headEnd=parts.length
  joint="torso"
  const head:Head|undefined=p.portrait?{portrait:p.portrait,skin:rgb(skin),origin:rgb(originalTone),hair:rgb(hair),beard:false}:undefined
  // Fill the undershirt under an open jacket and leave the neck visible.
  add(skin,detailed?[[111,0,-2,s.woman?12:15,15],[119,0,-1,18,18],[125,0,0,30,20],[134,0,0,a-11,22],[144,0,0,a,25],[169,0,0,b-2,chestD-3],[203,0,0,b-5,chestD-4]]:[[111,0,0,16,18],[124,0,0,29,22],[upper?.cuff||over?.cuff?143:134,0,0,a,24],[169,0,0,b-2,chestD-3],[203,0,0,b-5,chestD-4]])
  const contour=(pad=0,layer=false,item?:Piece)=>s.bust?bustPanel(s.bust,pad,layer,item?.kind,item?.fabricFamily):undefined
  const openArm=!!top&&["Camisole","Tank top","Athletic top","Crop top","Knit top","Tunic"].includes(top.kind)
  add(openArm?skin:base,[[124,0,0,25,19],[138,0,0,a-18,25],[174,0,1,b,chestD],[202,0,0,b-3,chestD-2],[256,0,0,w,waistD],[305,0,-2,h,seatD],[337,0,-2,h-1,seatD-5]],
    {inner:"torso",bust:contour(),construction:one?"dress":"base",cut:(x,y,z)=>one?y<174:z>0&&Math.abs(x)<21&&y<160-.07*x*x})
  if(detailed&&!top){
    // An athletic base layer keeps the armholes and neckline legible when
    // switching tops. Stay under the outer layer whenever one is present.
    const inner=parts.at(-1)!
    inner.rings=[
      [121,0,-1,25,21],[126,0,-1,34,23],[136,0,-.7,Math.max(38,a-12),27],
      [148,0,0,a-10,32],[164,0,.3,b-1,chestD],[178,0,1,b+1,chestD+1],
      [192,0,.6,b,chestD],[215,0,0,.62*b+.38*w,.6*chestD+.4*waistD],
      [241,0,0,w+1.5,waistD+1],[256,0,0,w,waistD],[305,0,-2,h,seatD],[337,0,-2,h-1,seatD-5]]
    inner.cut=(x,y,z)=>y<(z>=0?155-.056*x*x:134-.021*x*x)||y<176&&Math.abs(x)>Math.max(33,a-22)+.006*(y-129)**2
    inner.folds=true
  }
  const foundation=parts.at(-1)!.rings
  const contours=new Map<Ring[],BustPanel|undefined>([[foundation,contour()]])
  const arms=new Map<number,Surface>(),extensions=new Map<number,Ring[]>()
  for(const side of [-1,1]){
    joint="arm"
    const hand=side*r
    add(skin,[[134,side*(a-6),0,9,10],[150,side*a,0,armR+1,armR+2],[187,side*(a+4),0,armR,armR],[234,side*(r-5),-3,12,13],[253,side*(r-3),-1,15,16],[290,hand,3,12,12],[320,hand,6,9,10],[337,hand,7,10,13],[358,hand,8,9,10],[374,hand,7,4,5],[377,hand,6,1,1]])
    if(detailed)parts.at(-1)!.rings=[
      [134,side*(a-9),0,8,10],[138,side*(a-5),0,armR*.87,armR*.86],[146,side*(a-2),0,armR+1,armR+2],
      [158,side*a,0,armR+2,armR+3],[172,side*(a+3),0,armR+.4,armR+1],[191,side*(a+5),1,armR-.35,armR+1.6],
      [223,side*(r-6),-2,11.7+s.arm*.35,13.7+s.arm*.34],[235,side*(r-5),-3,11.9,13.2],
      [250,side*(r-3),-1,13.7+s.arm*.33,15.2+s.arm*.31],[262,side*(r-2),0,13.6+s.arm*.34,14.9],
      [286,hand,3,11.25,12],[307,hand,5.6,8.8,9.8],[316,hand,6,8.4,9.55],[321,hand,6,8,9]]
    for(const row of parts.at(-1)!.rings){
      if(row[0]<=217||row[0]>=308)continue
      const mass=s.arm*Math.exp(-(((row[0]-257)/32)**2))
      row[3]+=.19*mass
      row[4]+=.26*mass
    }
    if(coveredHands&&!detailed)parts.at(-1)!.rings=parts.at(-1)!.rings.filter(row=>row[0]<=320)
    arms.set(side,parts.at(-1)!)
    if(!detailed&&!coveredHands)oval(skin,hand-side*8,340,15,4,12,5)
    joint="leg"
    const thigh=(h-2)/2
    const leg:Ring[]=[[306,side*thigh,-1,thigh,seatD-3],[345,side*thigh,0,thigh,thigh+6],[390,side*28,1,20+s.thigh*.4,23+s.thigh*.45],[454,side*29,2,13,16],[494,side*29,-2,15,18],[525,side*29,-2,14,16],[590,side*29,0,10,12],[heeled?595:606,side*29,1,10,12]]
    if(detailed){
      const width=20+s.thigh*.5,depth=23+s.thigh*.5
      leg.splice(2,5,[367,side*(thigh+1),.3,Math.max(thigh-1,width+1),Math.max(thigh+5,depth+2)],
        [392,side*28,1.6,width+1,depth+1],[418,side*28,1.7,width*.67+3,depth*.7+3],
        [443,side*28.5,3,13.8,17],[453,side*28.7,3.4,14,16.2],[464,side*29,1,13.6,15.6],
        [486,side*29,-1,16,18],[501,side*29,-2.5,16.3,18.7],[517,side*29,-2.4,15.4,17.8],
        [546,side*29,-1.6,12.1,14.1],[576,side*29,-1,9.1,10.9],[591,side*29,0,10.4,12.2])
    }
    // Blend from the knee into the calf while keeping ankles and shoe
    // anchors fixed. Both sides use one contour to avoid a leg-length bias.
    for(const row of leg){
      if(row[0]<=430||row[0]>=580)continue
      const calf=Math.exp(-(((row[0]-503)/39)**2)),gain=s.thigh*calf
      row[3]+=.31*gain
      row[4]+=.35*gain
      row[2]-=.17*gain
    }
    const hideCalf=sock?cuffLevel(sock)+3:undefined
    add(skin,leg,{inner:"leg",...(hideCalf?{construction:"under-sock"+hideCalf,cut:(_x:number,y:number)=>y>hideCalf}:{})})
    if(!lower||lower.skirt||lower.short)add(base,[[303,side*thigh,-1,thigh+1,seatD-1],[353,side*thigh,0,thigh,thigh+6]],{inner:"shorts"})
    if(sock)sockShaft(sock,leg,add,lower&&!lower.skirt?lower.hem:0,shoes?.kind==="Boots")
    const startShoe=parts.length
    const sporty=shoes&&["Trainers","Sneakers","Running shoes","Canvas shoes"].includes(shoes.kind)
    if(trainer?.kind==="Canvas shoes")add(skin,[[584,side*29,0,9.7,11.4],[596,side*29,0,10,12]],{inner:"leg"})
    if(!sporty&&!heeled&&(detailed||shoes||sock))footwear(side,skin,shoes,add,!!sock)
    else if(!shoes)add(skin,[[592,side*29,0,10,12],[608,side*31,10,13,24],[621,side*33,16,15,34],[629,side*33,16,14,33]])
    else if(heeled){
      // A raised heel and the ball of the foot touch the floor separately.
      // Keep the instep above the arch so there is daylight below the shoe.
      const color=palette[shoes.color],wedge=shoes.kind==="Wedges"
      const shoe=(tone:string,profile:[number,number,number,number][],front=false,foot=false)=>{
        add(tone,profile.map(([y,z,width,depth])=>[y,side*(29+Math.max(z,0)*.14),z,width,depth]),front?{texture:shoes.id,material:shoes.kind,shoe:true}:{shoe:!foot})
      }
      shoe(skin,[[581,0,10,12],[590,1,11,13],[598,5,11,16],[605,14,11,14],[615,25,13,14],[622,34,13,10]],false,true)
      // Heel counter and slingback strap around each ankle.
      shoe(color,[[586,0,11.5,13.8],[588,1,12.2,14.5],[592,1,12.6,15.2],[594,1,12.8,15.8]])
      shoe(color,[[592,-8,10,5],[599,-4,12,10],[604,0,12,12],[607,3,10,10]])
      oval("#c7a370",side*40,592,4,2,2.5,3,{shoe:true})
      if(wedge)shoe(color,[[603,0,12,13],[617,10,13,23],[628,16,14,29],[632,18,13,30]])
      else{
        shoe(color,[[603,-6,8,8],[609,-7,4,5],[622,-8,2.1,2.6],[632,-8,2,2.3]])
        shoe("#27252b",[[629,-8,2.2,2.6],[632,-8,2.3,2.7]])
      }
      shoe(color,[[600,2,12,14],[605,8,12,14],[611,16,11,10],[620,24,13,9],[628,32,14,11]])
      shoe(color,[[610,32,4,3],[613,33,12,9],[618,35,15,15],[624,36,16,20],[628,36,16,21]],true)
      shoe(color,[[627,36,16,21],[630,36,16,20],[632,35,15,16]])
    }else if(!trainer){
      // Low-detail fallback without the sculpted trainer form.
      const color=palette[shoes.color],runner=shoes.kind==="Running shoes",canvas=shoes.kind==="Canvas shoes",gym=shoes.kind==="Trainers"
      const foot=side*31,size=canvas?16:gym?20:18
      const toe=canvas?34:runner?42:gym?36:39
      const sole=runner?616:gym?620:canvas?624:622
      add(color,[[gym?581:runner?585:587,side*29,0,12,16],[600,foot,8,size-1,25],[613,foot,16,size,toe-3],[sole+3,foot,17,size,toe]],{...cloth(shoes),shoe:true})
      add("#e6e4dc",[[sole,foot,17,size,toe],[628,foot,17,size+1,toe],[632,foot,16,size-1,toe-3]],{shoe:true})
    }
    // Reuse the visible foot shape inside sandals and open shoes.
    if(sock)for(let i=startShoe;i<parts.length;i++){
      const part=parts[i]
      if(!part.shoe&&!part.texture){
        part.color=rgb(palette[sock.color])
        part.texture=sock.id;part.material=sock.kind;part.accessoryId=sock.id
      }
    }
    if(shoes&&(long!==1||wide!==1))for(let i=startShoe;i<parts.length;i++){
      const surface=parts[i]
      if(surface.shoe)surface.rings=surface.rings.map(row=>gradeRing(row,side,{long,wide}))
    }
  }
  joint="torso"
  let hipShell:Ring[]=[]
  if(lower&&bottom){
    const c=palette[bottom.color],m=lower,hem=m.hem
    const z=waistDepth(m),seat=seatD+4+m.hipPad*.58
    const rings:Ring[]=[[256,0,0,m.waist,z],[275,0,-1,(m.waist+m.hip)*.5,(z+seat)*.5],[308,0,-2,m.hip+3,seat],[327,0,-1,m.hip+4,seat]]
    if(m.skirt){
      hipShell=skirtPanels(bottom.kind,rings,hem,m.outer)
      add(c,hipShell,{...cloth(bottom,m),sewn:seams(m)})
    }
    else{
      hipShell=[...rings,[380,0,0,m.hip+6,seat],[430,0,0,Math.max(m.hip,m.outside),seat]]
      const fabric={...cloth(bottom,m),sewn:seams(m),covered:Math.max(upper&&!upper.tuck&&!upper.one?upper.hem:0,over?over.hem:0),trousers:m.hip+4}
      add(c,[...rings,[340,0,0,m.hip+2,seat-4],[353,0,0,m.hip-6,seat-15]],{...fabric,waistband:true})
      for(const side of [-1,1]){
        const mid=(m.outside+m.inner)*.5,legWidth=(m.outside-m.inner)*.5
        const leg=legSections(bottom,m,s,side,seat,shoes?.kind==="Boots")
        add(c,leg,{...fabric,joint:"leg"})
        if(m.legRoll)add(c,[[hem-13,side*mid,0,legWidth+2,legWidth+4],[hem,side*mid,0,legWidth+3,legWidth+5]],{joint:"leg"})
      }
    }
  }
  if(!lower&&detailed){
    const seat=h+3,d=seatD+2,shorts="#49536c"
    hipShell=[[256,0,0,w+1.8,waistD+1.8],[273,0,0,(w+h)*.5+2,(waistD+seatD)*.5+2],
      [308,0,-2,seat,d],[327,0,-1,seat,d]]
    add(shorts,hipShell,{waistband:true})
    add("#353d55",[[256,0,0,w+2.6,waistD+2.6],[265,0,0,(w*.73+h*.27)+3,waistD*.73+seatD*.27+3]])
    for(const side of [-1,1]){
      const thigh=seat*.5
      add(shorts,[[318,side*thigh,-1,thigh,d],[345,side*thigh,0,thigh,d-2],
        [367,side*(thigh+1),0,thigh,thigh+6],[381,side*(thigh+2+s.thigh*.18),.6,thigh-.4+s.thigh*.33,thigh+4.9+s.thigh*.45]],
        {joint:"leg",folds:true,trousers:seat})
    }
  }
  let shirt:Ring[]=[],outer:Ring[]=[]
  for(const [garment,m] of [[top,upper],[coat,over]] as const){
    if(!garment||!m)continue
    const c=palette[garment.color]
    const pad=m.pad*.63+(m.layer?9:4)
    // A measured waist affects front-to-back room as well as width.
    // Ease the transition from chest to waistband, keeping the chest fixed.
    const middle=pad+(m.waistPad-m.pad)*.53
    const seatPad=pad+(m.hipPad-m.pad)*.49
    const end=m.one||m.tuck?256:m.hem
    const rings:Ring[]=[[118,0,0,21,21+m.pad*.2],[136,0,0,m.cuff?a+3:Math.min(a,35),29+pad],
      [164,0,0,m.under,chestD+pad],[190,0,1,m.under,chestD+pad],[222,0,0,(m.under+m.waist)*.5,(chestD+waistD+pad+middle)*.5]]
    if(detailed){
      const chest=m.under,capital=m.cuff?Math.max(a-5,m.shoulder-1):Math.min(34,a)
      const drapeWidth=Math.min(chest*.36,Math.max(2,m.pad*.24))
      rings.splice(1,4,
        [125,0,-1,(22+capital)*.5,24+pad*.51],
        [135,0,-1,capital,28+pad*.89],
        [146,0,-.5,(capital+chest)*.5+2,35+pad*.96],
        [164,0,0,chest,chestD+pad],
        [184,0,1,chest+.6,chestD+pad+1],
        [203,0,.3,(chest*.77+m.waist*.23),(chestD+pad)*.76+(waistD+middle)*.24],
        [222,0,0,(chest+m.waist)*.5,(chestD+waistD+pad+middle)*.5])
      if(end>248)rings.push([241,0,0,.18*chest+.82*m.waist+drapeWidth*.3,waistD+middle+1.6])
    }
    if(end>258)rings.push([256,0,0,m.waist+1,waistD+middle+(m.tuck?0:4)])
    const tail=m.one?waistDepth(m):end<265?waistD+middle:seatD+seatPad+4
    if(end>331)rings.push([309,0,-1,m.hip+5,tail])
    rings.push([end,0,0,end<265?m.waist:m.hemSide+4,tail])
    // A tucked edge that ends at exactly the top of the waistband
    // can open a hairline gap when the pelvis turns. Continue inside
    // the trousers or skirt, using the actual waist section beneath.
    if(m.tuck&&hipShell.length){
      const inside=atHeight(hipShell,263)
      if(inside)rings.push([263,0,inside[2],inside[3]-2,inside[4]-2])
    }
    if(garment.kind==="Abaya"&&m.one){
      for(const ring of rings)if(ring[0]>=184&&ring[0]<256){
        ring[4]=Math.max(ring[4],tail+(chestD+pad-tail)*(256-ring[0])/72)
      }
    }
    let shell=rings
    if(!m.tuck&&!m.one&&end>256){
      if(hipShell.length)shell=drape(shell,hipShell,detailed?(m.layer?5.1:3.3):(m.layer?3:1.6))
      if(has("Belt")){
        const radius=(lower?.waist??w)+6,depth=waistD+10+(lower?.pad??1)*.55
        shell=drape(shell,[[256,0,0,radius,depth],[274,0,0,radius,depth]],1)
      }
    }
    if(m.layer&&shirt.length)shell=drape(shell,shirt,detailed?4.3:2)
    // Preserve the authored waistline on tailored outerwear and any top
    // with a measured waist. An outer layer already follows the shirt below.
    if(s.woman&&garment.group==="Tops"&&!m.tuck&&!garment.garment?.waistCm&&end>265)
      shell=fallFromWaist(shell,m.pad)
    const bust=contour(m.pad,m.layer,garment)
    contours.set(shell,bust)
    if(!m.layer&&garment.kind==="Suit & tie"){
      // A shirt insert and a tied knot inside the V of the tailored coat.
      const chestAt=(y:number)=>{const row=atHeight(shell,y)!;return row[2]+row[4]+(bust?frontOffset(bust,bustRise(bust,y),0,1):0)}
      const panel:Ring[]=[121,129,139,146,164,181].map(y=>[y,0,chestAt(y)-10,Math.max(6,26-(y-121)*.32),9.4])
      add("#f4f1ea",panel)
      if(!has("Tie")){
        const tie=garment.color==="Black"?"#343643":"#572335"
        add(tie,[128,133,139,145,158,169,177].map((y,j):Ring=>[y,0,chestAt(y),[6,8,5,3,4,3,1][j],1.9]))
      }
    }
    if(!m.layer)shirt=shell
    else outer=shell
    add(c,shell,{...cloth(garment,m),sewn:seams(m),bust,bodice:true,one:m.one,construction:[garment.kind,m.collar,m.neckline,m.clasp,m.layer,m.closure,m.opening,m.front,m.hemSide].join("/"),cut:(x,y,z)=>{
      if(!m.layer&&!m.one&&armOpening(garment.kind,x,y))return true
      if(z<=0)return !m.layer&&garment.kind==="Camisole"&&y<146-.051*x*x
      const gap=m.layer?(m.closure==="open"?layerGap(garment.kind,y,m.opening):Math.max(0,21*(m.clasp-y)/(m.clasp-117))):m.collar?Math.max(0,20*(m.neckline-y)/(m.neckline-117)):0
      return Math.abs(x)<gap||!m.layer&&y<(m.one?neckEdge(garment.kind,x):neckLine(garment.kind,x))||m.front&&y>=256+(end-256)*Math.min(1,Math.pow(Math.abs(x)/(m.hemSide*.78),1.7))
    }})
    if(!m.cuff)continue
    const outside=garment!==coat&&over?over.cuff:0
    if(outside>=m.cuff-2)continue
    for(const side of [-1,1]){
      const radius=Math.max(armR+3+m.pad*.62,m.halfCuff)
      const sleeve:Ring[]=[[131,side*(a-8),0,8,12],[142,side*(a-3),0,radius-2,radius],[160,side*m.shoulder,0,radius,radius+2]]
      if(detailed){
        const x=m.shoulder
        sleeve.splice(0,3,[131,side*(a-13),0,5,9],[135,side*(a-9),-.4,radius*.63,radius*.78],
          [141,side*(a-4),-.2,radius*.85,radius*.98],
          [150,side*(x-1),0,radius*.96,radius+1.6],[162,side*(x+2),0,radius,radius+2])
        if(m.cuff>206)sleeve.push([187,side*(x+4),0,.96*radius,radius])
      }
      if(m.cuff>250)sleeve.push([235,side*(r-6),-3,radius-2,radius])
      if(detailed){
        const cuff=m.halfCuff,axis=side*m.armEnd,long=m.cuff>250
        const prev=sleeve.at(-1)!
        if(long&&m.cuff>268){
          const flare=garment.kind==="Maxi dress"?9:garment.kind==="Abaya"?-1:2
          sleeve.push([m.cuff-19,axis,3,cuff+flare,cuff+flare+1.2])
          if(garment.kind==="Maxi dress")sleeve.push([m.cuff-11,axis,4,cuff+7,cuff+8.8])
        }
        if(m.cuff>prev[0]+10)sleeve.push([m.cuff-5,axis,long?5:0,cuff+.15,cuff+1.65])
      }
      sleeve.push([m.cuff,side*m.armEnd,m.cuff>250?5:0,m.halfCuff,m.halfCuff+2])
      const arm=arms.get(side)!
      const cut=enclose(sleeve,arm.rings,2.35)
      const liner=extensions.get(side)
      const clothRings=outside?belowCuff(cut,outside):liner?enclose(cut,liner,2.65):cut
      if(outside)extensions.set(side,clothRings)
      add(c,clothRings,{...cloth(garment,m),sewn:seams(m),joint:"arm"})
    }
    if(garment.kind==="Hoodie"&&!coat){
      add(c,[[104,0,-13,20,15],[108,0,-15,32,24],[119,0,-13,45,31],[131,0,-19,50,31],
        [147,0,-chestD*.72,47,27],[164,0,-chestD,39,24],[182,0,-chestD-9,26,17],[198,0,-chestD-9,9,10]],{folds:true,finish:"hood",joint:"torso"})
      for(const side of [-1,1]){
        add(c,[[106,side*19,-9,6,11],[114,side*24,3,12,24],[123,side*22,8,15,26],[130,side*16,18,13,17],[140,side*6,28,7,7]],{folds:true})
      }
    }
  }
  // Hidden skin must not poke through an elbow bend or an inward fold.
  const cover=Math.max(upper?.cuff??0,over?.cuff??0)
  if(cover)for(const arm of arms.values())arm.rings=belowCuff(arm.rings,cover)
  // Follow the actual cross-sections of the dressed avatar. The depth
  // varies with the garment, the body, the layer order and the side.
  function depth(x:number,y:number,layer=true,back=false){
    const dir=back?-1:1
    let reach=y<127?14:6
    for(const shell of [foundation,hipShell,shirt,...(layer?[outer]:[])]){
      const row=atHeight(shell,y)
      if(!row)continue
      const [,cx,cz,rx,rz]=row
      const u=(x-cx)/rx
      if(Math.abs(u)<1){
        const cos=Math.sqrt(1-u*u),bust=!back&&contours.get(shell)
        reach=Math.max(reach,dir*cz+rz*cos+(bust?frontOffset(bust,bustRise(bust,y),x,cos):0))
      }
    }
    return dir*reach
  }
  function width(y:number){
    return Math.max(...[foundation,hipShell,shirt,outer].map(shell=>atHeight(shell,y)?.[3]??0))
  }
  accessories({width,items,styling,profile:p,detailed,wrist:r,shoulder:a,waist:lower?.waist??w,hip:lower?.hip??h,
    seatD,waistD:hipShell[0]?.[4]??waistD+2,add,depth})
  // A shallow lumbar curve and rear seat. Apply the offset to every
  // adjoining panel after fitting so a belt travels with the waistband.
  if(detailed)for(const part of parts){
    if(part.joint!=="torso"&&part.joint!=="leg")continue
    part.rings=part.rings.map((row):Ring=>{
      const [y,x,z,rx,rz]=row
      if(y<=148||y>=394)return row
      const arch=Math.exp(-(((y-243)/44)**2))
      const pelvis=Math.exp(-(((y-319)/38)**2))
      const shift=arch*(1.65+.68*trunk)-pelvis*(1.38+.085*p.hips)
      return [y,x,z+shift,rx,rz]
    })
  }
  return {contour:profileShape(p,a),form:{coveredHands,stubble,faceShape:p.portrait?0:p.faceShape??0,eyes:p.portrait?0:p.eyes??0,woman:s.woman,skin:rgb(skin),hair:rgb(hair),beard:p.beard,trainer,detailed},parts,head,headEnd,scale:s.scale,shoulder:a,wrist:r,haircut:p.style,
    hem:lower?.hem??(detailed?381:undefined),skirt:lower?.skirt,bulk:Math.max(upper?.pad??0,over?.pad??0,lower?.pad??0)}
}

// Orthographic ray/ellipse intersections. A shared depth buffer lets the
// near arm, shoes, hair and bag occlude different parts as the model turns.
export function renderTurn(model:ReturnType<typeof mannequin>,degrees:number,textures:Map<string,Texture>,frame:Texture,depth:Float32Array,view=660,back?:import("./back-panel").BackMap,plain?:string){
  const {width,height,data}=frame
  const f=height/view,t=degrees*Math.PI/180,sin=Math.sin(t),cos=Math.cos(t)
  const fy=view===660?f*model.scale:f,offset=view===660?630*(f-fy):0
  depth.fill(-Infinity);data.fill(0)
  for(const part of model.parts){
    const tex=part.texture?textures.get(part.texture):undefined
    const rear=part.bodice&&back&&part.texture===back.id?back.map:undefined
    const panelWidth=rear?Math.max(...part.rings.map(row=>row[3]))*2.1:1
    const top=part.rings[0][0],length=Math.max(.01,part.rings.at(-1)![0]-top)
    const [red,green,blue]=tex?.fabric?rgb(tex.fabric):part.color
    for(let j=1;j<part.rings.length;j++){
      const a=part.rings[j-1],b=part.rings[j]
      const start=Math.max(0,Math.ceil(a[0]*fy+offset)),end=Math.min(height,Math.ceil(b[0]*fy+offset))
      if(end<=start)continue
      for(let py=start;py<end;py++){
        const y=(py-offset)/fy,k=(y-a[0])/(b[0]-a[0])
        const delta=part.bust?bustRise(part.bust,y)*.5:0
        const cx=a[1]+(b[1]-a[1])*k,cz=a[2]+(b[2]-a[2])*k+delta
        const rx=a[3]+(b[3]-a[3])*k,rz=a[4]+(b[4]-a[4])*k+delta
        const span=Math.hypot(rx*cos,rz*sin),front=rx*rz/span
        const cross=(rz*rz-rx*rx)*cos*sin/(span*span)
        const middle=width/2+(cx*cos+cz*sin)*f,z0=cz*cos-cx*sin
        const left=Math.max(0,Math.ceil(middle-span*f)),right=Math.min(width,Math.ceil(middle+span*f))
        for(let px=left;px<right;px++){
          const index=py*width+px
          const dx=(px-middle)/f,u=dx/span
          const nz=Math.sqrt(Math.max(0,1-u*u))
          const dz=dx*cross+nz*front
          const z=z0+dz
          if(z<=depth[index])continue
          const local=dx*cos-dz*sin,x=local+cx,v=(dx*sin+dz*cos)/rz
          if(part.cut?.(x,y,v*rz))continue
          let r=red,g=green,b=blue
          const blendFront=clamp((v+.02)*1.7,0,1)
          let side=tex?.fabric?blendFront*blendFront*(3-2*blendFront):clamp((v-.05)*2.8,0,1)
          if(part.cheek&&y>70)side*=clamp((v-.47)*3+Math.max(0,78-y)*.14,0,1)
          let mix=0
          if(tex&&side>0){
            const mx=Math.floor((x+150)*tex.width/300),my=Math.floor(y*tex.height/660)
            if(mx>=0&&mx<tex.width&&my>=0&&my<tex.height){
              const at=(my*tex.width+mx)*4
              mix=side*tex.data[at+3]/255
              r+=(tex.data[at]-r)*mix;g+=(tex.data[at+1]-g)*mix;b+=(tex.data[at+2]-b)*mix
            }
          }
          if(rear&&v<-.05){
            const mx=Math.floor((.5-x/panelWidth)*rear.width),my=Math.floor((y-top)*rear.height/length)
            if(mx>=0&&mx<rear.width&&my>=0&&my<rear.height){
              const at=(my*rear.width+mx)*4,k=clamp((-v-.05)/.4,0,1)
              mix=k*k*(3-2*k)*rear.data[at+3]/255
              r+=(rear.data[at]-r)*mix;g+=(rear.data[at+1]-g)*mix;b+=(rear.data[at+2]-b)*mix
            }
          }
          const pattern=v<0&&(rear||plain&&part.texture===plain)?undefined:part.pattern
          if(mix<1&&(pattern==="Striped"||pattern==="Checked")&&(Math.abs(local)%11<1.5||pattern==="Checked"&&y%12<1.5)){
            r+=(255-r)*.24*(1-mix);g+=(255-g)*.24*(1-mix);b+=(255-b)*.24*(1-mix)
          }
          // Blend the shared hip into the separate legs. Intersecting
          // ellipses alone would produce a hard edge through the pelvis.
          let normal=u,fold=local
          if(part.trousers&&y<389){
            const blend=clamp((389-y)/53,0,1)
            const torso=(px-width/2)/(f*Math.hypot(part.trousers*cos,rz*sin))
            normal+=blend*(clamp(torso,-1,1)-u)
            fold+=blend*(x-local)
          }
          let light=.65+.36*Math.sqrt(Math.max(0,1-normal*normal))-.145*normal+.035*(1-Math.abs(normal))
          if(delta&&cos>0&&v>0&&part.bust)light+=clamp((part.bust.level-y)*delta*.0011,-.13,.09)*v*cos
          if(part.neck){
            light*=1-.24*clamp((115-y)/12,0,1)
            light-=.045*clamp((115-y)/6,0,1)*Math.exp(-((Math.abs(local)-8)**2)/5)
          }
          if(part.ear)light*=.79+.10*Math.sin(y*.57)
          if(part.fiber){
            const strand=local*.69+Math.sin(y*.11+local*.04)*1.7+y*.18+Math.sin(local*.4+y*.09)*.55
            const sheen=Math.max(0,1-Math.abs(y-32-.35*x)/11)
            light+=.066*Math.sin(strand*2.4)+.041*Math.cos(strand*6.1)
            const gleam=(.5+.5*Math.sin(strand*1.6))*(5+12*sheen)
            r+=gleam;g+=gleam;b+=gleam*1.2
          }
          if(part.folds)light+=.032*Math.sin(fold*.41+Math.sin(y*.051))+.019*Math.cos(fold*.26-y*.016)
          if(tex?.fabric&&mix<1){
            // Continue the side seam and fabric highlights past the photo edge.
            const seam=Math.abs(v*rz)
            if(seam<1.75)light*=seam<.8?.85:1.06
            light+=(1-mix)*(.018*Math.sin(local*.89+y*.37)+.011*Math.cos(local*.28-y*.82))
            if(part.bodice&&y>part.rings.at(-1)![0]-5&&y<part.rings.at(-1)![0]-3)light*=.90
          }
          if(part.trousers&&y<380){
            const xx=Math.abs(x)/part.trousers
            const mid=clamp((y-325)/30,0,1)
            light*=1-mid*.23*Math.max(0,1-xx*8)
            if(v<-.2&&xx<.015&&y<346)light*=.84
            if(v<-.25&&xx>.20&&xx<.72&&Math.abs(y-310+xx*4)<1.6)light*=.74
            if(v<-.25&&xx>.2&&xx<.72&&Math.abs(y-313+xx*4)<.8)light*=1.08
            if(y>266&&y<268)light*=.83
          }
          if(v<0&&part.bodice){
            const collar=126-Math.abs(x)*.22
            if(y<collar+2)light*=y>collar?.7:.91
            if(Math.abs(y-165+x*x*.001)<.8&&hasYoke(part.material))light*=.91
          }
          if(v<-.45&&part.shoe&&(Math.abs(local)<1||y<596))light*=.77
          if(v<0&&part.folds&&!part.waistband&&!part.one&&y>part.rings.at(-1)![0]-2)light*=.83
          depth[index]=z
          const off=index*4
          data[off]=r*light;data[off+1]=g*light;data[off+2]=b*light;data[off+3]=255
        }
      }
    }
  }
  const face=textures.get("portrait")
  if(model.head&&face)renderFace(model.head,face,frame,depth,f,fy,offset,sin,cos)
}
