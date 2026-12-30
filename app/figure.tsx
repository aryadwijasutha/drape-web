"use client"
import {BustDrape} from "./bust-drape"
import {coveredCrown} from "./extra-types"
import {useEffect,useState,useId,useRef,type ReactNode,type PointerEvent} from "react"
import {mannequin,renderTurn} from "./turn"
import {faceMaterial} from "./face-surface"
import {Tailored,Accessory,Footwear} from "./tailor"
import {boundsFor,zIndex,styleOptions,eyeLine,waistLine} from "./fit"
import {type Piece,type Section} from "./catalog"
import {dimensions,original,clamp,transformKey,type Profile,type Shape,type Position,type Layout,type Styling,type View} from "./closet"

export const skins=["#ffe1c6","#efbf96","#d99a6e","#b77750","#945532","#6a3f30","#492b25"]
import {outlines,iris} from "./face-options"
import {cuts,shades,tone,facial} from "./groom"
export const hairs=shades
export const styles=cuts
const twin=(node:ReactNode)=><>{node}<g transform="scale(-1 1)">{node}</g></>
const tint=(hex:string,delta:number)=>"#"+hex.slice(1).match(/../g)!.map(c=>clamp(Math.round(parseInt(c,16)+delta),0,255).toString(16).padStart(2,"0")).join("")
const path=(d:string,fill:string,opacity=1)=><path d={d} fill={fill} opacity={opacity} fillRule="evenodd"/>
const line=(d:string,stroke="#272232",width=1.5,opacity=1)=><path d={d} fill="none" stroke={stroke} strokeWidth={width} opacity={opacity} strokeLinecap="round" strokeLinejoin="round"/>
const seam=(d:string)=>line(d,"#14131e",1.5,.24)
function Gradient({id,c}:{id:string,c:string}){
  return <linearGradient id={id}><stop stopColor={tint(c,-33)}/><stop offset=".16" stopColor={tint(c,5)}/><stop offset=".42" stopColor={tint(c,13)}/><stop offset=".8" stopColor={c}/><stop offset="1" stopColor={tint(c,-27)}/></linearGradient>
}
function Face({p,woman,skinId}:{p:Profile,woman:boolean,skinId:string}){
  const hair=hairs[p.hair],skin=skins[p.skin],light=tint(hair,27), dark=tint(hair,-16)
  const faceHair=facial(p),ink=tone(p)
  const jaw=woman?"M-33 68 Q-32 93 -19 104 Q-4 118 7 113 Q31 102 33 74 L31 44 Q-2 16 -32 46 Z":"M-34 65 L-29 95 Q-28 100 -11 112 Q-2 117 10 113 L27 99 Q30 96 33 73 L33 54 Q24 22 0 28 Q-33 27 -34 65Z"
  return <g>
    {twin(<g><ellipse cx="33" cy="76" rx="7" ry="11" fill={skin}/>{line("M34 80 Q39 69 34 73",tint(skin,-36),1.8)}</g>)}
    {path(outlines[p.faceShape??0]||jaw,`url(#${skinId})`)}
    {path("M-31 62 Q-29 84 -18 91 L-11 104 Q-4 110 10 110 Q-4 123 -26 99Z","#612e24",.14)}
    {path("M32 62 Q29 79 20 87 L10 106 Q24 101 29 94Z","#7d3b2d",.13)}
    {path("M-24 54 Q-8 38 14 45 L3 58 L-15 59Z","#fff8e4",.10)}
    {path("M-26 63 Q-17 59 -6 63 L-3 80 L-10 70 L-21 68Z M5 63 Q14 57 26 64 L10 71 L4 78Z","#783227",.16)}
    {twin(<g>
      <ellipse cx="21" cy="84" rx="9" ry="5.3" fill="#d76053" opacity={woman?.18:.09}/>
      {path("M7 72 Q14 65 24 71 Q18 76 8 73Z","#fffbf4")}
      <ellipse cx="15.6" cy="71.7" rx="3.2" ry="3.4" fill={iris(p.eyes)}/>
      <circle cx="16" cy="71.7" r="2.2" fill="#151518"/>
      <circle cx="14.3" cy="70.5" r="1.1" fill="white"/>
      {line(woman?"M7 72 Q14 64 23 70 L26 68":"M7 72 Q14 65 23 71",dark,woman?2:1.7)}
      {path(woman?"M6 63 Q14 56 26 63 Q18 61 7 65Z":"M5 62 L18 59 Q24 60 27 64 L19 62 L7 66Z",dark)}
    </g>)}
    {path("M2 66 L7 84 L1 88 L-6 85 L1 82Z","#773026",.27)}
    {line("M-4 84 Q0 88 5 84",tint(skin,-59),1.25,.9)}
    {line("M-2 72L-3 81","#fff",1.65,.32)}
    {path("M-11 94 L-3 92 L0 93 L3 92 L11 94 Q1 103 -11 94","#8d4338",.52)}
    {woman&&path("M-10 94 Q-4 91 0 93 Q5 91 11 94 Q2 104 -10 94","#ac534e",.78)}
    {line("M-10 94 Q0 97 10 93",woman?"#713b35":tint(skin,-55),1.8)}
    {line("M-4 100 Q0 101 4 100","#ffffff",1.4,.39)}
    {faceHair!==0&&faceHair!==7&&path("M-1 90 Q-9 88 -17 98 Q-8 97 0 93 Q9 97 17 98 Q9 88 1 90",ink,faceHair===1?.45:.95)}
    {faceHair===3&&path("M-11 102 Q0 106 11 102 L9 117 Q0 123 -9 117Z",ink)}
    {faceHair===7&&path("M-32 75 Q-28 98 0 111 Q28 98 32 75 L28 101 Q0 134 -28 101Z",ink)}
    {[1,4,5,6].includes(faceHair)&&path(`M-32 72 Q-26 94 -13 92 Q0 107 13 92 Q26 94 32 72 L30 96 Q23 ${faceHair===6?143:120} 0 ${faceHair===6?142:faceHair===5?126:118} Q-23 ${faceHair===6?143:120} -30 96Z`,ink,faceHair===1?.4:.92)}
    {p.style>10&&<>
      {path(p.style===13?"M-34 75 Q-51 24 -9 17 Q39 10 35 71 L25 44 L-5 61 L-2 53 L-29 60Z":p.style===16?"M-37 76 C-52 5 48 6 37 78 L29 58 L-29 58Z":p.style===12?"M-34 73 Q-54 27 -32 13 Q0 29 17 12 Q47 13 33 75 L26 49 Q8 37 -27 51Z":"M-35 74 C-47 12 40 5 36 74 L27 48 Q2 37 -26 49Z",hair)}
      {p.style===15&&Array.from({length:21},(_,i)=><circle key={i} cx={42*Math.cos(i*.172)} cy={48-29*Math.sin(i*.172)} r={11+i%4} fill={i%3?hair:dark}/>)}
      {p.style===20&&twin(<circle cx="34" cy="25" r="21" fill={hair}/>)}
      {p.style===18&&twin(<g>{Array.from({length:15},(_,i)=><ellipse key={i} cx={39+6*Math.sin(i*2)} cy={58+10*i} rx={7} ry={9} fill={i%3?hair:dark}/>)}</g>)}
      {[14,16,19,23].includes(p.style)&&twin(<g>{path(`M26 44 Q52 32 43 87 L46 ${p.style===16?123:p.style===14?137:189} Q29 131 32 76Z`,hair)}{line("M33 48 Q41 70 38 110",light,2,.6)}</g>)}
      {line("M-26 37 Q0 14 24 32 M-28 43 Q-8 23 22 37",light,2,.61)}
    </>}
    {p.style===0&&<g>
      {path("M-31 74 Q-36 63 -38 51 L-43 54 Q-40 31 -21 24 L-30 23 Q-9 10 15 22 L12 17 Q38 23 35 39 Q43 52 31 72 L28 49 Q20 46 15 35 Q9 49 -22 52 L-19 47 L-28 52Z",hair)}
      {path("M-38 45 Q-26 18 12 24 Q-4 27 -14 39 Q7 26 27 27 Q6 32 -1 44 Q-21 50 -38 45Z",light,.65)}
      {line("M-31 43 Q-14 22 10 26 M-16 45 Q-4 35 6 34 M17 25 Q29 30 31 41 M-26 33 Q-8 20 0 22",tint(hair,43),1.8,.65)}
    </g>}
    {p.style===1&&path("M-33 71 Q-47 24 -4 23 Q45 19 33 71 L26 48 Q0 42 -26 48Z",hair)}
    {p.style===2&&<g>{path("M-37 63 Q-53 14 0 22 Q47 13 37 65 L28 49 L-25 50Z",hair)}
      {Array.from({length:14},(_,i)=><circle key={i} cx={37*Math.cos(i/13*Math.PI)} cy={52-27*Math.sin(i/13*Math.PI)+(i%2?3:-3)} r={11+i%3} fill={i%3===0?light:hair}/>)}
      {Array.from({length:6},(_,i)=><circle key={i} cx={-30+i*11.7} cy={43+i%3*3} r="10" fill={i===3?dark:hair}/>)}
    </g>}
    {[3,4,5].includes(p.style)&&<g>
      {path("M-35 75 Q-50 27 -10 20 Q8 16 16 24 Q45 26 34 76 Q26 60 11 43 Q-5 60 -29 57Z",hair)}
      {path("M-34 55 Q-31 25 8 26 Q-10 28 -17 45 Q-7 32 14 28 Q-1 49 -34 55",light,.76)}
      {line("M-28 48 Q-15 30 4 28 M17 33 Q29 38 32 57",tint(hair,51),1.7,.55)}
    </g>}
    {(p.style===7||p.style===9)&&<g>
      {path("M-33 83 Q-43 60 -43 40 C-40 21 -17 13 0 24 C25 8 43 26 41 46 Q41 66 32 81 L28 59 Q4 51 0 33 Q-6 54 -27 61Z",hair)}
      {twin(<g>
        {path("M2 26 Q26 12 37 39 Q20 25 10 32 Q16 43 32 50 Q9 48 2 26",light,.7)}
        {line("M7 27 Q23 19 34 35 M6 33 Q17 51 32 52 M14 29 Q28 31 35 44",tint(hair,46),1.2,.64)}
      </g>)}
    </g>}
    {p.style===8&&<g>
      {path("M-33 70 Q-42 33 -24 27 Q1 17 28 29 L36 45 L32 70 L28 54 Q17 38 -26 50Z",hair,.58)}
      {path("M-32 52 Q-47 40 -31 27 C-19 13 9 20 22 13 L19 19 Q47 21 34 50 Q14 39 -13 47Z",hair)}
      {line("M-32 39 Q-19 24 10 25 M-28 43 Q-13 32 5 32 T30 25 M-20 41 Q16 40 29 33",light,3,.76)}
    </g>}
    {p.style===6&&path("M-34 67 Q-42 27 0 26 Q37 26 34 67 Q30 32 1 36 Q-29 32 -34 67",hair,.57)}
  </g>
}
// The same head is used in saved looks, comparisons and manual adjustment.
function PortraitHead({p,headwear,hijab}:{p:Profile;headwear:boolean;hijab:boolean}){
  const [url,show]=useState("")
  useEffect(()=>{
    let live=true
    if(!p.portrait)return
    const dummy=(kind:string)=>({kind} as Piece)
    const model=mannequin(p,"Men",hijab?[dummy("Hijab")]:headwear?[dummy("Hat")]:[],{},skins[p.skin],hairs[p.hair],skins[p.portrait.skin])
    model.parts=model.parts.slice(1,model.headEnd)
    void faceMaterial(p.portrait).then(map=>{
      if(!live)return
      const tile=document.createElement("canvas")
      tile.width=384;tile.height=448
      const ctx=tile.getContext("2d")!,img=ctx.createImageData(tile.width,tile.height)
      renderTurn(model,0,new Map([["portrait",map]]),img,new Float32Array(tile.width*tile.height),112)
      ctx.putImageData(img,0,0);show(tile.toDataURL())
    }).catch(()=>{if(live)show("")})
    return ()=>{live=false}
  },[p.portrait,p.skin,p.style,p.hair,p.beard,p.facial,p.beardTone,headwear,hijab])
  return url?<image x="-48" width="96" height="112" href={url}/>:null
}
function Body({p,shape:s,uid,clip,taper,longLegs,headwear,hijab}:{p:Profile,shape:Shape,uid:string,clip?:string,taper:boolean,longLegs:boolean,headwear:boolean,hijab:boolean}){
  const {shoulder:a,wrist:r,woman}=s
  const w=taper?s.waist*.86:s.waist,h=s.hip
  const hair=hairs[p.hair],skin=p.portrait?.skin===p.skin?p.portrait.tone:skins[p.skin],body=`url(#${uid}skin)`
  return <g>
    <defs><Gradient id={uid+"skin"} c={skin}/><Gradient id={uid+"base"} c="#dedbd7"/></defs>
    {!hijab&&[14,16,17,19,21,23].includes(p.style)&&path(`M-37 61 Q0 18 37 61 L${p.style===17?24:45} ${p.style===16?107:p.style===23?190:139} L-42 ${p.style===16?108:p.style===23?184:141}Z`,hair)}
    {!hijab&&p.style===9&&<g>
      {path("M-43 47Q-34 9 2 24Q44 17 44 64L55 198L33 185L32 202Q0 215 -55 194Q-46 145 -43 47",hair)}
      {twin(<g>{line("M38 61Q40 114 49 186 M32 66L39 170",tint(hair,42),2,.56)}</g>)}
    </g>}
    {!hijab&&p.style===3&&<g>
      {path("M-35 48 Q-43 66 -41 86 C-42 101 -59 117 -46 143 Q-40 156 -49 167 Q-37 162 -35 148 L-31 166 Q-7 182 42 157 Q50 136 43 114 Q35 96 38 66 Q36 10 2 23 Q-25 18 -35 48",hair)}
      {twin(<g>{line("M37 81Q33 99 41 116Q49 138 38 151",tint(hair,26),3,.65)}</g>)}
    </g>}
    {!hijab&&p.style===4&&path("M-40 58 Q-45 83 -42 106 L-48 119 Q-6 135 47 118 L41 104 Q46 27 13 28 Q-38 9 -40 58",hair)}
    {!headwear&&p.style===5&&<ellipse cx="9" cy="26" rx="23" ry="20" fill={hair}/>}
    <g clipPath={clip}>
    {twin(<g>
      {longLegs?path("M19 524L40 524L39 597 Q55 615 53 625 Q33 633 19 625 L19 594Z",body):path(`M1 306 L${h-2} 306 Q${h+s.thigh} 360 ${42+s.thigh*.43} 458 Q${49+s.thigh*.38} 493 45 521 L39 597 Q55 615 53 625 Q33 633 19 625 L19 594 L13 514 Q11 489 16 458 L2 346 Z`,body)}
    </g>)}
    <g id={uid+"arms"}>{twin(<g>
      {path(`M${a-13} 134 Q${a+12+s.arm} 128 ${a+16+s.arm} 162 Q${r+8+s.arm} 193 ${r+9+s.arm*.45} 236 Q${r+17} 261 ${r+10} 322 Q${r+19} 336 ${r+12} 358 L${r+6} 374 Q${r-4} 385 ${r-2} 367 L${r-1} 343 Q${r-12} 356 ${r-12} 346 L${r-8} 323 Q${r-22} 271 ${r-19-s.arm*.33} 244 L${a-15-s.arm*.45} 195Z`,body)}
      {path(`M${a-14} 179 Q${r+1} 222 ${r-9} 250 L${r-4} 312 Q${r-22} 268 ${r-19} 244Z`,"#55251c",.13)}
      {path(`M${r+7} 246 Q${r+12} 268 ${r+5} 299 L${r+3} 257Z`,"#ffe5c5",.28)}
      {line(`M${r+4} 354 L${r+1} 373 M${r+9} 351 L${r+6} 370 M${r+13} 350 L${r+10} 362`,tint(skin,-37),1.2,.58)}
    </g>)}</g>
    {path(`M-17 89 L-18 118 L-${a} 136 Q-${s.chest} 185 -${w} 264 L-${h} 314 L${h} 314 L${w} 264 Q${s.chest} 185 ${a} 136 L18 118 L17 96Z`,body)}
    {path("M-17 93L18 93L18 110Q11 121 3 122L-17 115Z","#522518",.2)}
    {line("M-15 113Q-7 122 -7 125",tint(skin,-35),1.4,.48)}
    {path(taper?`M-${w} 181 Q0 189 ${w} 181 V263L${h} 311V348H-${h}V311L-${w} 263Z`:`M-${a-18} 131 L-31 125 Q0 212 31 125 L${a-18} 131 Q${a-26} 173 ${a-10} 186 L${w} 263 L${h} 308 L${h-1} 356 L5 356 L0 337 L-5 356 L-${h-1} 356 L-${h} 308 L-${w} 263 L-${a-10} 186 Q-${a-26} 173 -${a-18} 131Z`,`url(#${uid}base)`)}
    {s.bust&&!taper&&<BustDrape shape={s.bust} id={uid+"vest"}/>}
    {seam(`M-${w} 263 Q0 269 ${w} 263`)}
    </g>
    <g clipPath={`url(#${uid}headFit)`}>{p.portrait?<PortraitHead p={p} headwear={headwear} hijab={hijab}/>:<g transform="translate(0 6) scale(.80 .84)"><Face p={p} woman={woman} skinId={uid+"skin"}/></g>}</g>
  </g>
}

export function Figure({section,profile,items,mode="Illustrated",layout={},styling={},photo,photoPos=original,editing="",onDrag}:{
  section:Section;profile:Profile;items:Piece[];mode?:View;layout?:Layout;styling?:Styling;photo?:string;
  photoPos?:Position;editing?:string;onDrag?:(id:string,position:Position)=>void
}){
  const uid="dr"+useId().replace(/[^a-z0-9]/gi,"")
  const s=dimensions(profile,section==="Women",styling)
  const neutral=(p:Piece)=>{
    const pos=layout[transformKey(p.id,mode,false)]||original
    return Math.abs(pos.x)<7&&Math.abs(pos.y)<8&&pos.w>=94&&pos.h>=96&&Math.abs(pos.r)<6
  }
  const anchored=items.filter(neutral)
  const has=(group:string)=>anchored.some(p=>p.group===group)
  const taper=has("One-pieces")||has("Tops")
  const trimFeet=anchored.some(p=>p.group==="Shoes"&&!["Sandals","Ballet flats","Heels","Wedges","Mules"].includes(p.kind))
  const longLegs=anchored.some(p=>p.kind==="Jumpsuit"||p.group==="Bottoms"&&!p.kind.includes("skirt")&&!p.kind.toLowerCase().includes("shorts"))
  const forearms=!photo&&items.some(p=>p.kind.includes("skirt")||p.group==="One-pieces"||p.group==="Bottoms")
  const options=styleOptions(items,styling)
  const order=(p:Piece)=>p.kind==="Belt"&&options.canTuck&&options.tuck!=="in"?1.5:zIndex(p)
  const sorted=[...items].sort((a,b)=>order(a)-order(b))
  const over=sorted.filter(p=>order(p)<2).length
  const realOne=sorted.some(p=>p.group==="One-pieces")
  const inner=Math.max(taper?s.hip*.83:s.hip,s.wrist-20)
  const headwear=anchored.some(p=>coveredCrown(p.kind))
  const hijab=anchored.some(p=>p.kind==="Hijab")
  const finger=useRef<{id:string;pos:Position;x:number;y:number;pointerId:number}|undefined>(undefined)
  const point=(e:PointerEvent<SVGSVGElement>)=>{
    const matrix=e.currentTarget.getScreenCTM()
    return matrix?new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse()):null
  }
  function start(e:PointerEvent<SVGSVGElement>){
    if(!editing||!onDrag)return
    const at=point(e)
    if(!at)return
    e.currentTarget.setPointerCapture(e.pointerId)
    finger.current={id:editing,pos:editing==="photo"?photoPos:layout[transformKey(editing,mode,!!photo)]||original,x:at.x,y:at.y,pointerId:e.pointerId}
  }
  function move(e:PointerEvent<SVGSVGElement>){
    const f=finger.current,at=point(e)
    if(!f||!at||f.pointerId!==e.pointerId)return
    const pos=f.pos
    onDrag?.(f.id,{...pos,x:clamp(Math.round(pos.x+at.x-f.x),-230,230),y:clamp(Math.round(pos.y+(at.y-f.y)/(photo?1:s.scale)),-500,500)})
  }
  const adj=(pos:Position,x:number,y:number)=>`translate(${pos.x+x} ${pos.y+y}) rotate(${pos.r}) scale(${pos.w/100} ${pos.h/100}) translate(${-x} ${-y})`
  return <svg className={"figure"+(editing?" movable":"")} viewBox="-210 0 420 660" role="img" aria-label={"Outfit preview. "+items.map(p=>p.name).join(", ")}
    onPointerDown={start} onPointerMove={move} onPointerUp={()=>finger.current=undefined} onLostPointerCapture={()=>finger.current=undefined} onPointerCancel={()=>finger.current=undefined}>
    {!photo&&<g><ellipse cy="632" rx="125" ry="12" fill="#63709f" opacity=".1"/><ellipse cy="630" rx="79" ry="7" fill="#505580" opacity=".16"/></g>}
    {photo&&<image href={photo} x="-210" y="0" width="420" height="660" transform={adj(photoPos,0,330)} preserveAspectRatio="xMidYMid meet"/>}
    <g opacity={photo&&editing==="photo"?.27:1} transform={photo?undefined:`translate(0 ${630*(1-s.scale)}) scale(1 ${s.scale})`}>
      {!photo&&<>
        <defs>
          <clipPath id={uid+"baseFit"}>
            <rect x="-210" width="420" height={trimFeet?598:660}/>
          </clipPath>
          <clipPath id={uid+"headFit"}>
            <path d={hijab?"M-32 47Q0 11 32 47V103L0 121L-32 103Z":headwear?"M-33 31H33V53H45V190H-45V53H-33Z":"M-210 -15H210V660H-210Z"}/>
          </clipPath>
        </defs>
        <g data-surface="face"><Body p={profile} shape={s} uid={uid} taper={taper} longLegs={longLegs} headwear={headwear} hijab={hijab} clip={trimFeet?`url(#${uid}baseFit)`:undefined}/></g>
      </>}
      {sorted.map((p,i)=>{
        const [x,y,w,h]=boundsFor(p,s,items),pos=layout[transformKey(p.id,mode,!!photo)]||original
        const Renderer=p.group==="Shoes"?Footwear:p.group==="Accessories"?Accessory:Tailored
        return <g key={p.id}><g data-surface={p.id} transform={adj(pos,x,y)}>
          <Renderer p={p} s={s} all={items} draw={mode==="Illustrated"}/>
          {editing===p.id&&<rect x={x-w/2-5} y={y-h/2-5} width={w+10} height={h+10} fill="none" stroke="#455df4" strokeDasharray="5 4" strokeWidth="1.9" rx="9" vectorEffect="non-scaling-stroke"/>}
        </g>
        {forearms&&i===(realOne?over:over-1)&&<g>
          <defs><clipPath id={uid+"front"}>
            <rect x={inner} y={realOne&&["Abaya","Maxi dress"].includes(p.kind)?316:247} width={66} height={143}/>
            <rect x={-inner-66} y={realOne&&["Abaya","Maxi dress"].includes(p.kind)?316:247} width={66} height={143}/>
          </clipPath></defs>
          <g clipPath={`url(#${uid}front)`}><use href={"#"+uid+"arms"}/></g>
        </g>}
        {!photo&&p.kind==="Handbag"&&neutral(p)&&<g>
          <defs><clipPath id={uid+"grip"}><rect x={-s.wrist-13} y="349" width="18" height="20" rx="8"/></clipPath></defs>
          <g clipPath={`url(#${uid}grip)`}><use href={"#"+uid+"arms"}/></g>
        </g>}
        </g>
      })}
    </g>
    {photo&&editing==="photo"&&<g pointerEvents="none" aria-hidden>
      {([["Eyes",eyeLine,23],["Shoulders",135,s.shoulder],["Waist",waistLine+5,s.waist],["Feet",626,44]] as const).map(([label,y,w])=>
        <g key={label} transform={`translate(0 ${y})`}>
          <path d="M-114 0H160" stroke="#fff" strokeWidth="2.5" opacity=".85"/>
          <path d="M-114 0H160" stroke="#4054dd" strokeDasharray="6 4" strokeWidth="1.6"/>
          {twin(<circle cx={w} r="4" fill="#455df4" stroke="#fff" strokeWidth="2"/>)}
          <rect x="-203" y="-14" width="92" height="28" rx="8" fill="#293475"/>
          <text x="-157" y="5" fontSize="15" fontWeight="600" fill="white" textAnchor="middle">{label}</text>
        </g>)}
    </g>}
  </svg>
}
