import type {Raster} from "./silhouette"
import {levelMask,straightHem} from "./hem-angle"
import {torsoMap} from "./torso-map"
import {estimateFlatAspect} from "./flat-model"
import {bounds} from "./silhouette"
import {layShape,type FlatLay} from "./flat-shape"
import type {TypeHint} from "./identify"

const limit=(p:number,a:number,b:number)=>Math.max(a,Math.min(b,p))
const mix=(a:number,b:number,f:number)=>a+(b-a)*f
const middle=(values:number[],fallback:number)=>values.length?values.sort((a,b)=>a-b)[Math.floor(values.length*.5)]:fallback
type Gap={l:number;r:number}
type Scan={left:number;right:number;gaps:Gap[]}
type Sample={min:number;max:number;splitLeft?:Gap;splitRight?:Gap}
export function describeCutout(alpha:Uint8ClampedArray,width:number,height:number){
  if(alpha.length!==width*height)return
  const box=bounds(alpha,width,height)
  if(!box||Math.min(box.w,box.h)<30||box.count/(box.w*box.h)<.18||box.count/(box.w*box.h)>.975)return
  const {w,h}=box
  // Work inside the selected bounds. An arm bent across the hip can
  // contribute to the outer silhouette without moving the torso centre.
  const rows:Scan[]=[],notches:{x:number;y:number}[]=[],slits:number[]=[]
  const leftGaps:number[]=[],rightGaps:number[]=[],leftEnds:number[]=[],rightEnds:number[]=[]
  const sample:Sample[]=[]
  for(let y=0;y<h;y++){
    let left=w,right=-1
    const gaps:Gap[]=[]
    for(let x=0;x<w;x++)if(alpha[(y+box.y)*width+box.x+x]>126){
      if(right>=0&&x-right>Math.max(1,w*.008))gaps.push({l:right,r:x})
      left=Math.min(left,x);right=x
    }
    const v=y/h
    rows.push({left,right,gaps})
    const inner=gaps.filter(g=>g.l-left>.018*w&&right-g.r>.018*w)
    const neck=inner.filter(g=>g.l>.18*w&&g.r<.82*w&&g.r-g.l<.43*w).sort((a,b)=>(b.r-b.l)-(a.r-a.l))[0]
    if(neck&&v<.245){
      // Track the same opening. A gap between the torso and an arm
      // farther down must not extend the estimated neckline.
      const x=(neck.l+neck.r)/2,previous=notches.at(-1)
      if(!previous||Math.abs(x-previous.x)<.085*w&&y-previous.y<Math.max(4,h*.032))notches.push({x,y})
    }
    if(neck&&v>.86&&neck.r-neck.l<w*.115)slits.push(neck.r>w*.55?neck.r:neck.l<w*.45?neck.l:(neck.l+neck.r)/2)
    const range:Sample={min:left,max:right}
    if(v>.26&&v<.84){
      range.splitLeft=inner.find(g=>g.l<w*.36&&g.r<w*.42&&g.l-left>w*.04)
      range.splitRight=inner.find(g=>g.r>w*.64&&g.l>w*.58&&right-g.r>w*.04)
      if(range.splitLeft){
        leftGaps.push(range.splitLeft.r);leftEnds.push(range.splitLeft.l-left)
      }
      if(range.splitRight){
        rightGaps.push(range.splitRight.l);rightEnds.push(right-range.splitRight.r)
      }
    }
    sample.push(range)
  }
  const rangeAt=(a:number,b:number)=>rows.slice(Math.floor(a*h),Math.ceil(b*h)).filter(s=>s.right>s.left)
  const breadth=(a:number,b:number)=>middle(rangeAt(a,b).map(r=>r.right-r.left),0)/w
  const neckDepth=notches.length>=Math.max(3,h*.035)?notches.at(-1)!.y/h:0
  const chest=rangeAt(.35,.68)
  const broadLeft=middle(chest.map(s=>s.left),0),broadRight=middle(chest.map(s=>s.right),w-1)
  const leftSeparated=leftGaps.length>=h*.045,rightSeparated=rightGaps.length>=h*.045
  const bodyLeft=leftSeparated?middle(leftGaps,0):broadLeft+(broadRight-broadLeft)*(rightSeparated?.15:.19)
  const bodyRight=rightSeparated?middle(rightGaps,w):broadRight-(broadRight-broadLeft)*(leftSeparated?.15:.19)
  const midpoint=(bodyLeft+bodyRight)/2
  const neckline=neckDepth?middle(notches.slice(-Math.max(2,Math.round(h*.024))).map(n=>n.x),midpoint):midpoint
  const base=limit(neckline,bodyLeft+.24*(bodyRight-bodyLeft),bodyRight-.24*(bodyRight-bodyLeft))
  const tip=slits.length>=h*.026?middle(slits,base):base
  const tilt=Math.abs(tip-base)<.105*w&&Math.abs(tip-base)>.035*w?tip-base:0
  const sideEvidence=leftSeparated||rightSeparated
  const lowerWidth=breadth(.57,.72),upperWidth=breadth(.24,.37)
  const long=w/h>.39&&w/h<1.19&&upperWidth>.55&&lowerWidth>upperWidth*.81&&lowerWidth>.635
  const vNeck=neckDepth>=.068&&neckDepth<=.23&&notches.length>=.045*h
  const collared=long&&vNeck&&(sideEvidence||slits.length>.025*h)
  return {box,rows,sample,slits,base,tilt,bodyLeft,bodyRight,neckDepth,collared,long,sideEvidence,
    armLeft:middle(leftEnds,w*.155),armRight:middle(rightEnds,w*.155)}
}
type Outline=NonNullable<ReturnType<typeof describeCutout>>
// Worn photographs have different outlines from shop photos. Preserve a
// confirmed label or personal example. Treat the pose hint as a suggestion.
export function wornHint(hint:TypeHint,outline?:Outline):TypeHint{
  if(!outline?.collared||hint.source==="wardrobe"||hint.source==="example")return hint
  if(hint.kind&&layShape(hint.kind)==="long")return hint
  if(hint.source==="filename"&&layShape(hint.kind)!=="short"&&hint.kind!=="Oxford shirt")return hint
  return {kind:"Dress shirt",source:"outline",review:true,alternates:[...new Set([hint.kind,"Overshirt","Oxford shirt",...hint.alternates])].filter(k=>!!k&&k!=="Dress shirt").slice(0,2)}
}

type Curve=[number,number][]
function curve(v:number,knots:Curve){
  for(let i=1;i<knots.length;i++){
    const [x,y]=knots[i], [a,b]=knots[i-1]
    if(v<=x)return mix(b,y,limit((v-a)/(x-a),0,1))
  }
  return knots[knots.length-1][1]
}
// Nearest kept texel for gaps under a collar, between buttons or behind a
// hand. Two distance passes avoid searching the whole mask for each hole.
// No unselected RGB is ever used to fill the garment.
function fabricLookup(mask:Uint8ClampedArray,w:number,h:number){
  const map=new Int32Array(w*h),d=new Uint32Array(w*h)
  for(let i=0;i<map.length;i++){
    // Discard a one-pixel fringe. Masked skin or a white matte along a
    // trouser pocket would otherwise stretch into a streak across the hem.
    const interior=i>=w&&i<mask.length-w&&i%w>0&&i%w<w-1&&mask[i]>=208&&
      mask[i-w]>180&&mask[i+w]>180&&mask[i-1]>180&&mask[i+1]>180
    map[i]=i;d[i]=interior?0:w+h+1
  }
  function relax(i:number,j:number){
    if(d[i]>d[j]+1){d[i]=d[j]+1;map[i]=map[j]}
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x
    if(x)relax(i,i-1)
    if(y)relax(i,i-w)
  }
  if(d[w*h-1]>w+h)return
  for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){
    const i=y*w+x
    if(x<w-1)relax(i,i+1)
    if(y<h-1)relax(i,i+w)
  }
  return map
}
function sampleFabric(source:Raster,alpha:Uint8ClampedArray,shape:Outline){
  const {width,height,data}=source
  const nearest=fabricLookup(alpha,width,height)
  if(!nearest)return
  const {box}=shape
  return (dst:Uint8ClampedArray,i:number,x:number,y:number,coverage:number,tone=1)=>{
    const sx=box.x+limit(x,0,box.w-1),sy=box.y+limit(y,0,box.h-1)
    const l=Math.floor(sx),t=Math.floor(sy),r=Math.min(l+1,width-1),b=Math.min(t+1,height-1)
    const a00=4*nearest[t*width+l],a10=4*nearest[t*width+r],a01=4*nearest[b*width+l],a11=4*nearest[b*width+r]
    for(let c=0;c<3;c++){
      const top=mix(data[a00+c],data[a10+c],sx-l),bottom=mix(data[a01+c],data[a11+c],sx-l)
      dst[i+c]=mix(top,bottom,sy-t)*tone
    }
    dst[i+3]=255*limit(coverage,0,1)
  }
}
const classic:Curve=[[0,.081],[.041,.096],[.096,.24],[.14,.264],[.34,.256],[.61,.241],[.78,.25],[.932,.264],[.955,.243],[.98,.185],[.996,.093],[1,0]]
const plain:Curve=[[0,.107],[.036,.168],[.085,.276],[.145,.301],[.36,.286],[.79,.284],[.99,.29],[1,.251]]

export function flatten(source:Raster,alpha:Uint8ClampedArray,kind:string,settings:FlatLay):Raster|undefined{
  const model=layShape(kind)
  if(!model||source.data.length!==source.width*source.height*4)return
  const original=describeCutout(alpha,source.width,source.height)
  if(!original)return
  const sample=sampleFabric(source,alpha,original)
  if(!sample)return
  const angle=model==="short"?straightHem(alpha,source.width,original.box):0
  const frame=angle?levelMask(source,alpha,original.box,angle):undefined
  const adjusted=frame&&describeCutout(frame.alpha,frame.raster.width,frame.raster.height)
  const shape=adjusted??original
  let paint=sample
  if(frame&&adjusted){
    source=frame.raster;alpha=frame.alpha
    const {c,s,ox,oy}=frame
    paint=(dst,i,x,y,coverage,tone)=>{
      const px=x+adjusted.box.x,py=y+adjusted.box.y
      sample(dst,i,ox+px*c-py*s,oy+px*s+py*c,coverage,tone)
    }
  }
  const {box:{w,h},rows,slits,base,tilt,bodyLeft,bodyRight}=shape
  const bottom=model==="pants"||model==="shorts"||model==="skirt"
  const short=model==="short",mid=model==="mid",vest=model==="vest"
  const collar=["Dress shirt","Oxford shirt","Polo shirt","Camp shirt","Overshirt","Batik shirt","Denim jacket","Jacket","Blazer","Coat","Suit & tie"].includes(kind)
  const length=model==="long"?.955:mid?.64:.37
  const baseAspect=bottom?(model==="shorts"?1.22:model==="skirt"?limit(w/h,.42,1.1):limit(w/h,.395,.67)):
    (vest?.66:short?1.22:mid?1.04:.91)
  const reference=estimateFlatAspect(kind,alpha,source.width,shape.box)??baseAspect
  const widthFactor=(1+limit(settings.width,-20,20)/100)*limit(mix(1,reference/baseAspect,bottom?.7:.48),.79,1.2)
  const shift=limit(settings.axis,-15,15)*w/100
  const aspect=baseAspect*widthFactor
  const height=limit(Math.round(h*1.32),290,820),width=2*Math.ceil(height*aspect/2)
  const pixels=new Uint8ClampedArray(width*height*4)
  const at=(v:number)=>rows[Math.round(limit(v,0,1)*(h-1))]
  if(bottom){
    const legs=model!=="skirt",split=model==="shorts"?.655:.294
    const flare=kind==="Wide-leg trousers"||kind==="Other pants",narrow=kind==="Leggings"||kind==="Joggers"
    const waist=kind==="Pencil skirt"?.92:kind==="Mini skirt"?.7:.56
    for(let y=0;y<height;y++){
      const v=(y+.5)/height,r=at(v),cx=(r.left+r.right)/2+shift
      const gap=r.gaps.find(g=>g.l<cx+.12*w&&g.r>cx-.12*w)
      const s=legs?limit((v-split)/(1-split),0,1):0
      const inside=s**.62*(model==="shorts"?.045:.117)
      const edge=legs?mix(mix(.423,.485,limit(v/.2,0,1)),model==="shorts"?.494:narrow?.316:flare?.497:.403,s):
        .49*(kind==="Pencil skirt"?1-.086*Math.abs(3*v-1):mix(waist,1,v**.82))
      for(let x=0;x<width;x++){
        const q=(x+.5)/width-.5,a=Math.abs(q)
        if(a>edge||a<inside)continue
        const from=gap&&s>0?(q<0?gap.l:gap.r):cx
        const sx=mix(from,q<0?r.left:r.right,(a-inside)/(edge-inside))
        paint(pixels,(y*width+x)*4,sx,v*(h-1),Math.min(edge-a,inside?a-inside:1)*width)
      }
    }
    return {data:pixels,width,height}
  }
  const button=collar||kind==="Blouse"||kind==="Cardigan"
  const torso=short?torsoMap(shape,alpha,source,settings):undefined
  // A cropped sleeve may leave too little information for the automatic
  // frame. Preserve the original crop and still allow manual alignment.
  const manual=short&&!torso&&(settings.printAngle||settings.printScale)
  const radians=limit(settings.printAngle??0,-20,20)*Math.PI/180
  const zoom=1+limit(settings.printScale??0,-20,20)/100
  const turnX=Math.cos(radians)/zoom,turnY=Math.sin(radians)/zoom
  const narrow=vest||short
  const centre=shape.neckDepth?base:w*.5
  const waist=rows.slice(Math.round(h*.53),Math.round(h*.74)).filter(r=>r.right-r.left>.26*w)
  const srcLeft=narrow?middle(waist.map(r=>r.left),w*.18)+.012*w:bodyLeft
  const srcRight=narrow?middle(waist.map(r=>r.right),w*.82)-.012*w:bodyRight
  const topGap=shape.neckDepth||.066
  const openCollar=button&&shape.neckDepth>.045
  const neckDepth=vest?.171:openCollar?.137:button?.03:.062
  const prof=button&&!short?classic:plain
  const widest=button&&!short?.26:.29
  const coreWidth=widthFactor*height*(torso?1.13:1)
  const armOuter:Curve=short?[[.055,.19],[.095,.323],[.119,.353],[.32,.506],[.37,.364]]:
    mid?[[.06,.16],[.099,.27],[.13,.32],[.21,.348],[.5,.43],[.58,.454],[.64,.32]]:
    [[.055,.132],[.093,.243],[.126,.302],[.185,.336],[.31,.365],[.62,.408],[.85,.425],[.885,.415],[.953,.412],[.955,.407]]
  const armInner:Curve=short?[[.055,.17],[.12,.235],[.277,.285],[.37,.349]]:
    mid?[[.06,.15],[.125,.20],[.314,.263],[.63,.311],[.64,.32]]:
    [[.055,.129],[.16,.217],[.366,.256],[.5,.272],[.735,.31],[.869,.32],[.955,.327]]
  const leftAnchor=shape.armLeft,rightAnchor=shape.armRight
  const cuffEnd=(right:boolean)=>{
    let end=.72
    for(let i=Math.floor(h*.55);i<h*.976;i++){
      const row=rows[i]
      if(row.right-row.left>.1*w&&(right?row.right>bodyRight+w*.052:row.left<bodyLeft-w*.052))end=i/h
    }
    return limit(end,.7,.962)
  }
  const endL=cuffEnd(false),endR=cuffEnd(true)
  // Stop above the first long break at the waist. A hand in a pocket
  // leaves a triangular opening where the side of the shirt should be.
  function hemPoint(left:boolean){
    const x=left?mix(srcLeft,centre,.08):mix(srcRight,centre,.08)
    for(let j=Math.floor(h*.74);j<h*.962;j++){
      const row=rows[j]
      if(x<row.left||x>row.right||row.gaps.some(g=>g.l<x&&x<g.r))return j/h-.018
    }
    return .94
  }
  const hemLeft=hemPoint(true),hemRight=hemPoint(false)
  const centerEnd=slits.length?Math.max(.822,1-slits.length/h-.03):.966
  const dip=(v:number)=>openCollar?Math.max(0,.056-v)*1.2:0
  for(let y=0;y<height;y++){
    const v=(y+.5)/height
    const body=vest?curve(v,[[0,.235],[.13,.216],[.275,.287],[.65,.246],[1,.281]]):curve(v,prof)
    const open=v<neckDepth&&(!button||openCollar)?(vest?.139:button?.069:.105)*(1-(v/neckDepth)**(button?1:2))**(button?1:.55):0
    const inner=curve(v,armInner),outer=curve(v,armOuter)
    const onArm=!vest&&v>(mid?.06:.055)&&v<length&&outer>inner
    const sleeveV=limit((v-.06)/(length-.06),0,1)
    const cx=limit(centre+shift+tilt*limit((v-neckDepth)/.82,0,1),w*.23,w*.77)
    const chestV=v<neckDepth?v/neckDepth*topGap:mix(topGap,.948,(v-neckDepth)/(1-neckDepth))
    const band=torso?.row(v)
    const shoulders=at(chestV)
    const srcNeck=shoulders.gaps.find(g=>g.l<cx+w*.06&&g.r>cx-w*.17)
    for(const side of [-1,1]){
      const left=side===-1
      const sleeveY=mix(.128,short?.41:mid?.64:(left?endL:endR)-.035,sleeveV)
      const iy=Math.round(sleeveY*(h-1)),cut=shape.sample[iy]
      const out=left?cut.min:cut.max
      const span=left?cut.splitLeft:cut.splitRight
      const estimate=left?leftAnchor:rightAnchor
      const armSpan=span?(left?span.l-out:out-span.r):limit(Math.abs((left?srcLeft:srcRight)-out),estimate*.63,estimate*1.16)
      const seam=left?srcLeft:srcRight
      const neckEdge=srcNeck&&open?(left?srcNeck.l:srcNeck.r):cx
      const cap=left?shoulders.left:shoulders.right
      const anchor=mix(seam,cap,limit((.255-chestV)*6,0,1))
      const bodyStart=limit(neckEdge,0,w-1)
      const bodyEnd=limit(anchor,0,w-1)
      const max=Math.min(width/2,Math.ceil(Math.max(body,onArm?outer:0)*coreWidth))
      for(let j=0;j<max;j++){
        const a=(j+.5)/coreWidth
        const idx=(y*width+(left?width/2-1-j:width/2+j))*4
        const sleeve=onArm&&a>=inner&&a<=outer
        if(openCollar&&a<open+1/coreWidth&&v<neckDepth&&v>.013+.011*(a/.071)**2){
          // Shade the small strip inside an open collar using plain cloth
          // next to the placket. This is an estimate, never a mirrored logo.
          paint(pixels,idx,cx+side*(.094+a*.42)*w,(.46+v*.36)*h,1,.66+.16*v/neckDepth)
        }else if(sleeve&&(a>=body||!band&&v<.335&&a>mix(inner,outer,.112))){
          const u=(a-inner)/Math.max(.001,outer-inner)
          const sx=out-side*mix(armSpan*.97,armSpan*.027,u)
          const edge=Math.min(a>body&&inner>body?a-inner:1,outer-a)*coreWidth
          const tone=1-.075*(1-u)**3
          paint(pixels,idx,sx,sleeveY*(h-1),edge,tone)
          if(torso?.cloth&&torso.turn){
            torso.cloth.finish(pixels,idx,tone,.55*torso.turn,torso.cloth.padding(sx,sleeveY*(h-1))*torso.turn,sx,sleeveY*(h-1))
          }
        }else if(a>=open&&a<body){
          const t=limit((a-open)/Math.max(.001,body-open),0,1)
          const regular=mix(cx,seam,a/widest)
          const flat=mix(bodyStart,bodyEnd,t)
          const sx=mix(flat,regular,limit((v-.132)*7,0,1)*limit((.9-v)*9,0,1))
          const edgeEnd=left?hemLeft:hemRight
          const fy=chestV+Math.max(0,(v-.69)/.31)*(mix(centerEnd,edgeEnd,t)-.948)+dip(v)*t
          const edge=Math.min(open&&!button?a-open:1,sleeve?1:body-a)*coreWidth
          const shading=1-.065*t**5
          if(band&&torso){
            const u=side*a/.286
            const blend=limit((v-.036)/.075,0,1)
            const x=mix(sx,band.cx+u*band.dx,blend)
            const y=mix(fy*(h-1),band.y+u*band.dy,blend)
            paint(pixels,idx,x,y,edge,shading)
            if(torso.cloth){
              const fold=.72+.2*limit((v-.8)/.093,0,1)
              const fill=Math.max(torso.turn,settings.printAngle||settings.printScale?1:0)
              torso.cloth.finish(pixels,idx,shading,fold*torso.turn,torso.cloth.padding(x,y)*fill,x,y)
            }
          }else if(manual){
            const dx=sx-centre-shift,dy=fy*(h-1)-h*.45
            paint(pixels,idx,centre+shift+turnX*dx+turnY*dy,h*.45+turnX*dy-turnY*dx,edge,shading)
          }else paint(pixels,idx,sx,fy*(h-1),edge,shading)
        }
      }
    }
  }
  return {width,height,data:pixels}
}
