import {hasYoke} from "./cloth-response"
import {bustRise,frontOffset} from "./bust"
import {neckLine,layerGap} from "./top-pattern"
import {neckEdge} from "./dress-pattern"
import type {Surface} from "./turn"
import type {Form} from "./sculpt"
import {clamp} from "./closet"

// Sample the Blender shape keys in sewing-pattern coordinates. Their columns
// wrap around the pattern. One shape can serve a short or long cut
// without scaling a print or sliding a neckline.
export function foldField(form:Form|undefined,s:Surface){
  if(!form||!s.sewn)return
  const name=s.inseam?"Twill":s.bodice?s.sewn.collar?"Poplin":"Jersey":s.joint==="arm"?"Sleeve":"Skirt"
  return form.get(name)?.folds
}
export function morph(map:Float32Array,around:number,down:number,channel:number){
  const x=around*40,y=clamp(down,0,1)*40
  const col=Math.floor(x),row=Math.min(Math.floor(y),39)
  const i=(row*40+col%40)*2+channel,j=(row*40+(col+1)%40)*2+channel
  const fx=x-col,fy=y-row
  return (1-fy)*((1-fx)*map[i]+fx*map[j])+fy*((1-fx)*map[i+80]+fx*map[j+80])
}
type XYZ=[number,number,number]
type Write=(p:XYZ,tint:number,print:number)=>number
type Tri=(i:number,j:number,k:number)=>void
export function finishPanel(s:Surface,write:Write,tri:Tri){
  const g=s.sewn
  if(!g)return
  const rings=s.rings
  const end=rings.at(-1)![0]
  const side=Math.sign(rings[0][1])
  // Trace the panel envelope after the layer clearances have been calculated.
  function at(y:number){
    let i=1
    while(i<rings.length-1&&rings[i][0]<y)i++
    const a=rings[i-1],b=rings[i]
    const t=clamp((y-a[0])/(b[0]-a[0]||1),0,1)
    return {cx:a[1]+(b[1]-a[1])*t,cz:a[2]+(b[2]-a[2])*t,rx:a[3]+(b[3]-a[3])*t,rz:a[4]+(b[4]-a[4])*t}
  }
  function face(x:number,y:number,ease=1,back=false):XYZ{
    const {cx,cz,rx,rz}=at(y)
    const cos=Math.sqrt(Math.max(.02,1-((x-cx)/rx)**2))
    const lift=s.bust&&!back?frontOffset(s.bust,bustRise(s.bust,y),x,cos):0
    return [x,y,cz+(back?-1:1)*(ease+rz*cos)+lift]
  }
  function around(theta:number,y:number,raise=.75):XYZ{
    const {cx,cz,rx,rz}=at(y)
    const x=cx+(rx+raise)*Math.sin(theta),cos=Math.cos(theta)
    const lift=s.bust?frontOffset(s.bust,bustRise(s.bust,y),x,cos):0
    return [x,y,cz+(rz+raise)*cos+lift]
  }
  function ribbon(n:number,m:number,fn:(s:number,t:number)=>XYZ,shade:(s:number,t:number)=>number,amount=0){
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const q=write(fn(i/n,j/m),shade(i/n,j/m),amount)
      if(!i||!j)continue
      tri(q-n-2,q-1,q-n-1);tri(q-n-1,q-1,q)
    }
  }
  const edge=(_:number,v:number)=>v===0?.69:v===1?.79:1.09
  function piping(y:number,width:number,raise:number){
    ribbon(42,3,(u,v)=>around(u*2*Math.PI,y-width*v,raise+.26*Math.sin(Math.PI*v)),edge)
  }
  if(s.inseam){
    const sign=s.inseam
    const denim=s.material==="Jeans"
    // Sew the waistband on the shared torso, once across both panels.
    if(sign>0&&(s.covered??0)<267){
      piping(269,12,1.3)
      if(denim||s.material==="Chinos"||s.material==="Cargo pants"){
        for(const a of [-2.35,-.67,.67,2.35,Math.PI]){
          ribbon(3,6,(u,v)=>around(a+(u-.5)*.095,256+v*16,2.3+.55*Math.sin(Math.PI*v)),(u,v)=>u===0||u===1?.7:1.06)
        }
      }
    }
    const athletic=s.material==="Athletic shorts",sweats=s.material==="Joggers"
    if(sweats||athletic){
      // Welt at the hem and two short, independent drawcord ends.
      ribbon(32,4,(u,v)=>{
        const a=2*Math.PI*u
        const f=clamp((Math.sin(a)*sign-.76)/.24,0,1)
        const slit=athletic?7*f*f*(3-2*f):0
        return around(a,end-1-v*(sweats?12:4)-slit,1.16+.36*Math.sin(Math.PI*v))
      },
        (u,v)=>v===0||v===1?.64:.98+.07*Math.cos(2*Math.PI*u*12))
      if((s.covered??0)<265){
        ribbon(3,13,(u,v)=>face(sign*(4+4*v+2*Math.sin(v*4))+(u-.5)*1.9,263+v*(sign<0?34:27),2.45),
          (u,v)=>v>.89?.56:u===0?.87:1.48)
      }
      if(athletic){
        ribbon(3,14,(u,v)=>around(sign*(1.48+.105*u),349+(end-351)*v,1.5),u=>u===0||u===1?.72:1.46)
      }
    }
    if(s.material==="Leggings"&&sign===1&&(s.covered??0)<268){
      ribbon(40,4,(u,v)=>around(u*2*Math.PI,272+8*Math.cos(u*2*Math.PI)+v*2,1.18),edge)
    }
    if(s.material==="Linen trousers"&&(s.covered??0)<272){
      ribbon(6,12,(u,v)=>face(sign*(at(282).rx*(.38+.12*u)-v*2),269+v*58,1.6+2.7*Math.sin(u*Math.PI)*(1-v)),
        (u,v)=>1+(1-v)*(u<.22?-.31:u>.78?-.11:.13))
    }
    if(s.material==="Cargo pants"&&end>440){
      // Side bellows pocket with gusset, folded flap and stitched edges.
      const pocket=(u:number,v:number,lid:boolean):XYZ=>{
        const y=lid?366+v*(11+5*Math.sin(u*Math.PI)):369+v*48
        const phi=sign*(.71+1.26*u)
        const pocketLift=2.1+Math.sin(u*Math.PI)*3.6
        return around(phi,y,pocketLift*(lid?1:.93)+
          (lid?1.45:Math.sin(v*Math.PI)*.5-1.25*Math.exp(-(((u-.52)*16)**2))))
      }
      ribbon(18,14,(u,v)=>pocket(u,v,false),(u,v)=>u===0||u===1||v===1?.58:u===.5?.72:.98,.33)
      ribbon(18,4,(u,v)=>pocket(u,v,true),(_,v)=>v===1?.58:v===0?.77:1.14,.34)
    }
    if((s.covered??0)<293&&s.material!=="Leggings"&&!sweats&&!athletic){
      const hip=at(290).rx
      ribbon(18,2,(u,v)=>face(sign*hip*(.53+.36*u),273+23*u+v*1.5,1.35),edge)
      if(sign===1){
        ribbon(3,13,(u,v)=>face(2.5+u*1.9-3*v**4,270+47*v,1.25),u=>u<.34?.71:1.06)
        ribbon(6,6,(u,v)=>face((u-.5)*6*Math.sqrt(1-(v*2-1)**2),259+v*6,2.35),()=>.55)
      }
    }
    if(denim&&(s.covered??0)<326){
      const hip=at(309).rx
      // A small turned-under edge throws a shadow even in a rear view.
      ribbon(12,13,(u,v)=>{
        if(sign>0)u=1-u
        const start=Math.max(290+u*3,(s.covered??0)-4)
        const x=sign*hip*(.22+u*.52),y=start+(Math.max(start+1,329+u*3-Math.abs(u-.5)*15)-start)*v
        return face(x,y,.85+.7*Math.sin(Math.PI*u)*Math.sin(Math.PI*v),true)
      },(u,v)=>u===0||v===0||u===1||v===1?.61:v<.14||v>.9?1.2:.96)
      if((s.covered??0)<286)ribbon(24,2,(u,v)=>face(sign*hip*(.05+u*.79),288-9*u+v*1.7,1.4,true),edge)
    }
    return
  }
  if(s.joint==="arm"){
    piping(end-.7,g.rolled?12:end>250?9:4,.88)
    return
  }
  if(!s.bodice){
    if(!g.one&&s.joint==="torso"&&rings[0][0]===256&&(s.covered??0)<267)piping(269,12,1.14)
    return
  }
  if(g.one){
    const kind=s.material??""
    const wrap=kind==="Maxi dress",jump=kind==="Jumpsuit",tie=kind==="Romper"
    const span=kind==="Midi dress"||kind==="Sundress"?26:kind==="Abaya"?21:23
    ribbon(48,3,(u,v)=>{
      const x=(2*u-1)*span
      const y=Math.max(118,neckEdge(kind,x))+v*(wrap?6:jump?8:3.1)
      return face(x,y,1.5+.72*Math.sin(Math.PI*v))
    },edge,.34)
    if(wrap||jump){
      for(const sign of [-1,1]){
        ribbon(9,19,(u,v)=>{
          const y=120+45*v
          const x=(1-v)*20+u*(jump?8+10*Math.sin(v*Math.PI):5)
          return face(sign*x,y,1.6+3.7*Math.sin(Math.PI*u))
        },edge,.14)
      }
      if(wrap)ribbon(5,29,(u,v)=>face(-v*at(163+v*80).rx*.88-u*5.4,163+v*80,1.5+Math.sin(u*Math.PI)),edge,.14)
    }
    if(kind!=="Abaya"&&kind!=="Evening dress"){
      const wide=tie||jump||wrap
      piping(256,wide?14:5,wide?2.2:1.4)
      if(tie){
        for(const sign of [-1,1])ribbon(12,6,(u,v)=>{
          return face(10+sign*21*u,249-sign*u*4+(v-.5)*(6+u*7),4+5*Math.sin(u*Math.PI))
        },edge,.13)
        ribbon(5,5,(u,v)=>face(4+u*11,243+v*12,6+1.6*Math.sin(u*Math.PI)),edge,.1)
      }
      if(jump)for(const sign of [-1,1]){
        ribbon(2,11,(u,v)=>face(sign*(10+u*2),243+v*12,4),()=>1.7)
        ribbon(11,2,(u,v)=>face(22*u-11,249+sign*(6+2*v),4),()=>1.85)
      }
    }
    return
  }
  const kind=s.material??""
  if(kind==="Hoodie"){
    // Twin drawcords and an inset pouch following the bent front.
    for(const h of [-1,1]){
      ribbon(5,20,(u,v)=>{
        const y=130+v*(h>0?48:57)
        return face(h*(13+3*Math.sin(v*3))+2.6*(u-.5),y,3.5+Math.sin(u*Math.PI)+Math.sin(v*Math.PI)*1.7)
      },(u,v)=>v>.885?.54:u<.21?.73:1.41)
    }
    if(!g.tuck&&!g.front)ribbon(22,10,(u,v)=>{
      const w=Math.min(42,at(end-22).rx*.75)
      return face((u*2-1)*w*(.69+.31*v),end-71+v*51,1.6+Math.sin(Math.PI*u)*Math.sin(Math.PI*v)*3.8)
    },(u,v)=>v===0||v===1||u===0||u===1?.72:u<.06||u>.94?1.2:1.01,.25)
  }
  if(!g.front&&!g.tuck&&(kind==="Hoodie"||kind==="Sweater"||kind==="Jacket"||kind==="Cardigan")){
    const opening=g.layer&&g.closure==="open"?Math.asin(Math.min(.9,layerGap(kind,end,g.opening)/at(end).rx)):0
    ribbon(58,4,(u,v)=>around(opening+u*(Math.PI*2-opening*2),end-1-11*v,1.26+Math.sin(v*Math.PI)*.48),
      (u,v)=>v===0||v===1?.73:1.02+.09*Math.sin(u*Math.PI*47))
  }
  const gap=(y:number)=>g.layer?(g.closure==="open"?layerGap(kind,y,g.opening):Math.max(0,21*(g.clasp-y)/(g.clasp-117))):g.collar?Math.max(0,20*(g.neckline-y)/(g.neckline-117)):0
  if(g.collar){
    // Shirt collar stand, left and right leaves, and folded lapels.
    const lapel=["Blazer","Suit & tie","Coat"].includes(s.material??"")
    const leaf=kind!=="Cardigan"&&(!g.layer||lapel||kind==="Denim jacket"||!g.zip)
    ribbon(36,4,(u,v)=>{
      const theta=.76+u*(Math.PI*2-1.52)
      const y=115+9*v+2*Math.cos(theta)
      return around(theta,y,1.8+v*1.4)
    },edge)
    for(const h of [-1,1]){
      if(leaf)ribbon(12,16,(u,v)=>{
        if(h<0)u=1-u
        const y=119+u*11+v*(lapel?64-22*u:kind==="Camp shirt"?34-8*u:kind==="Polo shirt"?23-6*u:28-6*u)
        const x=g.layer&&g.closure==="open"?gap(y)+.9+(lapel?24:17)*u+v*(lapel?-1:3)-v*u*7:19+14*u+v*((lapel?-14:-12)+u*(lapel?-2:8))
        return face(h*Math.max(x,gap(y)+.5),y,1+3*Math.sin(u*Math.PI)+2.3*v)
      },(u,v)=>u===0||u===1||v===1?.65:1.06+.13*Math.sin(u*Math.PI),.16)
      if(g.layer||s.material!=="Polo shirt"&&s.material!=="Suit & tie"){
        ribbon(3,53,(u,v)=>{
          if(h<0)u=1-u
          const y=123+v*(end-124)
          return face(h*(gap(y)+u*(kind==="Cardigan"?7:g.layer?4.4:2.8)),y,1+.8*Math.sin(u*Math.PI))
        },(u,v)=>u===0?.58:u===1?.76:1.01,.21)
      }
    }
    if(g.zip){
      const open=g.closure==="open"
      const start=open?135:g.clasp
      for(const h of open?[-1,1]:[1]){
        ribbon(3,60,(u,v)=>{
          const y=start+(end-start-7)*v
          return face(h*((open?gap(y):0)+(u-.5)*2.8),y,2.35)
        },(_,v)=>Math.round(v*60)%2?.76:1.58)
      }
      const y=open?end-21:start
      ribbon(3,5,(u,v)=>face((open?gap(y):0)+(u-.5)*5.1,y+v*12,3.6+v*2.1),(u,v)=>v===1||u===1?.61:1.84)
    }
    if(kind==="Denim jacket"||kind==="Overshirt"||kind==="Camp shirt"){
      for(const sign of kind==="Camp shirt"?[1]:[-1,1]){
        const lid=kind!=="Camp shirt"
        const start=lid?161:167
        const center=Math.max(gap(start)+16,at(start).rx*.54)
        ribbon(9,9,(u,v)=>face(sign*(center+(u-.5)*24),start+v*32-Math.abs(u-.5)*v*8,1.58+v*.88),
          (u,v)=>u===0||u===1||v===1?.67:v===0?1.18:1.025,.35)
        if(lid)ribbon(10,4,(u,v)=>face(sign*(center+(u-.5)*26),start-3+v*(12-8*Math.abs(u-.5)),2.86),
          (_,v)=>v===1?.64:1.11,.22)
      }
    }
    if(kind==="Coat"||kind==="Blazer"||kind==="Jacket"||kind==="Cardigan"){
      for(const h of [-1,1])ribbon(16,5,(u,v)=>{
        const y=Math.min(end-42,249)+v*7-u*(kind==="Jacket"?23:3)
        const x=Math.max(gap(y)+3,at(y).rx*.46)+u*at(y).rx*.36
        return face(h*x,y,2.43)
      },edge,.14)
    }
    if(!g.zip&&s.material!=="Suit & tie"){
      const start=g.layer?Math.max(155,g.clasp+6):g.neckline+8
      for(let y=start;y<Math.min(end-9,s.material==="Polo shirt"?195:end);y+=31){
        const x=g.layer&&g.closure==="open"?gap(y)+3.8:0
        ribbon(10,3,(u,v)=>face(x+Math.cos(u*2*Math.PI)*v*2.15,y+Math.sin(u*2*Math.PI)*v*2.15,2.9-v*v),
          (u,v)=>v===1?.46:1.33)
      }
    }
    if(hasYoke(kind))ribbon(32,2,(u,v)=>face((u-.5)*1.72*at(156).rx,155+4*Math.sin(Math.PI*u)+1.8*v,1.75,true),edge)
  }else if(!g.one){
    // Rib-knit neck binding follows the actual cut rather than a decal.
    ribbon(44,4,(u,v)=>{
      const x=(u-.5)*47
      return face(x,Math.max(118,neckLine(kind,x))+v*(g.cuff?4.2:2.8),1.1+.7*Math.sin(Math.PI*v))
    },(_,v)=>v===0?.68:v===1?.83:1.06,.28)
    if(kind!=="Camisole")ribbon(31,4,(u,v)=>around(1.51+u*(Math.PI*2-3.02),117+v*4.1,1.5),edge)
  }
}
