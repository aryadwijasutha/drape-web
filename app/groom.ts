import {lowerFace} from "./face-options"
import type {Profile} from "./closet"
import type {Ring,Surface} from "./turn"

// Indices 0–9 and colors 0–5 are persisted in older closets.
export const cuts=["Sweep","Crop","Coils","Waves","Bob","Bun","Buzz","Center part","Fade","Long","Bald","High fade","Quiff","Pixie","Shag","Afro","Bangs","Ponytail","Twin braids","Locs","Double buns","Mullet","Slick back","Loose waves"]
export const families=["Short","Short","Short","Long","Medium","Tied","Short","Medium","Short","Long","Short","Short","Short","Short","Medium","Medium","Medium","Tied","Tied","Long","Tied","Medium","Short","Long"]
export const shades=["#25242a","#53342a","#855536","#b67247","#d8b57b","#969698","#3b211e","#943f31","#e8d7b5","#cccbd0","#56384a","#233b51"]
export const shadeNames=["Black","Chestnut","Brown","Copper","Blond","Gray","Espresso","Auburn","Champagne","Silver","Plum","Midnight"]
export const beards=["Clean","Stubble","Moustache","Goatee","Short boxed","Full beard","Long beard","Chin strap"]
export const facial=(p:Profile)=>p.beard?p.facial??4:0
export const tone=(p:Profile)=>shades[p.beardTone??p.hair]
type Add=(c:string,r:Ring[],s?:Partial<Surface>)=>void
type Oval=(c:string,x:number,y:number,z:number,w:number,h:number,d:number,s?:Partial<Surface>)=>void
const fiber={fiber:true}
const {sin,cos,PI,abs,max}=Math
const mix=(a:string,b:string,t:number)=>"#"+a.slice(1).match(/../g)!.map((chunk,i)=>Math.round(parseInt(chunk,16)*(1-t)+t*parseInt(b.slice(1+2*i,3+2*i),16)).toString(16).padStart(2,"0")).join("")

// Each lock has a tapered elliptical section. A narrow offset ridge gives it a
// highlight that rotates with the head. The hat masks the exposed crown.
export function styledHair(style:number,hair:string,skin:string,hat:boolean,chest:number,add:Add,oval:Oval,skull=1){
  if(style===10)return
  const dark=mix(hair,"#0f0e14",.21),light=mix(hair,"#fff4dc",.125)
  function lock(start:number,end:number,n:number,fn:(t:number)=>number[],ridge=true,tint=hair){
    const rows:Ring[]=[],gloss:Ring[]=[]
    for(let j=0;j<=n;j++){
      const t=j/n,y=start+(end-start)*t,[x,z,w,d]=fn(t)
      rows.push([y,x*skull,z,max(w,.22),max(d,.22)])
      if(j>0&&j<n)gloss.push([y,x*skull+w*.13,z+d-.24,.17+.25*sin(PI*t),.47])
    }
    add(tint,rows,fiber)
    if(ridge&&gloss.length>1)add(light,gloss,fiber)
  }
  const crop=style===11||style===12||style===22
  const tied=style===17||style===18||style===20
  const fringe=style===14||style===16||style===21
  const lift=hat?0:style===15?8:crop?1:3
  const color=style===8?mix(hair,skin,.32):style===11||style===6?mix(hair,skin,style===6?.28:.54):dark
  add(color,[[18-lift,0,-5,7,8],[23-lift,0,-5,19,24],[33-lift,0,-4,26*skull,32],
    [44,0,-4,(29+lift*.45)*skull,36+lift],[56,0,-6,(29+lift*.4)*skull,36+lift],[69,0,-9,27*skull,33],
    [82,0,-14,24*skull,25],[94,0,-17,18,16],[99,0,-16,9,11]],
    {fiber:true,construction:"hair"+style,cut:(x,y,z)=>z>0&&y>(fringe?50:41)+.028*x*x&&z>19-(y-50)*.48||y>64&&z>6})
  for(const s of [-1,1]){
    add(color,[[33,20*s*skull,1,6,16],[48,25*s*skull,8,5.7,16],[59,26*s*skull,10,4.2,10],[crop?65:73,26*s*skull,8,.6,3]],fiber)
  }
  if(!hat&&style!==6){
    if(style===15){
      // Even spherical sampling over a cropped, rounded silhouette.
      for(let i=0;i<97;i++){
        const a=i*2.399963,t=Math.acos(1-(i+.5)*1.62/97),v=sin(t)
        const x=37*v*cos(a),z=43*v*sin(a),y=39-29*cos(t)
        if(z>15&&y>41+.012*x*x)continue
        const r=6+2.5*(.5+.5*sin(i*17))
        oval(i%4===0?dark:hair,x,y,z-5,r,r,r,fiber)
      }
    }else if(style===8){
      // A low taper with a textured forward fringe above the faded temples.
      for(let i=-9;i<=9;i++){
        const a=i/9
        lock(12+11*a*a+1.7*sin(i*3),47+2.2*sin(i*5)+1.3*cos(i*2),13,t=>{
          const k=sin(PI*t)
          return [a*(24+3*k)+4*k,1+34*t+11*k-15*a*a,1.1+4.25*k**.7,1.45+7*k**.7]
        },i%2===0,i%4===0?dark:hair)
      }
      for(const side of [-1,1])add(dark,[[24,side*17,-8,5,10],[34,side*23,-5,5.8,20],[44,side*25,-5,5.2,23],[54,side*27,-6,2.5,20],[59,side*27,-8,.5,13]],fiber)
    }else if(crop){
      const height=style===11?16:style===12?7:13
      // Fill the roots underneath the sweep, above the clipped temples.
      add(dark,[[height+1,0,-6,6,8],[height+5,0,-6,15,18],[height+12,0,-5,24,27],
        [height+18,0,-5,26,32],[41,0,-5,25,28]],fiber)
      for(let i=-8;i<=8;i++){
        const a=i/8
        lock(height+10*a*a+1.4*sin(i*3),42+7*a*a+1.25*cos(i*4),12,t=>{
          const k=sin(PI*t)
          const curl=1.32*sin(2*PI*t+i*.48)*k
          return style===22?[a*(26+2*k)+curl,-9+39*t+14*k-a*a*10,1.25+4.35*k,.85+5*k]:
            [a*(23+3*k)-(style===12?7:1)*k+curl,-2+34*t+14*k-a*a*12,1.31+4.23*k,.91+7*k]
        },style!==11&&i%2===0,i%4===0?dark:hair)
      }
    }else{
      for(let i=-9;i<=9;i++){
        const a=i/9,fan=style===13?-13:style===16?1:style===19?3*a:9*a
        const tip=style===16?54+.9*sin(i*12):fringe?53+4*abs(a)+2.5*sin(17*i):style===13?47-7*a+2*sin(i*3):tied?41+9*a*a:44+11*abs(a)
        lock(14+12*a*a+sin(i*2),tip,10,t=>{
          const k=sin(t*PI),wave=fringe&&style!==16?1.7*sin(6*t+i):0
          return [a*(23+4*t)+fan*k+wave,7+27*t+8*k-14*a*a,.45+5.4*k**.56,.56+6*k**.55]
        },i%2===0,i%5===0?dark:hair)
      }
    }
    if(style===20)for(const s of [-1,1]){
      oval(dark,s*28,25,-19,17,17,18,fiber)
      for(let i=0;i<7;i++)oval(hair,s*28+10*cos(i*.9),24+10*sin(i*.9),-14,6,6,10,fiber)
    }
    if(style===17){
      oval(hair,0,35,-37,13,10,10,fiber)
      for(let i=-4;i<=4;i++)lock(32+abs(i),153+7*sin(i),18,t=>[i*(1+2.5*t)+sin(6*t)*5,-39-18*sin(2.3*t)-4*cos(i),2+5*sin(PI*t)**.6,2+8*sin(PI*t)],i%2===0)
    }
  }
  if(style===18)for(const side of [-1,1]){
    const braid=(t:number)=>[side*(28+6*t+2*sin(PI*t)),-6+Math.min(1,t*1.6)*(chest+17)]
    for(let j=0;j<3;j++)lock(46,174,54,t=>{
      const [x,z]=braid(t),a=t*34+j*2.094,r=4.5-1.8*t
      return [x+r*sin(a),z+r*cos(a),r+1.2,r+1.4]
    },false,j===0?dark:hair)
    const [x,z]=braid(1)
    oval("#252638",x,174,z,6,3,6,fiber)
    add(hair,[[175,x,z,4,4],[183,x,z,6,6],[189,x+side*2,z,1,2]],fiber)
  }
  if(style===14||style===16||style===19||style===21||style===23){
    const loc=style===19,wave=style===23
    const end=style===14?130:style===16?114:loc?171:style===21?145:207
    const n=loc?21:17
    for(let j=0;j<n;j++){
      const arc=style===21?1.05:loc?2.36:style===16?1.95:2.00
      const a=-arc+arc*2*j/(n-1),front=Math.cos(a)<.28
      const stop=end+(style===16?1:8)*sin(j*11)+(style===16?0:5)*cos(j*2)
      lock(29+5*cos(j),stop,loc?20:17,t=>{
        const ripple=style===16?0:sin(t*14+j*.71)
        const x=sin(a)*(25+9*t+(wave?6:2)*ripple+4*sin(PI*t))+(loc&&front?Math.sign(a)*6*t:0)
        const z=-cos(a)*(26+12*sin(PI*t))-4+(style===16?0:Math.max(0,t-.43)*(front?chest*1.41:-chest*.65))
        const width=loc?4.25+.51*sin(t*44):style===16?6.9:1+8.5*sin(t*PI)**.38
        return [x,z,width,width*(front?1.32:1.14)]
      },j%2===0,j%4?hair:dark)
    }
  }
}

// Match the jaw and keep a cutout around both lips. A moustache and beard
// can have independent silhouettes without flattening the face beneath them.
export function facialHair(p:Profile,skin:string,woman:boolean,add:Add){
  const kind=facial(p)
  if(!kind)return
  const hair=tone(p),stubble=kind===1,goatee=kind===3,strap=kind===7
  const dark=stubble?mix(skin,hair,.35):mix(hair,"#201513",.11)
  const full=kind===5||kind===6,extra=kind===6?16:kind===5?6:0
  const w=woman?.9:1,dy=woman?-1.55:0,z=woman?.7:0
  const jaw=(rows:Ring[])=>rows.map(([y,x,a,r,d]):Ring=>{
    const shape=lowerFace(p.portrait?0:p.faceShape,y+dy)
    return [y+dy+shape.dy,x*w*shape.wide,a+z,r*w*shape.wide,d]
  })
  if(kind!==2){
    const rows:Ring[]=[[68,0,-.2,26.7,32.4],[75,0,.6,26.3,31.7],[81,0,3,24.6,28.4],
      [87,0,6.5,22.8,24.6],[92,0,9.7,20.8,20.9],[96,0,13,17.1,18.4],
      [100,0,16,12.3,14.9],[103,0,17,7,10],[104,0,17,3,5]]
    if(!stubble&& !strap){
      rows.splice(4,5,[92,0,10,full?23:21.2,22],[97,0,12,full?21:19,21],
        [102,0,14,full?19:15,18],[106+extra*.56,0,16,full?16:10,14],
        [108+extra,0,18,full?11:6,10],[109+extra,0,19,4,6])
    }
    if(goatee)rows.splice(0,rows.length,[90,0,28.7,7,1.8],[95,0,28,9.3,4.2],[100,0,27,9.6,5],[105,0,25,8,5],[108,0,24,5,3])
    add(dark,jaw(rows),{fiber:true,construction:"jaw"+kind,cut:(x,y,depth)=>{
      const d=abs(x)/w,b=y-dy
      if(!goatee&&depth< -1)return true
      if(strap)return b<101-1.1*d
      if(goatee)return false
      return b<Math.max(69,93-(full?1.01:.86)*d)||(d<10.8&&b<91-.027*x*x)
    }})
    if(full||goatee||kind===4)for(let i=-5;i<=5;i++){
      const x=i*(goatee?1.41:2.72),t=abs(i)/5
      const end=108+extra-(full?8:3)*t*t+1.1*cos(i*3)
      const tip=full?27:goatee?26:24
      const shade=mix(hair,i%3?"#140e10":"#fbe1b1",i%3?.13:.079)
      add(shade,jaw([
        [92.4+1.4*sin(i*5),x,30.9-t*t*3,1.1,1.4],[97,x,31.4-t*t*3.8,2,2.2],
        [end-3,x*.87+.73*sin(i*7),tip+2-t*3,1.5,2.25],
        [end,x*.77+.6*sin(3*i),tip-t*3,.28,.53]]),fiber)
    }
  }
  if(!strap){
    for(const side of [-1,1]){
      const ext=kind===2?2:0
      add(dark,jaw([[79.8,side*3.1,31.35,1.52,1.13],[80.8,side*4.1,31.7,3.71,1.82],
        [82.35,side*5.6,31.7,5.4+ext*.5,1.78],[83.65,side*8.45,30.38,3.9+ext*.7,1.52],
        [85.1,side*(10.8+ext),29.45,2.11,1.47],[86.8+ext,side*(12.2+ext),28.6,.37,.67]]),fiber)
    }
  }
}
