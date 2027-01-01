"use client"
import {BustDrape} from "./bust-drape"
import {accessoryFit} from "./accessory-size"
import {handwear,socks,headwear,sockHeight} from "./extra-types"
import {useId,type ReactNode} from "react"
import {palette,picture,type Piece,shirtKind} from "./catalog"
import {clamp,type Shape} from "./closet"
import {clothing,accessoryBox,type Cut} from "./fit"
import {Ink,useArt} from "./art"
import {useCloth,useShoeData} from "./fabric"

const twin=(el:ReactNode)=><>{el}<g transform="scale(-1 1)">{el}</g></>
const tint=(hex:string,delta:number)=>"#"+hex.slice(1).match(/../g)!.map(c=>clamp(parseInt(c,16)+delta,0,255).toString(16).padStart(2,"0")).join("")
const usePrefix=()=>"f"+useId().replace(/[^a-z0-9]/gi,"")
const stitch=(d:string,opacity=.26,width=1.25,color="#0c0d18")=><path d={d} fill="none" stroke={color} strokeWidth={width} strokeOpacity={opacity} strokeLinecap="round" strokeLinejoin="round"/>
const light=(d:string,opacity=.25,w=1.2)=>stitch(d,opacity,w,"#fff")
const fill=(d:string,c:string,opacity=1)=><path d={d} fill={c} opacity={opacity}/>
const shade=(d:string,alpha=.12)=>fill(d,"#090922",alpha)
const swatch=(id:string)=>`url(#${id})`
type Props={p:Piece;s:Shape;all:Piece[];draw:boolean}
export function Tailored({p,s,all,draw}:Props){
  const m=clothing(p,s,all),id=usePrefix()
  const [x,y,w,h]=m.box,key=picture(p)
  const rect={x:x-w/2-3,y:y-h/2-3,w:w+6,h:h+6}
  const bounds={x:rect.x,y:rect.y,width:rect.w,height:rect.h}
  const item=useArt(p,false)
  const img=useCloth(item?.key||key||"blank",item?.src,m.panels,rect,m.cuff>250,draw)
  const c=img?.tone??palette[p.color]
  return <g data-fabric={img?.tone}>
    <defs>
      <clipPath id={id}>
        {m.panels.map(({d,mirror},i)=><path key={i} d={d} transform={mirror?"scale(-1 1)":undefined}/>)}
      </clipPath>
      <linearGradient id={id+"body"}>
        <stop stopColor="#070519" stopOpacity=".36"/><stop offset=".15" stopColor="#090718" stopOpacity=".09"/>
        <stop offset=".28" stopColor="#121022" stopOpacity=".145"/><stop offset=".42" stopColor="#fff" stopOpacity=".047"/>
        <stop offset=".58" stopColor="#fff" stopOpacity=".014"/><stop offset=".78" stopColor="#07051a" stopOpacity=".16"/>
        <stop offset=".87" stopColor="#fff" stopOpacity=".045"/><stop offset="1" stopColor="#080923" stopOpacity=".31"/>
      </linearGradient>
      <linearGradient id={id+"leg"}>
        <stop stopColor="#0d0b20" stopOpacity=".23"/><stop offset=".17" stopColor="#14102b" stopOpacity=".03"/>
        <stop offset=".29" stopColor="#fff" stopOpacity=".055"/><stop offset=".51" stopColor="#100c1e" stopOpacity=".3"/>
        <stop offset=".68" stopColor="#fff" stopOpacity=".065"/><stop offset=".78" stopColor="#fff" stopOpacity=".01"/>
        <stop offset="1" stopColor="#0b091b" stopOpacity=".29"/>
      </linearGradient>
      <pattern id={id+"lines"} width="12" height="12" patternUnits="userSpaceOnUse">
        {light("M1 0V12",.51,1.7)}{p.pattern==="Checked"&&light("M0 5H12",.45,1.7)}
      </pattern>
    </defs>
    <g clipPath={swatch(id)}>
      <rect {...bounds} fill={c}/>
      {img?.art?<Ink x={x} y={y} w={rect.w} h={rect.h} art={img.art} model={false}/>:img?.png?
        <image href={img.png} {...bounds} preserveAspectRatio="none"/>:
        (p.pattern==="Striped"||p.pattern==="Checked")?<rect {...bounds} fill={swatch(id+"lines")}/>:null}
      <rect {...bounds} fill={swatch(id+(m.pants?"leg":"body"))}/>
      {s.bust&&(m.one||p.group==="Tops"||p.group==="Layers")&&<BustDrape shape={s.bust} id={id+"front"} pad={m.pad} outer={m.layer} kind={p.kind} fabric={p.fabricFamily}/>}
      {m.pants&&<TrouserDetails m={m} p={p}/>}
      {m.skirt&&<SkirtDetails m={m}/>}
      {!m.bottom&&<TopDetails m={m} p={p} c={c}/>}
      {m.layer&&<JacketDetails m={m} c={c} p={p}/>}
    </g>
    {m.panels.map(({d,mirror},i)=><path key={i} d={d} transform={mirror?"scale(-1 1)":undefined} fill="none" stroke="#131320" strokeOpacity=".19" strokeWidth="1"/>)}
  </g>
}
function TopDetails({m,p,c}:{m:Cut;p:Piece;c:string}){
  const {cuff,under:a,waist:w,hem,armEnd:arm,halfCuff:radius,shoulder:b}=m
  const neck=`M-23 119${m.neck}`
  return <>
    {cuff>0&&twin(<g>
      {shade(`M${a+3} 166 Q${arm-4} 213 ${arm-radius+9} ${cuff+3} L${arm-radius-5} ${cuff+3} L${a-3} 185Z`,.24)}
      {stitch(`M${arm-radius-4} ${cuff-3}Q${arm} ${cuff-5} ${arm+radius+2} ${cuff-11}`)}
      {light(`M${arm-radius-4} ${cuff-1}Q${arm} ${cuff-4} ${arm+radius+2} ${cuff-9}`,.17)}
      {stitch(`M${b-3} 135Q${b+5} 145 ${a} 186`,.24)}
      {m.rolled&&<>
        {fill(`M${arm-radius-4} ${cuff-12} L${arm+radius+2} ${cuff-19}L${arm+radius+1} ${cuff-5}L${arm-radius-3} ${cuff+5}Z`,tint(c,25),.88)}
        {stitch(`M${arm-radius-3} ${cuff-11}L${arm+radius+2} ${cuff-18} M${arm-radius-3} ${cuff+2}L${arm+radius} ${cuff-6}`,.38,2)}
        {light(`M${arm-radius} ${cuff-9}L${arm+radius} ${cuff-16}`,.56,2)}
      </>}
      {cuff>250&&<>{shade(`M${arm+15} 228L${arm-10} 244L${arm+13} 238L${arm-12} 259L${arm+22} 245Z`)}
        {light(`M${arm-10} 247L${arm+11} 241M${arm-9} 253L${arm+9} 249`,.15)}
        {stitch(`M${arm-radius} 298L${arm+radius} 295`,.32)}</>}
    </g>)}
    {!m.layer&&<g data-flat-neck={!m.suit&&p.kind!=="Hoodie"?"true":undefined}>
      {stitch(neck,.46,9)}{light(neck,.17,2)}
      {m.collar&&<>
        {m.suit&&<>{fill("M-24 119L0 236L24 119Z","#eeeef7")}{fill("M-7 147L0 154L8 147L6 160L11 212L0 227L-11 212L-6 160Z","#73323b")}</>}
        {m.openingButtons==="closed"&&!m.suit&&<>{fill("M-19 123Q0 143 19 123L24 153H-24Z",c)}<circle cy="141" r="2.5" fill={tint(c,-48)}/></>}
        {twin(<g>{shade("M24 122L37 137L29 166L2 151Z",.24)}{fill("M22 118L35 132L28 160L4 148Z",tint(c,7),.85)}{light("M22 119L35 132L28 160L4 148",.33)}</g>)}
        {!m.suit&&<>{stitch(`M0 ${m.neckline}V${p.kind==="Polo shirt"?190:hem}`,.33)}{light(`M3 ${m.neckline+4}V${p.kind==="Polo shirt"?189:hem}`,.21)}
        {Array.from({length:p.kind==="Polo shirt"?2:6},(_,i)=>161+i*25>m.neckline&&<circle cy={161+i*25} r="1.9" key={i} fill={tint(c,-57)} stroke="#fff7" strokeWidth=".8"/>)}</>}
      </>}
      {p.kind==="Hoodie"&&<>{fill("M-48 136Q-23 91 0 150Q27 90 48 136Q9 178 -48 136Z",c)}{stitch("M-15 148V190M15 148V191",.7,2.8,"#efecea")}</>}
    </g>}
    {twin(<g>
      {shade(`M${a} 171L${a-14} 210L${a} 195L${w-6} 242L${w+5} 259Z`,.15)}
      {light(`M${a-12} 210L${a-2} 192M${a-16} 144L${a-26} 173`,.09,2)}
      {!m.tuck&&<>{shade(`M${w+9} 269L${w-32} 246L${w+4} 261L${w-15} 239L${w+5} 254Z`,.12)}
        {light(`M${w-28} 250L${w+3} 269`,.075,2)}</>}
    </g>)}
    {(m.front||m.tuck)&&twin(<g>
      {shade(`M8 262 L${w*.54} 223 L14 260 L${w*.9} 238 L25 270Z`,.18)}
      {light(`M10 257L${w*.53} 221 M21 263L${w*.73} 247`,.21,1.6)}
    </g>)}
    {m.front&&stitch(`M${m.hemSide} ${hem-5} C${m.hemSide*.46} ${hem} 34 246 0 254 C-29 258 -${m.hemSide*.48} ${hem} -${m.hemSide} ${hem-5}`,.32)}
    {!m.one&&!m.tuck&&!m.front&&<>{stitch(`M-${m.hemSide} ${hem-7}Q0 ${hem} ${m.hemSide} ${hem-7}`)}{light(`M-${m.hemSide} ${hem-5}Q0 ${hem+2} ${m.hemSide} ${hem-5}`,.14)}</>}
  </>
}
function TrouserDetails({m,p}:{m:Cut;p:Piece}){
  const {waist:w,hip:h,hem:y,inner,outer,outside}=m
  return <>
    {shade(`M-${w+5} 255Q0 263 ${w+5} 255V271Q0 277 -${w+5} 271Z`,.12)}
    {stitch(`M-${w+4} 271Q0 275 ${w+4} 271M0 273V343M7 274V313Q7 328 0 329`)}
    <circle cy="265" r="2.4" fill="#383441" opacity=".65"/>
    {twin(<g>
      {stitch(`M${w-17} 272Q${w-12} 291 ${h+4} 298M${inner} ${y-8}Q29 ${y-3} ${outside} ${y-8}`,.28)}
      {light(`M${w-12} 272Q${w-7} 289 ${h+5} 296M${inner} ${y-6}Q29 ${y-1} ${outside} ${y-6}`,.17)}
      {shade("M1 344L23 376L5 360L12 393L0 417Z",.18)}
      {!m.short&&<>
        {shade(`M${outside+3} 433L24 451L${outside} 446L36 459L${outside+3} 469ZM${outside+1} ${y-39}L17 ${y-21}L${outside+4} ${y-30}L38 ${y-15}L${outside+3} ${y-12}Z`,.135)}
        {light(`M27 451L${outside} 447M18 ${y-20}L${outside-3} ${y-28}`,.17,1.6)}
        {m.legRoll>0&&<g>
          {fill(`M${inner-3} ${y-11-m.legRoll*4} Q28 ${y-7-m.legRoll*4} ${outside+3} ${y-11-m.legRoll*4}V${y+3}H${inner-3}Z`,tint(palette[p.color],25),.95)}
          {stitch(`M${inner-2} ${y-11-m.legRoll*4}Q29 ${y-7-m.legRoll*4} ${outside+2} ${y-11-m.legRoll*4}`,.5,2)}
          {light(`M${inner} ${y-5}Q29 ${y-2} ${outside} ${y-5}`,.56)}
        </g>}
        {p.kind==="Dress trousers"&&light("M32 333L31 445 M31 470V584",.24,1.7)}
        {p.kind==="Cargo pants"&&<>{stitch(`M29 359L${outer} 354M29 360V414L${outer} 409M29 370L${outer} 366`,.4)}{light("M31 363L61 359",.24)}</>}
      </>}
    </g>)}
  </>
}
function SkirtDetails({m}:{m:Cut}){
  const {waist:w,outer:b,hem:y}=m
  return <>
    {stitch(`M-${w+3} 265Q0 270 ${w+3} 265M-${b} ${y-8}Q0 ${y+6} ${b} ${y-8}`,.23)}
    {twin(<g>
      {shade(`M${w*.74} 267Q${w} 350 ${b*.87} ${y+5}L${b*.64} ${y+8}Z`,.13)}
      {fill(`M${w*.4} 270L${b*.42} ${y+7}L${b*.28} ${y+7}Z`,"#fff",.067)}
    </g>)}
  </>
}
function JacketDetails({m,c,p}:{m:Cut;c:string;p:Piece}){
  const structured=p.kind==="Blazer"||p.kind==="Coat"
  const closed=m.closure!=="open"
  const y=m.clasp
  const line=closed?`M20 117 Q${m.zip&&y<150?11:19} ${(117+y)/2} 1 ${y}V${m.hem}`:
    `M20 117Q${m.opening+4} 228 ${m.opening*.8} ${m.hem-2}`
  return <>{twin(<g>
    {shirtKind(p.kind)&&<>
      {fill("M20 118L43 128L38 159L19 143Z",tint(c,12),.94)}
      {stitch("M20 118L43 128L38 159L19 143",.5)}
      {!closed&&Array.from({length:6},(_,i)=><circle key={i} cy={158+25*i} cx={m.opening+4} r={2.1} fill={tint(c,-50)} stroke="#ddd" strokeWidth=".7"/>)}
    </>}
    {structured&&<>
      {shade("M19 122L47 152L32 156L43 171L22 241Z",.3)}
      {fill("M19 117L43 146L29 152L39 164L20 232Z",tint(c,8),.86)}
      {light("M21 119L43 146L29 152L39 164L20 232",.28)}
    </>}
    {stitch(line,.42,7)}
    {light(line,.44,1.8)}
    {m.zip&&<path d={line} fill="none" stroke="#e2e4eb" strokeWidth="3" strokeDasharray="1 2.5" opacity=".65"/>}
    {stitch(`M${m.waist-31} 272L${m.waist-1} 266`,.42,4)}
    {light(`M${m.waist-30} 274L${m.waist-1} 268`,.17,1.7)}
  </g>)}
  {closed&&m.zip&&<g transform={`translate(0 ${y})`}>
    <rect x="-4" width="8" height="9" rx="2" fill="#bdbfc5" stroke="#262933"/>
    <rect x="-2.5" y="6" width="5" height="12" rx="1.8" fill="#585967" stroke="#dadde5" strokeWidth="1.4"/>
  </g>}
  {closed&&!m.zip&&Array.from({length:Math.ceil((m.hem-y-10)/37)},(_,i)=>
    <circle key={i} cy={y+i*37+4} r="3.6" fill={tint(c,-26)} stroke="#d1c4b6" strokeWidth="1"/>)}
  </>
}

function Material({id,c}:{id:string;c:string}){
  return <linearGradient id={id} x1="0" y1="0" x2=".95" y2=".4">
    <stop stopColor={tint(c,-32)}/><stop offset=".31" stopColor={tint(c,11)}/><stop offset=".48" stopColor={tint(c,22)}/>
    <stop offset=".76" stopColor={c}/><stop offset="1" stopColor={tint(c,-21)}/>
  </linearGradient>
}
export function Footwear({p,draw}:Props){
  const id=usePrefix(),item=useArt(p,draw),data=useShoeData(item?.src)
  const k=p.kind,boot=k==="Boots",sport=["Sneakers","Trainers","Running shoes","Canvas shoes","Other shoes"].includes(k)
  const sandal=["Sandals","Wedges"].includes(k),heel=k==="Heels"||k==="Wedges"
  const low=["Ballet flats","Mules","Heels"].includes(k)
  const single=!!data?.single&&!boot&&!sandal&&!low
  const c=single&&data.upper?data.upper:palette[p.color]
  const sole=data?.sole&&(single||sport)?data.sole:sport?"#e8e7df":tint(c,-23)
  const upper=swatch(id+"upper"),edge=tint(c,-64)
  // Both heels start on the ankle line. The outward toe projection exposes
  // an outer quarter for the actual side print, leaving the instep facing up.
  const outline=boot?"M11 545Q29 550 46 545L46 593Q51 601 60 606Q76 610 76 622Q57 631 11 620Z":
    "M12 586Q25 595 44 585L46 593Q54 601 63 605Q76 610 76 621Q62 630 12 621Z"
  const side="M26 595L44 586Q50 599 66 606L73 612Q64 620 33 617Z"
  const solePath="M11 616Q42 624 76 616L77 623Q75 632 48 634L13 628Q10 624 11 616Z"
  const pair=<g>
    <ellipse cx="41" cy="632" rx="37" ry="4" fill="#313150" opacity=".14"/>
    {sandal||low?<g>
      {fill(heel?"M16 611Q29 619 48 611L62 628L45 637L16 630Z":"M15 609L44 607Q62 617 58 628Q45 636 15 629Z",tint(c,-26))}
      {sandal?<>{stitch("M17 609L44 601M19 599L46 613M19 620Q39 612 53 616",1,6,c)}</>
      :<>{fill(heel?"M15 594Q18 618 39 607Q52 600 62 626L45 634L16 628Z":"M15 598Q18 619 39 606Q50 600 59 623Q47 634 15 627Z",upper)}
        {stitch("M16 609Q28 615 42 606",.5,.9)}
        {k==="Ballet flats"&&stitch("M17 603L42 598",1,4,c)}</>}
      {heel&&<>{stitch("M16 595Q29 600 41 592",1,4,c)}<rect x="17" y="593" width="5" height="5" rx="1" fill="#d4b171"/></>}
      {light("M27 619 Q39 613 49 617",.32,1.8)}
    </g>:<>
      {fill(outline,upper)}
      {boot&&<>{stitch("M13 551Q28 556 45 551 M13 578L45 576",.55)}{light("M20 555V581",.25,2)}</>}
      {single&&<g clipPath={swatch(id+"quarter")}>
        <g transform="matrix(1 .12 -.08 1 19 581)">
          <g transform={data.direction<0?"translate(68) scale(-1 1)":undefined}>
            {draw&&item?.art?<Ink art={item.art} x={34} y={20} w={68} h={40} model={false}/>:
              <image href={item?.src} x={0} y={0} width={68} height={40} preserveAspectRatio="none"/>}
          </g>
        </g>
      </g>}
      {stitch(outline,.45,1)}
      {fill("M12 586Q25 598 44 585L42 590Q25 603 13 590Z",tint(c,-27))}
      {fill("M17 593Q25 587 33 591L43 605L30 613L14 613Z",upper)}
      {sport||boot?<g>
        {stitch("M15 589L30 612 M33 590L49 604",.45,1.5,edge)}
        {[0,1,2,3].map(i=><g key={i} transform={`translate(${3.7*i} ${4*i})`}>
          <circle cx="18" cy="594" r="1.6" fill={edge}/><circle cx="34" cy="590" r="1.6" fill={edge}/>
          {stitch("M18 595L34 591",.46,2.7)}
          {stitch("M18 594L34 590",.94,1.65,tint(c,54))}
        </g>)}
      </g>:<>{stitch("M14 600L43 593",.65,5,edge)}{light("M15 599L42 592",.7,1.5)}</>}
      {fill("M11 604Q28 616 41 612Q54 615 67 610Q77 613 75 620Q43 627 12 618Z",upper,.83)}
      {stitch("M16 614Q24 612 33 614Q54 617 62 611",.39,.95,edge)}
      {light("M39 618Q59 620 69 615",.3,1.65)}
      {fill(solePath,sole)}
      {stitch(solePath,.39,.95)}
      {light("M14 619Q52 627 75 619",.52)}
      {stitch("M14 626Q58 638 75 626",.25,2.8)}
    </>}
  </g>
  return <g aria-label="Fitted pair">
    <defs><Material id={id+"upper"} c={c}/><clipPath id={id+"quarter"}><path d={side}/></clipPath></defs>
    <g data-foot="right">{pair}</g>
    <g data-foot="left" transform="scale(-1 1)">{pair}</g>
  </g>
}


export function Accessory({p,s,all,draw}:Props){
  const id=usePrefix(),asset=useArt(p,draw),k=p.kind
  const c=palette[p.color],edge=tint(c,-40),ink=swatch(id)
  const [x,y,w,h]=accessoryBox(k,s,all)
  const art=(width=w,height=h,ox=0,oy=0)=>draw&&asset?.art?
    <Ink art={asset.art} x={ox} y={oy} w={width} h={height} model={false}/>:
    asset?.src?<image href={asset.src} x={ox-width/2} y={oy-height/2} width={width} height={height} preserveAspectRatio="none"/>:null
  const actual=!!asset?.src
  const beltWidth=s.waist+Math.max(5,...all.map(q=>q.group==="Bottoms"||q.group==="One-pieces"?
    ({Slim:3,Regular:6,Relaxed:10,Oversized:15})[q.fit]:0))
  if(socks(k)){
    const top=589-sockHeight(k)*(accessoryFit(k,p.garment)?.factor??1)
    const cuff=Math.min(13,(594-top)*.38)
    // Use the same lower-leg profile as the avatar and let shoes and
    // trouser hems cover the knit. A sock is never a second shoe.
    const idClip=id+"sock"
    const shape=`M14 436Q10 485 11 505L18 597L17 624Q18 635 54 627Q58 618 40 596L47 523Q52 492 43 438Z`
    return <g aria-label={k}>
      <defs><Material id={id} c={c}/><clipPath id={idClip}><path d={shape}/></clipPath></defs>
      {twin(<g clipPath={swatch(idClip)}>
        <rect x="7" y={top} width="53" height={637-top} fill={ink}/>
        <rect x="7" y={top} width="53" height={cuff} fill={edge} opacity=".16"/>
        {Array.from({length:16},(_,i)=><path key={i} d={`M`+String(11+i*2.5)+" "+top+"v"+cuff} stroke={edge} strokeWidth=".65" opacity=".32"/>)}
        {p.pattern==="Striped"&&[.21,.62].map(v=><rect key={v} x="6" y={top+cuff*v} width="49" height={cuff*.17} fill={c===palette.White?palette.Green:palette.Cream}/>)}
        {stitch("M18 598Q27 592 40 596",.21,1,edge)}
      </g>)}
    </g>
  }
  if(handwear(k)){
    const half=k==="Fingerless gloves",mitt=k==="Mittens"
    return <g aria-label={k}>
      <defs><Material id={id} c={c}/></defs>
      {twin(<g transform={`translate(`+s.wrist+" 0) scale("+(accessoryFit(k,p.garment)?.factor??1)+" 1)"}>
        {fill("M-10 316L12 316Q20 335 14 356L-3 356L-3 345Q-16 358 -14 344Z",ink)}
        {!half&&fill("M-3 349L15 347Q14 371 6 378Q-3 385 -4 370Z",ink)}
        {!mitt&&[1,6,11].map((u,i)=><path key={i} d={`M${u} 348l-2 ${half?8:26-i*3}`} stroke={edge} strokeWidth="1.35" opacity=".7"/>)}
        {light("M10 324Q16 340 11 351",.19,2)}
        <rect x="-11" y="314" width="24" height="12" rx="3" fill={ink} stroke={edge}/>
        {stitch("M-8 323L10 323",.55,1,edge)}
      </g>)}
    </g>
  }
  if(k==="Eyeglasses")return <g transform={`translate(0 ${y}) scale(${accessoryFit(k,p.garment)?.factor??1} 1)`}>
    {twin(<g><ellipse cx="14" cy="0" rx="11.6" ry="9.2" fill="white" fillOpacity=".08" stroke={edge} strokeWidth="1.85"/>
      {light("M7 -3Q12 -9 19 -6",.62,1.45)}{stitch("M26 -3L30 -5",.96,2,edge)}</g>)}
    {stitch("M-3 -2Q0 -4 3 -2",1,1.8,edge)}
  </g>
  if(headwear(k)&&!["Hat","Cap","Hijab"].includes(k)){
    const bucket=k==="Bucket hat",flat=k==="Flat cap",reverse=k==="Snapback",beret=k==="Beret"
    const shape=k==="Peci"?"M-35 48L-32 11Q0 6 32 11L35 48Q1 43 -35 48Z":
      k==="Beanie"?"M-35 48Q-39 9 0 5Q39 9 35 48Z":
      bucket?"M-36 42L-30 14Q0 9 30 14L36 42Z":
      beret?"M-34 45Q-57 23 -21 14Q28 6 38 31L32 47Z":
      flat?"M-34 46Q-49 20 -7 15Q33 9 39 42L32 47Z":
      ["Visor","Headband"].includes(k)?"M-35 39Q0 31 35 38L35 52Q0 44 -35 52Z":
      "M-35 47Q-37 11 0 10Q37 11 35 47Z"
    return <g transform={`scale(${accessoryFit(k,p.garment)?.factor??1} 1)`}>
      <defs><Material id={id} c={c}/><clipPath id={id+"shape"}><path d={shape}/></clipPath></defs>
      {fill(shape,ink)}
      {k==="Trucker cap"&&fill("M-24 45Q-16 7 0 10Q16 7 24 45Z","#f3edde")}
      {k==="Beanie"&&<g clipPath={swatch(id+"shape")}>{Array.from({length:17},(_,i)=><path key={i} d={`M${(i-8)*.4} 6Q${(i-8)*4.4} 12 ${(i-8)*4.7} 48`} stroke={edge} strokeWidth="1.4" opacity=".5"/>)}</g>}
      {k==="Beanie"&&fill("M-36 39Q0 31 36 39L36 54Q0 46 -36 54Z",ink)}
      {bucket&&fill("M-35 38Q0 33 35 38L52 53Q0 57 -52 53Z",ink)}
      {bucket&&stitch("M-45 49Q0 52 45 49M-39 44Q0 45 39 44",.45,1,edge)}
      {beret&&<ellipse cx="-9" cy="12" rx="2" ry="5" fill={edge}/>}
      {reverse&&<>{fill("M-13 47Q0 23 13 47Z",edge)}{stitch("M-14 46H14",1,4,c)}</>}
      {(k==="Visor"||k==="Trucker cap"||flat)&&fill("M-34 46Q-4 35 33 45L34 53Q0 50 -34 54Z",ink)}
      {light("M-30 43Q0 36 30 43",.21)}
    </g>
  }
  const bagHand=k==="Handbag"
  return <g transform={`translate(${x} ${y})`}>
    <defs><Material id={id} c={c}/></defs>
    {k==="Sunglasses"?<g>
      {twin(<g>
        {stitch("M24 -4L30 -6",1,2.5,edge)}
        {fill("M3 -3Q5 -8 23 -6L25 -5Q26 1 23 6Q13 10 6 5Z","#211f25",.97)}
        {light("M10 3L16 -4M15 3L20 -3",.25,1.6)}
      </g>)}
      {stitch("M-4 -2Q0 -5 4 -2",1,2,edge)}
      {art(55,18,0,0)}
    </g>:k==="Watch"?<g transform="rotate(-5)">
      {fill("M-11 -6Q0 -3 10 -6L11 5Q1 8 -10 5Z",ink)}
      {light("M-10 -4L10 -5",.25)}
      <circle r="9" fill="#dad9d4" stroke="#302d31" strokeWidth="1.2"/>
      <circle r="7.25" fill={c}/>
      <defs><clipPath id={id+"dial"}><circle r="7.4"/></clipPath></defs>
      {actual?<g clipPath={swatch(id+"dial")}>{art(17,34)}</g>:
        <>{stitch("M-4 -2L0 0L2 -5",.9,1.4,"#fff")}</>}
      <circle r="7.9" stroke="white" strokeOpacity=".48" strokeWidth=".8" fill="none"/>
      <rect x="9" y="-1" width="2" height="3" fill="#979796"/>
    </g>:k==="Belt"?<g>
      {fill(`M-${beltWidth} -7Q0 -2 ${beltWidth} -7L${beltWidth+3} 5Q0 12 -${beltWidth+3} 5Z`,ink)}
      {light(`M-${beltWidth} -5Q0 0 ${beltWidth} -5`,.25)}
      {twin(<g><rect x={beltWidth*.61} y="-7" width="5" height="16" rx="1" fill={edge}/></g>)}
      <rect x="-10" y="-5" width="20" height="13" rx="2" stroke="#c7bda3" strokeWidth="2.8" fill={edge}/>
      {stitch("M-4 2H9",1,1.7,"#cec8b6")}
    </g>:k==="Cap"||k==="Hat"?<g>
      <defs><clipPath id={id+"crown"}><path d="M-34 14Q-37 -21 0 -23Q35 -23 34 14Q0 3 -34 14Z"/></clipPath></defs>
      <g clipPath={swatch(id+"crown")}>
        <rect x="-37" y="-24" width="74" height="43" fill={ink}/>
        {art(72,52,0,3)}
        {twin(<g>{stitch("M0 -23Q17 -18 18 13",.31)}{light("M1 -22Q18 -17 19 13",.19)}</g>)}
      </g>
      <ellipse cy="-22" rx="4" ry="2.2" fill={edge}/>
      {shade("M-32 14Q0 36 32 14Z",.24)}
      {fill(k==="Cap"?"M-33 12Q-4 4 32 11L35 17Q1 14 -31 21Q-35 20 -33 12Z":"M-51 15Q2 3 51 15Q52 25 0 23Q-51 25 -51 15Z",ink)}
      {light("M-30 18Q0 13 33 15",.31)}
    </g>:k==="Hijab"?<g>
      <path fill={ink} fillRule="evenodd" d="M-40 -28Q-42 -83 0 -84Q44 -85 43 -20L48 30L62 57Q32 99 -6 89L-59 60L-43 18ZM-28 -26Q-29 -55 1 -53Q30 -51 28 -18Q24 9 0 16Q-27 10 -28 -26Z"/>
      {stitch("M-35 -15Q-32 39 38 62M34 -2Q27 24 -7 36",.27,2.3)}
      {light("M-39 6Q-29 55 34 69",.25,2.4)}
    </g>:k==="Scarf"?<g>
      {fill("M-28 -54Q0 -39 28 -54L39 -32Q34 -16 11 -10L21 56L-3 60L-13 -14Q-42 -16 -37 -37Z",ink)}
      {stitch("M-35 -36Q-22 -13 32 -35M-10 -21L6 -13L14 55",.25,2)}
      {light("M-26 -44Q1 -28 32 -44",.28,2)}
    </g>:k==="Tie"?<g>
      {fill("M-11 -51L0 -59L11 -51L5 -38L13 52L0 65L-13 52L-5 -38Z",ink)}
      {stitch("M-7 -40L7 -40",.52,1.5)}{light("M-4 -31L-9 47",.3,1.7)}
    </g>:k==="Jewelry"?<g>
      {stitch("M-25 -28Q-19 10 0 23Q19 10 25 -28",1,2.2,ink)}
      <circle cy="24" r="5" fill={ink} stroke="#fff8"/>
    </g>:k==="Handbag"||k==="Bag"?<g>
      {!bagHand&&<>
        {stitch(`M${-s.shoulder*.65-x} -151Q${-x-14} -105 5 -10`,1,9,edge)}
        {stitch(`M${-s.shoulder*.65-x} -151Q${-x-14} -105 5 -10`,.84,6,c)}
      </>}
      {actual?art(w,h):<>
        {bagHand&&stitch("M-25 0Q-24 -80 0 -34Q24 -80 25 0",1,6,edge)}
        {fill("M-35 -16Q0 -7 35 -16L39 30Q18 48 -34 35Z",ink)}
        {light("M-32 -10Q0 2 32 -10",.33)}
      </>}
      {bagHand&&<>
        {stitch("M1 -39Q7 -46 14 -38",1,4,edge)}
        {light("M2 -40Q7 -45 12 -40",.42)}
      </>}
    </g>:<g>
      {fill("M-10 -5Q-5 -1 10 -5L10 4Q0 8 -10 4Z",ink)}
      {art(21,11)}
    </g>}
  </g>
}
