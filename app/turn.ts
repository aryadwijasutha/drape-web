import {renderFace,type Head} from "./face-surface"
import {clamp,dimensions,type Profile,type Styling} from "./closet"
import {palette,type Piece,type Section} from "./catalog"
import {clothing} from "./fit"

// Horizontal sections of the model, in the same coordinates as the SVG.
// Each ring describes height, lateral centre, depth centre and two radii.
type Ring=[number,number,number,number,number]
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
type Surface={rings:Ring[];color:number[];texture?:string;pattern?:Piece["pattern"];cut?:(x:number,y:number,z:number)=>boolean;folds?:boolean;trousers?:number;waistband?:boolean;bodice?:boolean;one?:boolean;shoe?:boolean;neck?:boolean;fiber?:boolean;ear?:boolean;cheek?:boolean}
export type Texture=Pick<ImageData,"data"|"width"|"height">&{fabric?:string}
const rgb=(c:string)=>c.slice(1).match(/../g)!.map(v=>parseInt(v,16))
export function mannequin(p:Profile,section:Section,items:Piece[],styling:Styling,skin:string,hair:string,originalTone=skin){
  if(p.portrait){originalTone=p.portrait.tone;if(p.skin===p.portrait.skin)skin=originalTone}
  const s=dimensions(p,section==="Women",styling)
  const {wrist:r,hip:h,chest:b,waist:w,shoulder:a}=s
  const parts:Surface[]=[]
  const add=(color:string,rings:Ring[],props:Partial<Surface>={})=>{
    parts.push({rings,color:rgb(color),...props})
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
  const upper=top&&clothing(top,s,items),lower=bottom&&clothing(bottom,s,items),over=coat&&clothing(coat,s,items)
  const cloth=(q:Piece)=>({texture:q.id,pattern:q.pattern,folds:true})
  const chestD=b*(s.woman?.72:.63)+3,waistD=w*.61+6,seatD=h*.61+6
  const base="#e0ddd8"
  const armR=15+s.arm*.68
  const heeled=shoes?.kind==="Heels"||shoes?.kind==="Wedges"
  // The neck, chin and back of the skull overlap rather than sharing a pivot.
  add(skin,[[79,0,-2,14,16],[114,0,-2,17,18],[133,0,0,31,22]],{neck:!!p.portrait})
  const hat=has("Cap")||has("Hat")
  if(p.portrait){
    const skull=1+p.portrait.width*.007
    // Recess the skull behind the fitted facial mesh. The lower jaw, ears
    // and nose have separate depths, including when viewed from the side.
    add(skin,[[22,0,-5,3,4],[26,0,-6,17,19],[35,0,-5,25*skull,28],[46,0,-5,27*skull,32],[61,0,-7,26*skull,31],[75,0,-6,25*skull,26],[87,0,-1,21*skull,21],[98,0,9,13*skull,13],[102,0,17,5,6]])
    for(const side of [-1,1]){
      oval(skin,side*26*skull,71,-1,5.5,9.4,5.5)
      oval(skin,side*29*skull,71,1,2.8,5.7,4,{ear:true})
      oval(skin,side*28*skull,74,4,2.2,3,2)
    }
    const style=p.style,long=[3,4,9].includes(style)
    if(!has("Hijab")){
      const close=style===6||style===1||style===8
      const volume=hat?0:style===2?6:style===6?-1:close?1:4
      const texture={fiber:true}
      // Fill behind the temples and across the nape, leaving room for the ears.
      add(hair,[[26,0,-13,12,13],[42,0,-13,27*skull,22],[55,0,-14,(27+volume*.65)*skull,22],[67,0,-16,26*skull,20],[79,0,-18,24*skull,18],[89,0,-19,20,15],[96,0,-16,15,11]],texture)
      for(const side of [-1,1]){
        add(hair,[[39,side*21*skull,8,6,8],[51,side*26*skull,8,5,13],[62,side*26*skull,8,3.8,8],[67,side*25*skull,8,1.5,4]],texture)
      }
      const line=(x:number)=>{
        const ax=Math.abs(x),fringe=style===7||long?10-10*Math.exp(-(x*x)/45):style===0?7*Math.exp(-((x+12)**2)/130):0
        return (style===6?39:43)+fringe+Math.max(0,ax-17)*1.25+1.3*Math.sin(x*.23)+.6*Math.sin(x*1.2)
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
            const top=18+8*stride**2+1.7*Math.sin(j*2)
            const front=32-12*stride*stride
            const locks:Ring[]=[]
            for(let i=0;i<=10;i++){
              const t=i/10,swell=Math.sin(Math.PI*t)**.53,arc=Math.sin(Math.PI*t)
              const x=ox+curl*t+sign*arc*2
              const z=front-21*(1-t)**2+arc*3
              const radius=.26+5.3*swell
              locks.push([top+(line(ex)+1.2*Math.sin(j)-top)*t,x,z,radius,radius*.74])
            }
            add(hair,locks,texture)
          }
        }
      }
      if(style===2&&!hat)for(let i=0;i<40;i++){
        const a=i*2.4,t=Math.acos(1-(i+.5)/40)
        oval(hair,30*Math.sin(t)*Math.cos(a),43-21*Math.cos(t),-4+34*Math.sin(t)*Math.sin(a),6,7,7,texture)
      }
      if(long){
        const end=style===9?204:style===4?112:163
        add(hair,[[37,0,-13,28,20],[65,0,-18,35,24],[95,0,-23,36,20],[end-7,0,-chestD-3,40,12],[end,0,-chestD,27,7]],texture)
        for(const side of [-1,1]){
          const locks:Ring[]=[]
          for(let j=0;j<=26;j++){
            const t=j/26,wave=style===3?Math.sin(t*13)*3:0
            locks.push([36+(end-36)*t,side*(26+6*t+wave),10+Math.max(0,t-.5)*chestD*1.65,1+7*Math.sin(Math.PI*t)**.52,3+14*Math.sin(Math.PI*t)])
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
  if(!has("Hijab")&&p.style!==6){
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
  if(p.beard)add(hair,[[79,0,9,24,22],[94,0,11,20,21],[105,0,16,7,12]],{texture:"face",cut:(x,y,z)=>y<90&&Math.abs(x)<15||z<10})
  }
  const headEnd=parts.length
  const head:Head|undefined=p.portrait?{portrait:p.portrait,skin:rgb(skin),origin:rgb(originalTone),hair:rgb(hair),beard:p.beard}:undefined
  // Fill the undershirt under an open jacket and leave the neck visible.
  add(skin,[[115,0,0,17.7,16.3],[upper?.cuff||over?.cuff?143:134,0,0,a,24],[169,0,0,b-2,chestD-3],[203,0,0,b-5,chestD-4]])
  add(base,[[124,0,0,25,19],[138,0,0,a-18,25],[174,0,1,b,chestD],[202,0,0,b-3,chestD-2],[256,0,0,w,waistD],[305,0,-2,h,seatD],[337,0,-2,h-1,seatD-5]],
    {cut:(x,y,z)=>z>0&&Math.abs(x)<21&&y<160-.07*x*x})
  for(const side of [-1,1]){
    const hand=side*r
    add(skin,[[134,side*(a-6),0,9,10],[150,side*a,0,armR+1,armR+2],[187,side*(a+4),0,armR,armR],[234,side*(r-5),-3,12,13],[253,side*(r-3),-1,15,16],[290,hand,3,12,12],[320,hand,6,9,10],[337,hand,7,10,13],[358,hand,8,9,10],[374,hand,7,4,5],[377,hand,6,1,1]])
    oval(skin,hand-side*8,340,15,4,12,5)
    const thigh=(h-2)/2
    const leg:Ring[]=[[306,side*thigh,-1,thigh,seatD-3],[345,side*thigh,0,thigh,thigh+6],[390,side*28,1,20+s.thigh*.4,23+s.thigh*.45],[454,side*29,2,13,16],[494,side*29,-2,15,18],[525,side*29,-2,14,16],[590,side*29,0,10,12],[heeled?595:606,side*29,1,10,12]]
    add(skin,leg)
    if(!lower||lower.skirt||lower.short)add(base,[[303,side*thigh,-1,thigh+1,seatD-1],[353,side*thigh,0,thigh,thigh+6]])
    if(!shoes)add(skin,[[592,side*29,0,10,12],[608,side*31,10,13,24],[621,side*33,16,15,34],[629,side*33,16,14,33]])
    else if(heeled){
      // A raised heel and the ball of the foot touch the floor separately.
      // Keep the instep above the arch so there is daylight below the shoe.
      const color=palette[shoes.color],wedge=shoes.kind==="Wedges"
      const shoe=(tone:string,profile:[number,number,number,number][])=>{
        add(tone,profile.map(([y,z,width,depth])=>[y,side*(29+Math.max(z,0)*.14),z,width,depth]))
      }
      shoe(skin,[[581,0,10,12],[590,1,11,13],[598,5,11,16],[605,14,11,14],[615,25,13,14],[622,34,13,10]])
      // Heel counter and slingback strap around each ankle.
      shoe(color,[[589,0,11.6,13.4],[592,1,12,14.1],[594,1,12,14.3]])
      shoe(color,[[592,-8,10,5],[599,-4,12,10],[604,0,12,12],[607,3,10,10]])
      oval("#c7a370",side*40,592,4,2,2.5,3)
      if(wedge)shoe(color,[[603,0,12,13],[617,10,13,23],[628,16,14,29],[632,18,13,30]])
      else{
        shoe(color,[[603,-6,8,8],[609,-7,4,5],[622,-8,2.1,2.6],[632,-8,2,2.3]])
        shoe("#27252b",[[629,-8,2.2,2.6],[632,-8,2.3,2.7]])
      }
      shoe(color,[[600,2,12,14],[605,8,12,14],[611,16,11,10],[620,24,13,9],[628,32,14,11]])
      shoe(color,[[610,32,4,3],[613,33,12,9],[618,35,15,15],[624,36,16,20],[628,36,16,21]])
      shoe(color,[[627,36,16,21],[630,36,16,20],[632,35,15,16]])
    }else {
      const color=palette[shoes.color],boot=shoes.kind==="Boots"
      const low=["Ballet flats","Sandals","Mules"].includes(shoes.kind)
      const foot=side*31
      if(low)add(skin,[[586,side*29,0,10,12],[606,foot,8,12,21],[621,foot,17,14,31]])
      add(color,[[boot?545:low?603:587,foot,1,boot?20:16,boot?20:16],[608,foot,11,18,29],[615,foot,18,19,40],[625,foot,19,20,41]],{...cloth(shoes),shoe:true})
      add(["Trainers","Sneakers","Running shoes","Canvas shoes"].includes(shoes.kind)?"#e6e4dc":"#302f32",[[622,foot,19,20,42],[628,foot,19,20,42],[632,foot,19,18,40]])
    }
  }
  let hipShell:Ring[]=[]
  if(lower&&bottom){
    const c=palette[bottom.color],m=lower,hem=m.hem
    const z=waistD+3+m.pad*.48,seat=seatD+4+m.pad*.58
    const rings:Ring[]=[[256,0,0,m.waist,z],[275,0,-1,(m.waist+m.hip)*.5,(z+seat)*.5],[308,0,-2,m.hip+3,seat],[327,0,-1,m.hip+4,seat]]
    if(m.skirt){
      hipShell=[...rings,[hem,0,0,m.outer,seat+(m.outer-m.hip)*.68]]
      add(c,hipShell,cloth(bottom))
    }
    else{
      hipShell=[...rings,[380,0,0,m.hip+6,seat],[430,0,0,Math.max(m.hip,m.outside),seat]]
      const fabric={...cloth(bottom),trousers:m.hip+4}
      add(c,[...rings,[340,0,0,m.hip+2,seat-4],[353,0,0,m.hip-6,seat-15]],{...fabric,waistband:true})
      for(const side of [-1,1]){
        const radius=(m.hip+3)*.5
        const mid=(m.outside+m.inner)*.5,legWidth=(m.outside-m.inner)*.5
        const leg:Ring[]=[[319,side*radius,-1,radius,seat-4],[346,side*radius,0,radius,seat-4],[380,side*(radius+1),0,radius+1,radius+7]]
        const knee=side*Math.max(29,legWidth+4)
        if(!m.short)leg.push([452,knee,2,Math.max(17,legWidth),Math.max(21,legWidth+1)],[500,knee,-1,Math.max(18,legWidth),Math.max(21,legWidth+1)])
        leg.push([hem,side*mid,0,legWidth,legWidth+2])
        add(c,leg,fabric)
        if(m.legRoll)add(c,[[hem-13,side*mid,0,legWidth+2,legWidth+4],[hem,side*mid,0,legWidth+3,legWidth+5]])
      }
    }
  }
  let shirt:Ring[]=[]
  for(const [garment,m] of [[top,upper],[coat,over]] as const){
    if(!garment||!m)continue
    const c=palette[garment.color]
    const pad=m.pad*.63+(m.layer?9:4)
    const end=m.one||m.tuck?256:m.hem
    const rings:Ring[]=[[118,0,0,21,21+m.pad*.2],[136,0,0,m.cuff?a+3:Math.min(a,35),29+pad],
      [164,0,0,m.under,chestD+pad],[190,0,1,m.under,chestD+pad],[222,0,0,(m.under+m.waist)*.5,(chestD+waistD)*.5+pad]]
    if(end>258)rings.push([256,0,0,m.waist+1,waistD+pad+(m.tuck?0:4)])
    const tail=m.one?waistD+3+m.pad*.48:end<265?waistD+pad:seatD+pad+4
    if(end>331)rings.push([309,0,-1,m.hip+5,tail])
    rings.push([end,0,0,end<265?m.waist:m.hemSide+4,tail])
    let shell=rings
    if(!m.tuck&&!m.one&&end>256){
      if(hipShell.length)shell=drape(shell,hipShell,m.layer?3:1.6)
      if(has("Belt")){
        const radius=(lower?.waist??w)+6,depth=waistD+10+(lower?.pad??1)*.55
        shell=drape(shell,[[256,0,0,radius,depth],[274,0,0,radius,depth]],1)
      }
    }
    if(m.layer&&shirt.length)shell=drape(shell,shirt,2)
    if(!m.layer)shirt=shell
    add(c,shell,{...cloth(garment),bodice:true,one:m.one,cut:(x,y,z)=>{
      if(z<=0)return false
      const gap=m.layer?(m.closure==="open"?m.opening:Math.max(0,21*(m.clasp-y)/(m.clasp-117))):m.collar?Math.max(0,20*(m.neckline-y)/(m.neckline-117)):0
      return Math.abs(x)<gap||!m.layer&&y<134-x*x*.03||m.front&&y>=256+(end-256)*Math.min(1,Math.pow(Math.abs(x)/(m.hemSide*.78),1.7))
    }})
    if(!m.cuff||coat&&garment!==coat)continue
    for(const side of [-1,1]){
      const radius=Math.max(armR+3+m.pad*.62,m.halfCuff)
      const sleeve:Ring[]=[[131,side*(a-8),0,8,12],[142,side*(a-3),0,radius-2,radius],[160,side*a,0,radius,radius+2]]
      if(m.cuff>250)sleeve.push([235,side*(r-6),-3,radius-2,radius])
      sleeve.push([m.cuff,side*m.armEnd,m.cuff>250?5:0,m.halfCuff,m.halfCuff+2])
      add(c,sleeve,cloth(garment))
    }
    if(garment.kind==="Hoodie")oval(c,0,147,-chestD,41,42,21,{folds:true})
  }
  for(const q of items.filter(t=>t.group==="Accessories")){
    const k=q.kind,c=palette[q.color],mat=cloth(q)
    if(k==="Sunglasses"){
      for(const side of [-1,1]){
        oval("#27232a",side*13,66,p.portrait?36:31,13,8,5,mat)
        oval(c,side*27,64,16,2,2,21)
      }
      oval(c,0,64,p.portrait?40:34,6,2,2)
    }else if(k==="Cap"||k==="Hat"){
      add(c,[[13,0,-2,8,12],[17,0,-2,23,25],[28,0,0,32,36],[44,0,0,34,38],[48,0,0,34,37]],mat)
      oval(c,0,46,k==="Hat"?0:33,k==="Hat"?51:30,3,k==="Hat"?55:27)
    }else if(k==="Hijab"){
      add(c,[[15,0,0,10,11],[25,0,0,28,32],[46,0,0,37,42],[96,0,-2,37,37],[143,0,0,52,49],[170,0,0,39,58]],{...mat,cut:(x,y,z)=>z>0&&y>34&&y<110&&Math.abs(x)<25-(y-67)**2*.005})
    }else if(k==="Belt"){
      const radius=(lower?.waist??w)+4,d=waistD+6+(lower?.pad??1)*.55
      add(c,[[259,0,0,radius,d],[273,0,0,radius+1,d+1]],mat)
      oval("#c5b9a3",0,266,d,10,7,2)
    }else if(k==="Scarf"){
      oval(c,0,126,0,37,23,36,mat);oval(c,14,169,chestD+12,13,52,8,mat)
    }else if(k==="Tie"||k==="Jewelry"){
      const length=k==="Tie"?245:169
      add(c,[[132,0,29,7,7],[151,0,chestD+8,5,6],[length-9,0,chestD+10,9,5],[length,0,chestD+10,1,1]],mat)
    }else if(k==="Handbag"||k==="Bag"){
      // Hang the bag clear of the thigh. The handle stays at the palm as
      // hips, wrist position and the width of the trouser legs change.
      const hand=k==="Handbag",y=hand?390:287
      const x=hand?-Math.max(r+16,(lower?.hip??h)+26):w+12,z=hand?seatD*.56+8:seatD+7
      add(c,[[y-19,x,z,29,6],[y-14,x,z,32,9],[y+8,x,z,37,13],[y+22,x,z,36,13],[y+34,x,z,30,10],[y+40,x,z,20,7],[y+42,x,z,8,3]],mat)
      if(hand)for(const side of [-1,1])add(c,[[348,-r,10,3,3],[352,-r+side*9-3,14,3,3],[362,(x-r)/2+side*18,(z+14)/2,2.5,3],[y-13,x+side*26,z,3,3]])
      else add(c,[[136,-a*.7,26,4,5],[176,-26,chestD+13,5,6],[268,x,seatD+10,5,6]])
    }else{
      const x=(k==="Watch"&&styling.watch!=="right"?1:-1)*r
      add(c,[[312,x,6,12,13],[325,x,6,12,13]],mat)
      if(k==="Watch")oval("#dedbd3",x,318,19,9,9,3,mat)
    }
  }
  return {parts,head,headEnd,scale:s.scale}
}

// Orthographic ray/ellipse intersections. A shared depth buffer lets the
// near arm, shoes, hair and bag occlude different parts as the model turns.
export function renderTurn(model:ReturnType<typeof mannequin>,degrees:number,textures:Map<string,Texture>,frame:Texture,depth:Float32Array,view=660){
  const {width,height,data}=frame
  const f=height/view,t=degrees*Math.PI/180,sin=Math.sin(t),cos=Math.cos(t)
  const fy=view===660?f*model.scale:f,offset=view===660?630*(f-fy):0
  depth.fill(-Infinity);data.fill(0)
  for(const part of model.parts){
    const tex=part.texture?textures.get(part.texture):undefined
    const [red,green,blue]=tex?.fabric?rgb(tex.fabric):part.color
    for(let j=1;j<part.rings.length;j++){
      const a=part.rings[j-1],b=part.rings[j]
      const start=Math.max(0,Math.ceil(a[0]*fy+offset)),end=Math.min(height,Math.ceil(b[0]*fy+offset))
      if(end<=start)continue
      for(let py=start;py<end;py++){
        const y=(py-offset)/fy,k=(y-a[0])/(b[0]-a[0])
        const cx=a[1]+(b[1]-a[1])*k,cz=a[2]+(b[2]-a[2])*k
        const rx=a[3]+(b[3]-a[3])*k,rz=a[4]+(b[4]-a[4])*k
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
          const pattern=part.pattern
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
            if(Math.abs(y-165+x*x*.001)<.8)light*=.91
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
