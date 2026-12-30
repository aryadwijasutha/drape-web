import {bendField,flexSleeve,type FlexPoint} from "./sleeve-motion"
import {shapePanel} from "./side-shape"
import {bustRise,frontOffset} from "./bust"
import {gait,walkingLeg} from "./walk"
import {layerGap} from "./top-pattern"
import {relief,hasYoke} from "./cloth-response"
import {freePanel} from "./skirt-contact"
import {skirtStyle} from "./dress-pattern"
import {finishPanel,foldField,morph} from "./sewing"
import {type Form,addForm} from "./sculpt"
import {levels,type Tier} from "./graphics"
import * as T from "three"
import {faces,vertexPositions} from "./face-surface"
import type {mannequin,Ring,Surface,Texture} from "./turn"
import {clamp} from "./closet"

export type Body=ReturnType<typeof mannequin>
export type {Pose} from "./walk"
export type Back=import("./back-panel").BackMap
const unit=(n:number)=>clamp(n,0,1)
const ramp=(v:number,a:number,b:number)=>{const t=unit((v-a)/(b-a));return t*t*(3-2*t)}

// All lengths are in the fitting model's local units. Every skin and apparel
// layer uses this same bind pose, including the bag handles and shoe soles.
function skeleton(body:Body){
  const bones:T.Bone[]=[]
  function joint(name:string,x:number,y:number,z:number,parent?:number){
    const bone=new T.Bone()
    bone.name=name
    bone.position.set(x,630-y,z)
    if(parent!==undefined){
      const base=bones[parent]
      base.updateWorldMatrix(true,false)
      base.worldToLocal(bone.position)
      base.add(bone)
    }
    bones.push(bone)
  }
  joint("hip",0,318,0)
  joint("spine",0,252,0,0)
  joint("head",0,109,0,1)
  for(const side of [-1,1]){
    joint("shoulder"+side,side*body.shoulder,148,0,1)
    joint("elbow"+side,side*(body.wrist-5),239,-3,bones.length-1)
    joint("knee"+side,side*29,452,0)
    joint("ankle"+side,side*29,605,0)
  }
  if(body.parts.some(s=>s.joint==="carry"))joint("handbag",-body.wrist,346,10,4)
  const roots=bones.filter(b=>!b.parent)
  roots.forEach(b=>b.updateMatrixWorld(true))
  const rig=new T.Skeleton(bones)
  return {rig,roots,bones}
}
function weights(joint:Surface["joint"],y:number,right:boolean):[number,number,number]{
  if(joint==="carry")return [11,11,0]
  const n=right?7:3
  if(joint==="arm"){
    if(y<192)return [1,n,ramp(y,132,174)]
    return [n,n+1,ramp(y,214,262)]
  }
  // The upper part of a trouser panel reaches the spine-weighted waist.
  // Its leg motion only starts below the hip.
  if(joint==="leg"&&y>=300){
    if(y<455)return [0,n+2,ramp(y,334,445)]
    return [n+2,n+3,ramp(y,455,574)]
  }
  if(joint==="head")return [1,2,1-ramp(y,101,152)]
  return [0,1,1-ramp(y,183,300)]
}
// Store rest positions only for free hems. Trim shares the same field as
// the fabric. A turn cannot permanently stretch a cached garment.
type Hem={i:number;x:number;z:number;amount:number;y?:number}
type Batch={flex:FlexPoint[];swing:Hem[];pos:number[];index:number[];colors:number[];uv:number[];panel:number[];joints:number[];skin:number[];image?:Texture}
function batch(image?:Texture):Batch{return {flex:[],swing:[],pos:[],index:[],colors:[],uv:[],panel:[],joints:[],skin:[],image}}
function point(b:Batch,x:number,y:number,z:number,u:number,v:number,amount:number,rgb:number[],bone:[number,number,number],shade=1){
  b.pos.push(x,630-y,z)
  b.uv.push(u,v)
  b.panel.push(amount)
  for(const c of rgb)b.colors.push(c/255*shade)
  b.joints.push(bone[0],bone[1],0,0)
  b.skin.push(1-bone[2],bone[2],0,0)
}
function shell(b:Batch,s:Surface,back:boolean,continuous:boolean,tier:Tier,contour:Body["contour"],form?:Form){
  const rings=s.rings
  const first=rings[0][0],last=rings.at(-1)![0]
  const radius=Math.max(...rings.map(row=>row[3]))
  const detail=levels[tier]
  // The waist of a one-piece is a shared seam. Give both panels the
  // same angular samples, radii and bone weights at that boundary.
  const joined=s.sewn?.one&&s.joint!=="arm"
  const skirt=s.sewn&&!s.bodice&&!s.inseam&&!s.trousers&&s.joint==="torso"&&first===256&&last>365?skirtStyle(s.material??""):undefined
  const sides=skirt?.pleat?tier==="high"?96:64:detail.sides[s.cut||joined||skirt?0:radius<9?1:radius<22?2:3]
  const fabric=b.image?.fabric
  const folds=foldField(form,s)
  const cloth=s.response
  const zone=s.bodice?"body":s.joint==="arm"?"arm":"seat"
  const g=s.sewn
  const override=cloth?.custom?cloth.family:undefined
  const structured=override?override==="denim"||override==="tailored":["Jeans","Denim jacket","Blazer","Coat","Dress trousers"].includes(s.material??"")
  const soft=override?override==="fluid"||override==="knit":["Satin skirt","Blouse","Linen trousers","Wide-leg trousers","Cardigan"].includes(s.material??"")
  const stretch=override==="sport"
  const strength=s.material==="Leggings"?.12:stretch?.36:structured?.54:soft?1.36:1
  const frequency=structured?5:soft?9:7
  const base=fabric&&!back?fabric.slice(1).match(/../g)!.map(k=>parseInt(k,16)):s.color
  const mid=(a:Ring,l:Ring,t:number,i:number)=>a[i]+(l[i]-a[i])*t
  const right=s.inseam?s.inseam>0:rings[0][1]>0
  const mask:boolean[]=[],depths:number[]=[],clipped:number[]=[]
  const start=b.pos.length/3
  let row=0
  function slice(a:Ring,l:Ring,t:number){
    const y=mid(a,l,t,0),cx=mid(a,l,t,1),cz=mid(a,l,t,2)
    const rx=mid(a,l,t,3),rz=mid(a,l,t,4)
    const progress=(y-first)/Math.max(1,last-first)
    const bone=weights(s.joint,y,right)
    const rise=s.bust?bustRise(s.bust,y):0
    for(let i=0;i<sides;i++){
      const theta=2*Math.PI*i/sides,cos=Math.cos(theta),sin=Math.sin(theta)
      const local=rx*sin
      // Shape folds across compression points. Keep the projected print registered
      // with the same panel as the elbow, knee and waist move.
      let wave=0
      if(s.folds&&radius>10&&!s.shoe){
        const vertical=.54*Math.sin(frequency*theta+.019*y)+.21*Math.cos(11*theta-.035*y)
        const dy=y-(s.inseam?451:s.bodice?248:235)
        const crease=Math.sin(.36*dy+sin*2.3)*Math.exp(-dy*dy/590)
        wave=strength*(vertical+crease*(s.inseam?1.15:.82))*ramp(y,first,first+14)*ramp(y,last,last-6)
      }
      let drop=0
      if(folds&&g){
        const ease=.33+.67*unit(g.pad/15)
        const strengthByCut=(s.material==="Leggings"?.09:stretch?.49:structured?.84:soft?1.15:1)*ease
        const blendIn=s.inseam?ramp(y,337,383):ramp(y,first,first+26)
        const intensity=strengthByCut*blendIn
        const pinned=(g.one||g.tuck)&&s.bodice||s.joint==="arm"
        const loose=1-(pinned?1:0)*ramp(y,last-14,last)
        wave=(.34*wave+intensity*morph(folds,i/sides,progress,0))*loose
        if(s.bodice){
          if(y>249||g.layer)wave=Math.max(wave,-.96)
        }
        drop=(pinned||g.front||s.inseam&&s.material==="Leggings")?0:intensity*morph(folds,i/sides,progress,1)
      }
      if(cloth){
        const force=zone==="body"?cloth.chest:zone==="seat"?cloth.hip:0
        const anchor=zone==="body"?190:305
        const smooth=force*Math.exp(-(((y-anchor)/31)**2))
        const reliefOffset=relief(cloth,zone,y,sin,cos,theta,last,!!g?.front)
        wave=wave*(1-.65*smooth)+Math.max(-.91,Math.min(2.85,reliefOffset))
        if(zone==="arm")wave*=.58+.37*cos*cos
        if(zone==="body"){
          if(g?.layer||y>=245)wave=Math.max(-.96,wave)
          if(g?.collar&&cos>0){
            const edge=g.layer&&g.closure==="open"?layerGap(s.material??"",y,g.opening):0
            wave*=.06+.94*ramp(Math.abs(Math.abs(local)-edge),4,13)
          }
        }
      }
      if(joined&&s.bodice){
        wave*=ramp(y,256,239)
        drop=0
      }
      let creaseLight=1
      if(s.finish){
        // Warp in local panel coordinates so ridges, highlights and hems
        // stay on the garment through all poses and viewpoints.
        switch(s.finish){
          case "hood":{
            const fold=Math.cos(theta*5+.018*y)*ramp(y,119,172)
            wave+=2.6*fold
            creaseLight+=.11*fold-.16*ramp(y,126,106)
            break
          }
          case "wrap":{
            const f=ramp(y,100,131)
            const phase=(y+.009*local*local-.14*local)*.42+sin
            wave+=f*(1.55*Math.cos(phase)+.85*Math.sin(theta*6))
            creaseLight+=f*(.09*Math.cos(phase)-.046*Math.sin(phase)-.03)
            drop+=ramp(y,last-33,last)*(3*cos-4*sin)
            break
          }
          case "cap":creaseLight-=.17*ramp(Math.cos(theta*6),.92,1);break
          case "rib":creaseLight+=.085*Math.cos(18*theta);break
          case "woven":creaseLight+=.052*Math.sin(22*theta+y*.7);break
          case "visor":drop+=7.2*sin*sin;break
          case "fringe":{
            const f=Math.cos(theta*7+.01*y)
            wave+=f*.76
            creaseLight+=.08*f
            drop+=ramp(y,last-19,last)*sin*2.7
            break
          }
          case "tie":creaseLight+=.094*Math.sin(theta*4)*ramp(y,173,149);break
          case "links":creaseLight+=.23*Math.sin(theta*9);break
          case "crescent":{
            drop+=22*(1-ramp(y,369,405))*cos*cos
            creaseLight+=.07*Math.sin(theta*6+progress*4)
            wave+=1.2*Math.sin(theta*7+progress*4)
            break
          }
        }
      }
      if(skirt){
        // Fold the full circumference, keeping the seat and waist intact.
        // Each pleat has a lit ridge and a shaded valley. Bias cuts open
        // farther down and sweep across the panel as the fabric hangs.
        const full=ramp(y,258,skirt.bias?last-25:Math.min(385,last-12))
        const k=skirt.count
        const phase=theta*k+(skirt.pleat?0:Math.sin(theta*3)*.74+(skirt.bias?3.8:.48)*(1-progress))
        const valley=Math.cos(phase)
        const lift=full*(.58+.42*progress)
        const fold=skirt.pleat?valley-.22*Math.cos(2*phase):valley+.23*Math.cos(phase*2+.7)
        wave=wave*(skirt.pleat?.1:.7)+skirt.lift*lift*fold
        drop+=ramp(y,last-43,last)*Math.min(1,skirt.lift/3)*(skirt.pleat?.7:2.05)*valley
        creaseLight+=lift*((skirt.pleat?.19:.021*skirt.lift)*fold-.042*Math.sin(phase))
        if(skirt.bias)creaseLight+=.19*full*Math.exp(-((valley-.9)**2)*8)
      }
      if(g?.one&&s.bodice&&s.material==="Evening dress"){
        const diagonal=Math.sin(.21*y+.055*local+.00095*local*local)
        const factor=ramp(y,256,230)*ramp(y,132,157)*ramp(cos,0,.6)
        wave+=1.9*factor*diagonal
        creaseLight+=.15*factor*diagonal
      }
      if(s.inseam&&g){
        const ankle=last-y
        if(s.material==="Joggers"){
          const elastic=ramp(ankle,11,18)*ramp(ankle,54,17)
          const fold=Math.cos(theta*10+y*.087)
          wave+=1.25*elastic*fold
          creaseLight+=.108*elastic*fold
        }else if(s.material==="Athletic shorts"){
          const slit=ramp(ankle,22,0)*ramp(sin*s.inseam,.76,1)
          drop-=7*slit
          creaseLight+=.14*slit
        }
        if(ankle<70&&g.compression>0){
          const front=unit(cos),a=g.compression
          const side=sin*s.inseam,tilt=side*(6+cos*2)+s.inseam*2
          const fold=(at:number,w:number)=>Math.exp(-((at/w)**2))
          // Two bias folds resting on the vamp. The back panel hangs lower.
          const ridge=fold(ankle-15-tilt,6)+.6*fold(ankle-34+tilt*.65,7)
          const trough=fold(ankle-24-tilt*.2,4.4)+.5*fold(ankle-44+tilt,5)
          const force=a*(.48+.71*front)
          wave+=force*(3.5*ridge-1.4*trough)
          drop+=Math.min(1,a)*ramp(ankle,29,0)*(2.9-10*front*front)
          creaseLight+=force*(.045*ridge-.14*trough)
        }
        if(s.material==="Chinos"||s.material==="Dress trousers"){
          const press=Math.exp(-Math.pow(sin*8,2))*ramp(y,342,385)*ramp(ankle,8,34)
          wave+=press*1.6
          creaseLight+=press*.095
        }
        if(s.material!=="Leggings"){
          const side=sin*s.inseam,back=unit(-cos)
          const dy=y-455+side*7
          const knee=Math.cos(.34*dy)*Math.exp(-dy*dy/292)
          wave+=knee*(.46+back*1.83)
          creaseLight+=knee*(.032+back*.077)
        }
      }
      // Soft square cross-sections keep a structured case flat at the front.
      const box=s.finish==="case"
      let x=cx+(rx+wave)*(box?sin*(1+.46*cos*cos):sin)
      const z=cz+(rz+wave)*(box?cos*(1+.46*sin*sin):cos)+(s.bust&&rise?frontOffset(s.bust,rise,x,cos):0)
      if(s.inseam){
        const split=ramp(y,313,360)
        const side=s.inseam
        // Each half shares the same centre line until the two legs separate.
        const outside=rx+Math.abs(cx)+wave
        x=side*outside*Math.max(0,side*sin)*(1-split)+x*split
      }
      let blend=back?ramp(-cos,.05,.45):s.cheek&&y>70?ramp(cos,.61,.81):ramp(cos,.025,s.cheek?.66:.42)
      // A sleeve can cross the chest in projection. Keep centre prints on
      // the bodice when the forearm turns away from the viewer.
      if(s.joint==="arm"&&s.folds&&s.rings[0][0]===131)blend*=ramp(Math.abs(x),Math.abs(cx)-rx*.62,Math.abs(cx)-rx*.2)
      let light=creaseLight
      if(s.bust&&rise&&cos>0){
        // A broad, shallow fold under a fitted bodice. Softer for loose cloth.
        const t=(y-s.bust.level)/(22+s.bust.ease*14)
        const intensity=Math.min(1,s.bust.depth/17)*(1-.58*s.bust.ease)
        const u=(Math.abs(x)-s.bust.span)/(s.bust.span*1.04)
        light*=1-intensity*.19*t*Math.exp(-.66*t*t-.84*u*u)*cos
      }
      if(s.folds){
        light+=strength*(.018*Math.cos(theta*frequency+y*.019)+.009*Math.sin(local*.55+y*.08))
        if(y>last-2&&last-first>20&&!(joined&&s.bodice))light*=.88
        if(Math.abs(cos)<.05)light*=.92
        if(s.bodice&&cos<0&&Math.abs(y-164+x*x*.001)<1.25&&hasYoke(s.material))light*=.88
      }
      if(g){
        if(s.inseam){
          const seam=Math.abs(cos)
          if(seam<.09)light*=.77+1.8*seam
          light*=1-.13*ramp(y,last-14,last)
          if(cos<0&&y<328)light*=.97
        }
        if(s.bodice)light*=1-.15*ramp(y,147,120)-(joined?.03:.095)*ramp(y,last-7,last)
        if(s.joint==="arm")light*=1-.14*ramp(y,last-16,last)
      }
      if(g&&s.bodice){
        if(s.material==="Knit top"||s.material==="Sweater"||s.material==="Cardigan"){
          light+=.035*Math.sin(theta*36+progress*2)
        }
        if(s.material==="Windbreaker"){
          light+=.058*Math.cos(13*theta+progress*6)
          if(Math.abs(y-173+Math.abs(local)*.37)<2.3)light*=.78
        }
      }
      if(s.fiber){
        const beard=y>=70&&first>62
        const grain=beard?.064:.038
        light*=.92+.086*Math.sin(y*.048+theta*3)+grain*Math.sin(theta*17+y*.04)
        light+=grain*Math.cos(theta*9-.09*y+Math.sin(3*theta+.02*y))
        if(beard)light*=.92+.11*progress
        light+=.16*Math.exp(-(((y-33)/10)**2))
      }
      if(s.ear)light*=.75
      if(s.neck||s.joint==="head"&&y>92)light*=.91
      if(s.inseam){
        if(y>320&&y<395)light*=1-.17*(1-ramp(Math.abs(x),0,9))
        if(cos<0&&y>290&&y<341&&s.material==="Jeans"){
          const pocket=Math.abs(Math.abs(x)-s.trousers!*.46)
          if(pocket<s.trousers!*.27&&Math.abs(y-338+pocket*.39)<2.8)light*=.86
        }
      }
      if(continuous&&cos<0&&(s.pattern==="Striped"||s.pattern==="Checked")&&(i%4===0||s.pattern==="Checked"&&row%4===0))light*=1.32
      // Anchor ink to the weave before displacing the surface.
      const printX=cloth&&!s.inseam?cx+local:x
      point(b,x,y+drop,z,back?.5-printX/(2.1*radius):(printX+150)/300,back?(y-first)/Math.max(.01,last-first):y/660,blend,base,bone,light)
      const j=b.pos.length/3-1
      depths.push(cos*rz)
      mask.push(!!s.cut?.(x,y,cos*rz)||(back?cos>0:false))
      if(row){
        const k=j+(i===sides-1?1-sides:1)
        const tri=(a:number,c:number,d:number)=>{
          if(!mask[a-start]&&!mask[c-start]&&!mask[d-start])b.index.push(a,c,d)
          else if(s.cut&&(!mask[a-start]||!mask[c-start]||!mask[d-start]))clipped.push(a,c,d)
        }
        tri(j-sides,j,k-sides);tri(k-sides,j,k)
      }
    }
    row++
  }
  slice(rings[0],rings[0],0)
  for(let j=1;j<rings.length;j++){
    const a=rings[j-1],l=rings[j]
    const crease=s.inseam&&g&&((l[0]>last-69&&g.compression>0)||(a[0]<482&&l[0]>429))
    const steps=Math.max(1,Math.ceil((l[0]-a[0])/(s.cut||crease?detail.steps:s.folds?detail.pleats:detail.spacing)))
    for(let i=1;i<=steps;i++)slice(a,l,i/steps)
  }
  // Subdivide triangles crossing a neckline or opening at the actual
  // pattern edge. Discarding entire triangles leaves stair steps.
  if(s.cut&&clipped.length){
    const intersections=new Map<string,number>()
    const cut=s.cut
    function edge(a:number,d:number){
      if(mask[a-start])[a,d]=[d,a]
      const key=a+"/"+d,prev=intersections.get(key)
      if(prev!==undefined)return prev
      const mix=(v:number[],n:number,i:number,t:number)=>v[a*n+i]*(1-t)+v[d*n+i]*t
      let lo=0,hi=1
      for(let i=0;i<8;i++){
        const t=(lo+hi)/2
        if(cut(mix(b.pos,3,0,t),630-mix(b.pos,3,1,t),depths[a-start]*(1-t)+depths[d-start]*t))hi=t
        else lo=t
      }
      const ndx=b.pos.length/3,y=630-mix(b.pos,3,1,lo)
      point(b,mix(b.pos,3,0,lo),y,mix(b.pos,3,2,lo),mix(b.uv,2,0,lo),mix(b.uv,2,1,lo),
        mix(b.panel,1,0,lo),base,weights(s.joint,y,right))
      intersections.set(key,ndx)
      return ndx
    }
    for(let i=0;i<clipped.length;i+=3){
      const polygon:number[]=[]
      for(let j=0;j<3;j++){
        const a=clipped[i+j],d=clipped[i+(j+1)%3]
        if(!mask[a-start])polygon.push(a)
        if(mask[a-start]!==mask[d-start])polygon.push(edge(a,d))
      }
      for(let j=2;j<polygon.length;j++)b.index.push(polygon[0],polygon[j-1],polygon[j])
    }
  }
  if(g&&!back)finishPanel(s,([x,y,z],shade,print)=>{
    const index=b.pos.length/3
    point(b,x,y,z,(x+150)/300,y/660,print,base,weights(s.joint,y,right),shade)
    return index
  },(a,d,c)=>b.index.push(a,d,c))
  // Cover open ends on short parts such as heels, cuffs and cap brims.
  if(!s.cut)for(const lower of [false,true]){
    const ring=lower?rings.at(-1)!:rings[0]
    const j=b.pos.length/3
    const edge=start+(lower?row-1:0)*sides
    point(b,ring[1],ring[0],ring[2],0,0,0,base,weights(s.joint,ring[0],right),.87)
    for(let i=0;i<sides;i++){
      const a=edge+i,c=edge+(i+1)%sides
      b.index.push(j,lower?c:a,lower?a:c)
    }
  }
  shapePanel(contour,s.joint,b.pos,start)
  bendField(s,b.pos,start,b.flex)
  if(g&&!g.tuck&&(s.bodice&&!g.one||(!s.inseam&&!s.trousers&&s.joint==="torso"&&last>365))){
    const twist=(skirt?s.material==="Pencil skirt"?.014:.105:g.layer?.067:.047)*strength*(.21+.79*unit(g.pad/12))
    for(let i=start;i<b.pos.length/3;i++){
      const y=630-b.pos[3*i+1]
      // A French tuck holds the center front at the waistband. The
      // side seams and the back hem can respond to walking and turning.
      const z=b.pos[3*i+2],x=b.pos[3*i]
      const hold=g.front?1-ramp(z/Math.max(1,Math.hypot(x,z)),-.16,.55):1
      const amount=twist*hold*ramp(y,Math.max(first+12,last-(skirt?159:85)),last)
      if(amount>.00005||skirt&&y>284)b.swing.push({i,x:b.pos[3*i],z:b.pos[3*i+2],amount,y:skirt?y:undefined})
    }
  }
}
const vert=`
#include <common>
#include <skinning_pars_vertex>
attribute vec3 tone;
attribute float panel;
varying vec3 fabric;
varying vec2 st;
varying float amount;
varying vec3 N;
void main(){
  st=uv; amount=panel; fabric=tone;
  #include <skinbase_vertex>
  #include <beginnormal_vertex>
  #include <skinnormal_vertex>
  N=normalMatrix*objectNormal;
  #include <begin_vertex>
  #include <skinning_vertex>
  #include <project_vertex>
}`
const frag=`
uniform sampler2D image;
varying vec3 fabric;
varying vec2 st;
varying float amount;
varying vec3 N;
void main(){
  vec4 tex=texture2D(image,st);
  vec3 c=mix(fabric,tex.rgb,amount*tex.a);
  vec3 n=normalize(N);
  float key=max(0.,dot(n,normalize(vec3(-.5,.58,.86))));
  float rim=pow(1.-abs(n.z),3.);
  float fill=.69+.29*key+.13*max(0.,n.z)+.05*n.y;
  gl_FragColor=vec4(c*fill+vec3(.09,.10,.14)*rim,1.);
}`
const blank={data:new Uint8ClampedArray(4),width:1,height:1}
function panel(b:Batch){
  const g=new T.BufferGeometry()
  g.setIndex(b.index)
  for(const [name,values,size] of [["position",b.pos,3],["uv",b.uv,2],["tone",b.colors,3],["panel",b.panel,1],["skinWeight",b.skin,4]] as const){
    g.setAttribute(name,new T.Float32BufferAttribute(values,size))
  }
  g.setAttribute("skinIndex",new T.Uint16BufferAttribute(b.joints,4))
  g.computeVertexNormals()
  const map=b.image??blank
  const image=new T.DataTexture(new Uint8Array(map.data.buffer,map.data.byteOffset,map.data.byteLength),map.width,map.height)
  image.magFilter=T.LinearFilter
  image.minFilter=T.LinearMipmapLinearFilter
  image.generateMipmaps=true
  image.needsUpdate=true
  const material=new T.ShaderMaterial({uniforms:{image:{value:image}},vertexShader:vert,fragmentShader:frag,side:T.DoubleSide})
  return new T.SkinnedMesh(g,material)
}
// Remove covered skin and shape each leg all the way up to the waist.
// These edits only affect the rig. Classic view retains its original pattern.
function fittedParts(body:Body){
  const waist=body.parts.find(s=>s.waistband)
  const result:Surface[]=[]
  for(const s of body.parts){
    if(s.waistband||s.inner==="shorts"&&body.hem)continue
    if(s.trousers&&waist){
      const side=Math.sign(s.rings[0][1]),w=s.trousers,seat=waist.rings[3][4]
      const edge=s.rings[2],start=s.rings[1]
      // Approach the crotch on the leg's own curve. A fixed full hip
      // width here creates a sharp corner before a narrow knee.
      const span=Math.abs(start[1])+start[3]
      const rings:Ring[]=[...waist.rings.slice(0,4),[337,side*w*.23,-.7,.57*w+.20*span,seat-.8],
        [346,side*span*.421,-.3,span*.579,start[4]],[350,side*span*.46,-.1,span*.54,start[4]],
        edge,...s.rings.slice(3)]
      result.push({...s,rings,inseam:side})
      continue
    }
    if(s.inner&&body.hem&&(s.inner==="torso"||s.inner==="leg"&&!body.skirt)){
      const y=s.inner==="leg"?body.hem-14:body.form.detailed?262:270
      const i=s.rings.findIndex(l=>l[0]>=y)
      if(i>0){
        const a=s.rings[i-1],b=s.rings[i]
        const edge=a.map((n,k)=>n+(b[k]-n)*(y-a[0])/(b[0]-a[0])) as Ring
        result.push({...s,rings:s.inner==="leg"?[edge,...s.rings.slice(i)]:[...s.rings.slice(0,i),edge]})
        continue
      }
    }
    if(s.joint==="arm"&&s.rings.at(-1)![0]===377){
      const sign=Math.sign(s.rings[0][1]),w=sign*body.wrist
      result.push({...s,rings:[...s.rings.slice(0,-3),[347,w,8,7.5,11],[354,w-sign,8.5,5.8,10]]})
      for(let k=0;k<4;k++){
        const z=8+(k-1.5)*5.2,tip=[369,375,377,373][k]
        result.push({...s,rings:[[345,w,z,5,3],[356,w-sign,z,4,2.6],[tip-4,w-sign*3,z+1,3,2.2],[tip,w-sign*5,z+2,1.5,1.4]]})
      }
      continue
    }
    result.push(s)
  }
  return result
}

type Cache=Map<string,{signature:string;image?:Texture;mesh:ReturnType<typeof panel>}>
export function buildRig(body:Body,maps:Map<string,Texture>,continuous=true,back?:Back,tier:Tier="balanced",previous?:{cache:Cache},form?:Form){
  const {bones,roots,rig}=skeleton(body)
  const group=new T.Group()
  group.add(...roots)
  const cloth=new Map<string,Surface[]>()
  for(const s of fittedParts(body)){
    const id=s.texture??""
    if(!cloth.has(id))cloth.set(id,[])
    cloth.get(id)!.push(s)
    if(back&&id===back.id&&s.bodice){
      const rings=s.rings.map(([y,x,z,rx,rz]):Ring=>[y,x,z-.2,rx+.1,rz+.6])
      const fabric=maps.get(id)?.fabric
      const color=fabric?fabric.slice(1).match(/../g)!.map(k=>parseInt(k,16)):s.color
      cloth.set("rear",[{...s,rings,color}])
    }
  }
  if(form&&body.form.detailed){
    cloth.set("@form",[])
    if(body.form.trainer)cloth.set(body.form.trainer.id,[])
  }
  if(body.head&&maps.has("portrait"))cloth.set("portrait",[])
  const outer=Array.from(cloth.keys()).filter(key=>key!=="rear"&&cloth.get(key)?.some(s=>s.bodice)).at(-1)
  // Transfer only unchanged parts of the last outfit. Never keep a growing
  // wardrobe cache or retain a photo after it has been taken off.
  const cache:Cache=new Map()
  for(const [id,parts] of cloth){
    const image=id==="rear"?back?.map:maps.get(id)
    const head=id==="portrait"?body.head:undefined
    const matchPattern=id!==outer||continuous&&!back
    const sculpt=form&&body.form.detailed&&(id==="@form"||id===body.form.trainer?.id)
    const signature=JSON.stringify([tier,matchPattern,parts,parts.some(s=>s.joint!=="head"&&s.joint!=="carry"&&s.rings[0][0]<395)?body.contour:0,body.haircut,sculpt?[body.form,body.wrist,!!body.head]:0,head?{...head,portrait:{...head.portrait,map:undefined}}:null])
    const old=previous?.cache.get(id)
    if(old&&old.signature===signature&&old.image===image){
      cache.set(id,old)
      previous!.cache.delete(id)
      continue
    }
    const surface=batch(image)
    const lids:{i:number;y:number;z:number;ink:boolean}[]=[]
    if(sculpt&&form){
      addForm(form,body,id!=="@form",()=>surface.pos.length/3,(x,y,z,c,bone,amount,blink)=>{
        if(blink)lids.push({i:surface.pos.length/3,y:630-y,z,ink:blink===1})
        point(surface,x,y,z,(x+150)/300,y/660,amount,c,[bone,bone,0])
      },(a,b,c)=>surface.index.push(a,b,c))
    }
    for(const s of parts)shell(surface,s,id==="rear",matchPattern&&id!=="rear",tier,body.contour,form)
    if(head){
      for(const p of vertexPositions(head))point(surface,p.x,p.y,p.z,p.u/256,p.v/336,p.amount,head.skin,[2,2,0])
      surface.index.push(...faces)
    }
    const mesh=panel(surface)
    if(lids.length)mesh.userData.lids=lids
    if(surface.swing.length)mesh.userData.swing=surface.swing
    if(surface.flex.length)mesh.userData.flex=surface.flex
    cache.set(id,{signature,image,mesh})
  }
  const meshes=Array.from(cache.values(),entry=>entry.mesh)
  for(const mesh of meshes){
    mesh.bind(rig,new T.Matrix4())
    mesh.frustumCulled=false
    group.add(mesh)
  }
  const face=cache.get("@form")?.mesh
  let closed=-1
  const [hip,spine,head]=bones
  const grip=bones[11]
  const hasBag=!!grip
  const parentRotation=new T.Quaternion(),down=new T.Vector3(0,-1,0),localGravity=new T.Vector3()
  const leg=body.skirt?body.parts.find(p=>p.inner==="leg")?.rings:undefined
  const hems=meshes.filter(mesh=>mesh.userData.swing).map(mesh=>({
    positions:mesh.geometry.attributes.position,move:freePanel(mesh.userData.swing,leg)
  }))
  const sleeves=meshes.filter(mesh=>mesh.userData.flex).map(mesh=>flexSleeve(mesh.userData.flex,mesh.geometry.attributes.position))
  const elbow=(index:number)=>{
    const angle=bones[index].rotation
    return unit((Math.hypot(angle.x,angle.z)-.065)/.89)
  }
  const hipFrame=new T.Matrix4()
  const contactFrames=leg?[5,9,6,10].map(i=>({i,local:new T.Matrix4()})):[]
  const relative=contactFrames.map(f=>f.local.elements)
  function pose(seconds:number,shift:number,step:number,inspect=0,poise=0,drag=0,allowBlink=true,walk=0){
    const cycle=walk?gait(seconds):undefined
    const sway=(cycle?.sway??0)*walk-drag+.145*Math.sin(seconds*1.57)*shift+.075*Math.sin(seconds*2.08)*poise
    const blink=Number(allowBlink)*(1-ramp(Math.abs(seconds%4.84-2.21),.018,.126))
    if(face?.userData.lids&&closed!==blink){
      const pos=face.geometry.attributes.position
      for(const {i,y,z,ink} of face.userData.lids){
        const eye=563.7+.08*(Math.abs(pos.getX(i))-11)
        pos.setY(i,y+(eye-y)*blink*(ink?.64:.98))
        pos.setZ(i,z-blink*(ink?0:4.5))
      }
      closed=blink
      pos.needsUpdate=true
    }
    const breath=Math.sin(seconds*1.63),drift=Math.sin(seconds*.83)
    const loose=Math.abs(shift)+step+poise
    const swayHip=shift-poise*1.21
    // Opposing shoulder and pelvis angles put weight over one planted
    // foot. Keep the ankles in world space. Inspect clears the side seams.
    hip.position.x=swayHip*11.8+loose*3.25*drift
    hip.rotation.z=swayHip*.055+loose*.011*drift
    hip.rotation.y=poise*.094-step*.043+loose*.012*drift
    spine.rotation.z=-swayHip*.107+loose*.008*drift
    spine.rotation.y=step*.17-shift*.066-poise*.257+loose*.024*drift
    spine.scale.set(1+.004*breath,1+.0058*breath,1+.014*breath)
    head.rotation.y=shift*.107-step*.171+poise*.244+loose*.101*Math.sin(seconds*.63)
    head.rotation.x=.013*breath+.029*step+.032*poise
    head.rotation.z=swayHip*.05
    hip.position.y=312
    if(cycle){
      hip.position.y+=walk*(cycle.height-312)
      hip.position.x+=walk*cycle.weight
      hip.rotation.z+=walk*cycle.cross*.039
      hip.rotation.y-=walk*cycle.travel*.09
      spine.rotation.y+=walk*cycle.travel*.20
      spine.rotation.z-=walk*cycle.cross*.069
      head.rotation.y-=walk*cycle.travel*.084
      head.rotation.x+=walk*.018*cycle.cross
    }
    for(const side of [-1,1]){
      const i=side>0?7:3
      const arm=bones[i],forearm=bones[i+1],knee=bones[i+2],foot=bones[i+3]
      const near=Number(side>0)
      arm.rotation.z=side*(.027+Math.max(0,body.bulk-7)*.003+.039*loose+.014*drift*loose+(hasBag&&side<0?.05:.183)*inspect)+shift*.041+poise*(near?.26:-.03)
      if(hasBag&&side<0)arm.rotation.z=Math.max(arm.rotation.z,-.063)
      arm.rotation.x=.088*loose+step*side*.25+poise*near*.21
      forearm.rotation.x=-.205*loose-near*.22*Math.abs(shift)-.033*breath*loose-poise*near*.77-.064*inspect
      forearm.rotation.z=side*.018*shift-poise*near*.59
      knee.position.x=side*(29+4*step+3*inspect)+hip.position.x*.34+poise*near*4
      knee.position.z=7*loose+step*side*17-4*side*shift+poise*(near?14:-9)
      foot.position.z=step*side*42+shift*side*9+poise*side*20
      foot.position.x=side*(29+step*5+4*inspect)+shift*(side<0?-6:2)+poise*(near?13:-2)
      foot.rotation.y=side*(.175*loose+.085*step+.093*inspect)+shift*.08+poise*.125
      knee.position.y=178;foot.position.y=25;foot.rotation.x=0
      if(cycle){
        const leg=walkingLeg(cycle,side,!!body.skirt)
        knee.position.y+=walk*(leg.kneeY-178)
        knee.position.z+=walk*leg.kneeZ
        foot.position.y+=walk*leg.rise
        foot.position.z+=walk*leg.foot
        foot.rotation.x=walk*leg.pitch
        foot.rotation.y+=walk*side*.083
        const free=hasBag&&side<0?.46:1
        arm.rotation.x+=walk*(.11+side*cycle.travel*.29*free)
        arm.rotation.z+=walk*side*(hasBag&&side<0?.014:.043)
        forearm.rotation.x-=walk*free*(.22-.079*side*cycle.travel)
      }
    }
    if(grip){
      // Keep the pivot inside the palm as the forearm rotates. Point the
      // bag down in world space with a slight sideways swing during a turn.
      bones[4].getWorldQuaternion(parentRotation)
      localGravity.set(-.022-.03*drift*loose,-1,.09*step+.075*sway).normalize()
      localGravity.applyQuaternion(parentRotation.invert())
      grip.quaternion.setFromUnitVectors(down,localGravity)
    }
    group.updateMatrixWorld(true)
    rig.update()
    if(contactFrames.length){
      hipFrame.fromArray(rig.boneMatrices!,0).invert()
      for(const {i,local} of contactFrames)local.fromArray(rig.boneMatrices!,i*16).premultiply(hipFrame)
    }
    if(sleeves.length){
      const left=elbow(4),right=elbow(8)
      for(const flex of sleeves)flex(left,right)
    }
    for(const hem of hems)hem.move(hem.positions,sway,relative)
  }
  function dispose(){
    for(const {mesh} of cache.values()){
      mesh.geometry.dispose()
      mesh.material.uniforms.image.value.dispose()
      mesh.material.dispose()
    }
    cache.clear()
    rig.dispose()
  }
  return {group,meshes,rig,pose,dispose,cache}
}
