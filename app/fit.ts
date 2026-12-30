import {handwear,socks,sockHeight,headwear} from "./extra-types"
import {drawingScale} from "./drawing-scale"
import {topCut,necklinePath,layerGap} from "./top-pattern"
import {legStyle} from "./trousers"
import {shirtKind,type Piece} from "./catalog"
import {labelFit,jeansSize} from "./sizing"
import type {Shape,Styling} from "./closet"

export type Box=[number,number,number,number]
export type Panel={d:string;region:"torso"|"sleeve"|"pants"|"skirt"|"dress"|"jacket"|"shoe";mirror?:boolean}
export const ease=(p:Piece)=>({Slim:2,Regular:5,Relaxed:9,Oversized:14})[p.fit]
export const ankle=29
export const eyeLine=66
export const waistLine=255
export const sleeves=(k:string,layer:boolean)=>{
  if(["Sundress","Evening dress","Romper","Jumpsuit"].includes(k))return 0
  if(["Abaya","Maxi dress"].includes(k))return 314
  return topCut(k)?.sleeve??(layer?314:194)
}
export function styleOptions(all:Piece[],styling:Styling={}){
  const top=all.find(p=>p.group==="Tops")
  const layer=all.find(p=>p.group==="Layers")
  const canTuck=!!top&&!["Crop top","Suit & tie"].includes(top.kind)&&all.some(p=>p.group==="Bottoms")
  const canRoll=!!top&&!layer&&["Dress shirt","Blouse","Overshirt","Oxford shirt"].includes(top.kind)
  const zip=!!layer&&["Jacket","Windbreaker","Denim jacket"].includes(layer.kind)
  const tuck=canTuck?styling.tuck??(all.some(q=>q.kind==="Belt")?"in":"out"):"out"
  const closure=styling.closure??"open"
  return {top,layer,canTuck,canRoll,zip,tuck,closure,rolled:canRoll&&styling.sleeves==="rolled"}
}
export function clothing(p:Piece,s:Shape,all:Piece[]){
  const k=p.kind,layer=p.group==="Layers",one=p.group==="One-pieces",bottom=p.group==="Bottoms"
  const pants=(bottom&&!k.includes("skirt"))||["Jumpsuit","Romper"].includes(k)
  const skirt=(one||bottom)&&!pants
  const short=["Shorts","Athletic shorts","Romper"].includes(k)
  const suit=k==="Suit & tie",cut=topCut(k)
  const collar=layer||suit||["Oxford shirt","Camp shirt","Dress shirt","Polo shirt","Batik shirt","Blouse","Overshirt"].includes(k)
  const opts=styleOptions(all,s.styling)
  const tuck=p.group==="Tops"&&opts.tuck==="in"
  const front=p.group==="Tops"&&opts.tuck==="front"
  const rolled=opts.rolled&&p.group==="Tops"
  const {closure,zip}=opts
  const clasp=closure==="half"?219:zip?133:layer&&shirtKind(k)?142:179
  // Keep the avatar fixed. A label grades the pattern, and a measured
  // panel replaces its own estimate. Negative ease creates tension, not
  // a smaller body. W/L values are nominal inches, never a body reading.
  const reference=drawingScale(s)
  const bound=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v))
  function grade(item:Piece){
    const lower=item.group==="Bottoms",ref=lower?"waistCm":"chestCm"
    const jeans=jeansSize(item)
    const size=labelFit(item,s,s.body)
    const label=size?.steps
    const body=reference[ref],cloth=item.garment?.[ref]
    const measured=!!body&&!!cloth
    const w=jeans?((jeans.waist-body)/7):0
    const delta=measured?0:label??w
    // Preserve adjacent label differences at the limits while bounding the
    // total change. Never push a tight garment through the body to show it.
    const steps=Math.abs(delta)<=3?delta:Math.sign(delta)*(3+1.8*(1-Math.exp(-(Math.abs(delta)-3)*.48)))
    const raw=measured?(cloth!-body!)*.74+(lower?2:0):ease(item)+steps*(steps<0?4.15:5.8)
    const space=!measured&&steps<0?1+(ease(item)-1)*Math.exp(.94*steps):raw
    return {steps,pad:bound(space,1,25),pull:bound((3-raw)/10,0,1),jeans}
  }
  const grading=grade(p)
  const allowance=(q:Piece)=>grade(q).pad
  const {pad:fullness,steps,pull,jeans}=grading
  const underLayer=layer&&opts.top?allowance(opts.top):0
  const pad=fullness+(layer?Math.max(shirtKind(k)?4:8,underLayer+2)+(s.styling.layerFit==="relaxed"?9:0):0)
  const scaled=(value:number|undefined,expected:number,limit:number,step=0)=>value?bound((value/reference.heightCm-expected)*595,-limit,limit):step*steps
  const legRoll=!short&&pants&&!["Joggers","Leggings"].includes(k)?s.styling.cuffs==="double"?2:s.styling.cuffs==="single"?1:0:0
  const openingButtons=collar&&!suit&&!layer&&!all.some(p=>p.kind==="Tie")?s.styling.buttons??"one":"closed"
  const neckline=suit?179:openingButtons==="closed"?132:openingButtons==="two"?177:k==="Blouse"?155:k==="Camp shirt"?158:151
  const shoulderGrade=p.garment?.shouldersCm?bound((p.garment.shouldersCm-reference.shouldersCm)*1.65,-3,10):bound(steps*2.5,-3,9)
  const shoulder=s.shoulder+shoulderGrade+(p.garment?.shouldersCm?0:cut?.shoulder??0),arm=s.wrist
  // Carry the waistband allowance through the side seams of the outer piece.
  // Sleeve width, chest ease and length still follow the top's own dimensions.
  const underneath=!bottom&&!one&&!tuck&&k!=="Crop top"?all.find(q=>q.group==="Bottoms"):undefined
  const belt=underneath&&all.some(q=>q.kind==="Belt")?4:0
  const over=underneath?allowance(underneath)+(layer?4:2):0
  const waistPad=p.garment?.waistCm?bound((p.garment.waistCm-reference.waistCm)*.74+(bottom?2:0),1,25)+pad-fullness:pad
  const fittedWaist=s.waist+Math.max(waistPad+(p.garment?.waistCm?0:cut?.waist??0),over+belt)
  const waist=k==="Abaya"&&!p.garment?.waistCm?Math.max(fittedWaist,Math.max(s.hip,s.chest)+pad):fittedWaist
  const hipPad=p.garment?.hipsCm?Math.max(1,Math.min(19,(p.garment.hipsCm-reference.hipsCm)*.58+2)):pad
  const hip=s.hip+Math.max(hipPad,over+(underneath?2:0))
  const under=Math.max(s.chest+pad+(p.garment?.chestCm?0:cut?.chest??0),waist-4)
  // A real inseam takes priority over total length, followed by an
  // inseam inferred from the jeans label. One-piece lengths include
  // the bodice. The shorter patterns have their own crotch-to-hem span.
  const length=p.garment?.lengthCm
  const legLength=p.garment?.inseamCm??(length?undefined:jeans?.inseam)
  const shortBase=k==="Athletic shorts"?391:407
  const shortDelta=legLength?scaled(legLength,(shortBase-337)/595,25):
    scaled(length,one?.49:.265,25,6)
  const legDelta=legLength?scaled(legLength,.45,48):scaled(length,one?.81:.58,48,6)
  const legEnd=short?Math.max(366,shortBase+shortDelta):
    (all.some(p=>p.kind==="Boots")?564:599)+Math.min(10,legDelta)-legRoll*15
  // Above the instep, extra length bunches into folds instead of dropping
  // past the foot. The ankle of a cropped or rolled pair remains smooth.
  const rest=all.find(p=>p.group==="Shoes")?.kind
  const contact=rest==="Boots"?551:rest==="Ballet flats"||rest==="Sandals"||rest==="Mules"?599:
    rest==="Heels"||rest==="Wedges"?597:rest?586:603
  const compression=short||!pants||legRoll||k==="Leggings"||k==="Joggers"?0:
    bound((legEnd-contact)/24+Math.max(0,legDelta-10)/46,0,1.55)
  const skirtBase=k==="Mini skirt"?407:["Maxi skirt","Maxi dress","Abaya","Evening dress"].includes(k)?592:k==="Sundress"?489:518
  // Letter sizing grades the whole pattern. Editing just the measured
  // chest must not lengthen the shirt or push its cuffs down the arms.
  const cutAllowance=p.garment?.chestCm?ease(p):pad
  const hemOffset=length?0:cut?.hem??0
  const hem=pants?legEnd:skirt?bound(skirtBase+scaled(length,(skirtBase-(one?119:257))/595,48,7),370,607):
    k==="Crop top"?Math.max(224,231+scaled(length,.23,16,5)):tuck?260:k==="Tunic"?345+scaled(length,.43,28,7):k==="Coat"?413+scaled(length,.55,38,8):layer?321+hemOffset+scaled(length,.41,36,8):bound(293+hemOffset+(length?5:cutAllowance*1.15)+scaled(length,.405,35,6),266,352)
  // A short top ends above the fullest part of the hip. Keep the actual
  // hip measurement and the waistband clearance for the lower garment.
  const upperHip=s.woman&&p.group==="Tops"&&!tuck&&k!=="Crop top"?
    Math.min(8,Math.max(0,hip-waist)*bound((308-hem)/52,0,1)*(.92-.32*bound(pad/15,0,1))):0
  const hemSide=tuck?waist:k==="Crop top"?waist+1:Math.max(hip+1-upperHip,waist+1)
  const flare:Record<string,number>={"Pencil skirt":0,"Satin skirt":23,"Mini skirt":12,"Midi skirt":45,"Maxi skirt":40,
    "Day dress":48,"Midi dress":56,"Maxi dress":54,"Evening dress":35,Sundress:58,Abaya:48}
  const outer=hip+(flare[k]??42)
  const baseSleeve=layer&&shirtKind(k)?(["Camp shirt","Batik shirt"].includes(k)?194:314):sleeves(k,layer)
  const shortSleeve=baseSleeve>0&&baseSleeve<215
  const lengthChange=baseSleeve?scaled(p.garment?.sleeveCm,baseSleeve>250?.345:shortSleeve?.12:.21,18,4):0
  const cuff=rolled?218:(!layer&&opts.layer&&baseSleeve>250)?288:baseSleeve+(shortSleeve?Math.min(19,p.garment?.sleeveCm?ease(p):cutAllowance):0)+lengthChange
  const long=cuff>250
  const armEnd=long?arm:rolled?Math.round((arm+shoulder)/2)+2:cuff>220?arm-4:shoulder+10
  const halfCuff=(cut?.cuff??0)+(k==="Abaya"?23+pad*.76:k==="Maxi dress"?11+pad*.25:long?13+pad*.55:16+pad*.61+s.arm*.68)
  const panels:Panel[]=[]
  const neck=collar?`L0 ${neckline}L23 119`:cut?necklinePath(k):k==="Midi dress"?"L-21 147Q0 153 21 147L23 119":k==="Evening dress"||k==="Camisole"?"L0 166L23 119":!cuff?"Q0 185 23 119":"Q0 149 23 119"
  if(!bottom&&cuff){
    const x=armEnd+halfCuff,b=armEnd-halfCuff
    // The outside seam follows the shoulder cap, elbow and wrist. The
    // inset seam runs under the bodice so an arm can't detach at the joint.
    const right=`M${shoulder-13} 131 Q${shoulder+14+pad+s.arm} 130 ${shoulder+17+pad*.75+s.arm} 162 `+
      (long?`Q${arm+13+pad} 207 ${arm+14+pad*.6} 245 Q${arm+18+pad*.6} 268 ${x} ${cuff-2}`:
       `L${x} ${cuff-5}`)+` Q${armEnd} ${cuff+2} ${b} ${cuff+4} `+
      (long?`Q${arm-26-pad*.6} 246 ${shoulder-22-pad*.6} 199`:"")+` L${shoulder-29} 165Z`
    panels.push({d:right,region:"sleeve"},{d:right,region:"sleeve",mirror:true})
  }
  const shoulderPoint=cuff?shoulder+1:k==="Camisole"?28:36
  const head=`M-${shoulderPoint} ${cuff?135:124} L-23 119 ${neck} L${shoulderPoint} ${cuff?135:124} `
  const trunk=(sign:number,rev:boolean)=>{
    const a=sign*shoulderPoint,b=sign*under,c=sign*waist
    const c1=cuff?sign*(shoulder+pad+1):sign*(shoulderPoint-2)
    const c2=cuff?b:sign*(under-12)
    return rev?`Q${c} 229 ${b} 187 C${c2} 181 ${c1} 150 ${a} ${cuff?135:124}`:
      `C${c1} 150 ${c2} 181 ${b} 187 Q${c} 229 ${c} 257`
  }
  const style=legStyle(p)
  const wide=style.outside>62,tight=k==="Leggings",jog=k==="Joggers"
  const outside=short?hip+3:style.outside+pad*style.growth
  const inner=short?4:wide?3:tight?style.inside-pad*.19:jog?style.inside-pad*.21:Math.max(4,style.inside-pad*.54)
  const knee=wide?outside:Math.max(46+(tight?0:pad)+s.thigh*.45+style.knee,outside)
  const below=skirt?
    `Q${hip+2} 291 ${hip+3} 323 Q${hip+9} ${(hem+323)/2} ${outer} ${hem} Q0 ${hem+14} -${outer} ${hem} Q-${hip+9} ${(hem+323)/2} -${hip+3} 323 Q-${hip+2} 291 -${waist} 257`:
    `Q${hip+5} 284 ${hip+4} 326 `+(short?`L${outside} ${hem}`:`C${hip+3+s.thigh} 382 ${knee} 432 ${knee} 472 Q${knee+1} 484 ${outside} ${hem}`)+
    ` Q${ankle} ${hem+6} ${inner} ${hem} `+(short?"L2 347":`Q${inner-3} 500 9 454 L1 349`)+
    ` Q0 345 -${short?2:1} ${short?347:349} `+(short?`L-${inner} ${hem}`:`L-9 454Q-${inner-3} 500 -${inner} ${hem}`)+
    ` Q-${ankle} ${hem+6} -${outside} ${hem} `+(short?`L-${hip+4} 326`:`Q-${knee+1} 484 -${knee} 472 C-${knee} 432 -${hip+3+s.thigh} 382 -${hip+4} 326`)+
    ` Q-${hip+5} 284 -${waist} 257`
  if(bottom)panels.push({region:skirt?"skirt":"pants",d:`M-${waist} 257 Q0 261 ${waist} 257 ${below} Z`})
  else if(layer){
    const inside=layerGap(k,195,Math.max(16,s.waist*.43))
    const edge=closure==="open"?`${inside*.8} ${hem-2} Q${inside+4} 228 20 117`
      :`0 ${hem} V${clasp} Q${zip&&closure==="closed"?11:19} ${(clasp+117)/2} 20 117`
    const d=`M20 117L${shoulderPoint} 135 ${trunk(1,false)} L${hemSide+4} ${hem} Q${waist*.63} ${hem+6} ${edge}Z`
    panels.push({d,region:"jacket"},{d,region:"jacket",mirror:true})
  }else if(one)panels.push({region:"dress",d:head+trunk(1,false)+" "+below+" "+trunk(-1,true)+"Z"})
  else {
    const finish=front?`C${hemSide*.46} ${hem+6} 34 251 0 259 C-29 263 -${hemSide*.48} ${hem+6} -${hemSide} ${hem}`:`Q0 ${hem+7} -${hemSide} ${hem}`
    // Round the hips along the trouser seam, without changing the tuck opening.
    const side=(sign:number)=>underneath?`Q${sign*hemSide} ${257+(hem-257)*.4}`:"L"
    const d=k==="Crop top"?head+`Q${under} 181 ${hemSide} ${hem} ${finish} Q-${under} 181 -${shoulderPoint} 135Z`:
     head+trunk(1,false)+` ${side(1)} ${hemSide} ${hem} ${finish} ${side(-1)} -${waist} 257 `+trunk(-1,true)+"Z"
    panels.push({region:"torso",d})
  }
  const top=bottom?255:116,end=Math.max(hem+7,bottom?0:cuff+5)
  const width=Math.max(waist,hip+5,bottom?outside:under,skirt?outer:0,!bottom&&cuff?Math.max(armEnd+halfCuff,shoulder+pad+19):0)
  const box:Box=[0,(top+end)/2,2*width,end-top]
  return {compression,pull,steps,legRoll,neckline,openingButtons,panels,box,waist,hip,waistPad,hipPad,shoulder,cuff,armEnd,halfCuff,under,layer,one,bottom,skirt,pants,short,hem,hemSide,outer,outside,inner,neck,collar,tuck,front,closure,clasp,zip,rolled,pad,suit,opening:Math.max(16,s.waist*.43)}
}
export type Cut=ReturnType<typeof clothing>
export function accessoryBox(k:string,s:Shape,all:Piece[]=[]):Box{
  const wrist=s.wrist
  if(handwear(k))return [0,348,2*(wrist+19),72]
  if(socks(k))return [0,611-sockHeight(k)/2,112,46+sockHeight(k)]
  if(headwear(k)&&!["Hat","Cap","Hijab"].includes(k))return [0,34,k==="Bucket hat"?104:90,56]
  switch(k){
    case "Watch":return [(s.styling.watch==="right"?-1:1)*(wrist+1),319,26,22]
    case "Eyeglasses":case "Sunglasses":return [0,eyeLine,56,18]
    case "Cap":return [0,35,74,46]
    case "Hat":return [0,34,103,52]
    case "Hijab":return [0,92,114,165]
    case "Handbag":return [-wrist-5,390,76,92]
    case "Bag":return [s.waist+8,283,84,88]
    case "Belt":return [0,266,s.waist*2+13,16]
    case "Tie":return [0,193,26,126]
    case "Scarf":return [0,174,76,114]
    case "Jewelry":return [0,150,55,58]
    default:return [s.styling.watch==="right"&&all.some(item=>item.kind==="Watch")?wrist:-wrist,319,25,14]
  }
}
export function boundsFor(p:Piece,s:Shape,all:Piece[]):Box{
  if(p.group==="Accessories")return accessoryBox(p.kind,s,all)
  if(p.group==="Shoes")return p.kind==="Boots"?[0,589,145,96]:[0,609,143,56]
  return clothing(p,s,all).box
}
export function zIndex(p:Piece){
  if(socks(p.kind))return -1
  if(handwear(p.kind))return 6.5
  if(p.group==="Shoes")return 0
  if(p.group==="Bottoms")return 1
  if(p.group==="Tops"||p.group==="One-pieces")return 2
  if(["Tie","Belt","Jewelry"].includes(p.kind))return 3
  if(p.group==="Layers")return 4
  if(p.kind==="Hijab"||p.kind==="Scarf")return 5
  if(p.kind==="Handbag"||p.kind==="Bag")return 6
  return 7
}
