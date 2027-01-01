import {duration,frameTest,type Update,type Result} from "./frame-test"
import type {Form} from "./sculpt"
import {turnBudget,turnBuffer,levels,slowFrames,type Tier} from "./graphics"
import * as T from "three"
import {buildRig,type Body,type Back,type Pose} from "./rig"
import type {Texture} from "./turn"

type Model=ReturnType<typeof buildRig>
// Keep the orthographic projection identical on WebGL and software, including
// the lower-body crop on short avatars. Model Y increases from the ground up.
export function framing(scale:number,zoom:number,lower:number){
  const full=Math.max(1,scale),close=scale*403
  const range=660*full*(1-zoom)+close*zoom
  const top=630*full*(1-zoom)+(639-251*lower)*scale*zoom
  return {range,top}
}
// The same geometry and bone transforms are also drawn on devices that have
// WebGL disabled. A small depth buffer keeps this path independent of the GPU.
export function raster(w:number,h:number){
  const z=new Float32Array(w*h)
  let coords=new Float32Array(0)
  return (model:Model,pixels:Uint8ClampedArray,angle:number,scale:number,zoom:boolean|number,lower=0,crop?:{range:number;top:number;center?:number},region?:{id:string;mask:Uint8Array})=>{
    pixels.fill(0);z.fill(-Infinity)
    const mask=region?.mask,selected=region&&model.cache.get(region.id)?.mesh
    mask?.fill(0)
    const rot=Math.cos(angle),sin=Math.sin(angle)
    const {range,top}=crop??framing(scale,Number(zoom),lower)
    const f=h/range,fy=f*scale
    const y0=top*f,x0=w*.5-(crop?.center??0)*f
    const bones=model.rig.boneMatrices!
    for(const mesh of model.meshes){
      const g=mesh.geometry.attributes,index=mesh.geometry.index!.array
      const img=mesh.material.uniforms.image.value.image
      const pos=g.position.array,norm=g.normal.array,uv=g.uv.array,mix=g.panel.array
      const ids=g.skinIndex.array,k=g.skinWeight.array,tone=g.tone.array
      const count=g.position.count
      if(coords.length<count*4)coords=new Float32Array(count*4)
      for(let i=0;i<count;i++){
        const j=i*3,l=i*4,a=ids[l]*16,b=ids[l+1]*16,u=k[l],v=k[l+1]
        const x=pos[j],y=pos[j+1],zz=pos[j+2]
        const m0=bones[a]*u+bones[b]*v,m1=bones[a+1]*u+bones[b+1]*v,m2=bones[a+2]*u+bones[b+2]*v
        const m4=bones[a+4]*u+bones[b+4]*v,m5=bones[a+5]*u+bones[b+5]*v,m6=bones[a+6]*u+bones[b+6]*v
        const m8=bones[a+8]*u+bones[b+8]*v,m9=bones[a+9]*u+bones[b+9]*v,m10=bones[a+10]*u+bones[b+10]*v
        const X=x*m0+y*m4+zz*m8+bones[a+12]*u+bones[b+12]*v
        const Y=x*m1+y*m5+zz*m9+bones[a+13]*u+bones[b+13]*v
        const Z=x*m2+y*m6+zz*m10+bones[a+14]*u+bones[b+14]*v
        coords[l]=x0+f*(X*rot+Z*sin)
        coords[l+1]=y0-fy*Y
        coords[l+2]=Z*rot-X*sin
        const nx=norm[j]*m0+norm[j+1]*m4+norm[j+2]*m8
        const ny=norm[j]*m1+norm[j+1]*m5+norm[j+2]*m9
        const nz=norm[j]*m2+norm[j+1]*m6+norm[j+2]*m10
        const nz2=nz*rot-nx*sin,nx2=nx*rot+nz*sin
        coords[l+3]=.69+.25*Math.max(0,-.5*nx2+.58*ny+.86*nz2)+.13*Math.max(0,nz2)+.05*ny
      }
      for(let t=0;t<index.length;t+=3){
        const a=index[t],b=index[t+1],c=index[t+2]
        const ax=coords[4*a],ay=coords[4*a+1],bx=coords[4*b],by=coords[4*b+1],cx=coords[4*c],cy=coords[4*c+1]
        // A sleeve fold or lock of hair may be much narrower than one
        // pixel. Skip empty bounds before calculating interpolation weights.
        const x1=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x2=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)))
        if(x1>x2)continue
        const y1=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y2=Math.min(h-1,Math.floor(Math.max(ay,by,cy)))
        if(y1>y2)continue
        const dx=bx-ax,dy=by-ay,sx=cx-ax,sy=cy-ay,area=dx*sy-dy*sx
        if(Math.abs(area)<.0001)continue
        const da=coords[4*a+2],db=coords[4*b+2],dc=coords[4*c+2]
        for(let y=y1;y<=y2;y++){
          const row=y*w,ys=(y-ay)*sx,yd=dx*(y-ay)
          let left=x1,right=x2
          // A long angled triangle covers a thin slice of its rectangle.
          // Clip large rows conservatively using q,r,p >= -epsilon. Use
          // the original edge test for the final decision, in either winding.
          if(x2-x1>10){
            const pad=area*.000011
            if(sy!==0){
              const edge=ax+(ys-pad)/sy
              if(sy*area>0)left=Math.max(left,Math.ceil(edge))
              else right=Math.min(right,Math.floor(edge))
            }
            if(dy!==0){
              const edge=ax+(yd+pad)/dy
              if(dy*area>0)right=Math.min(right,Math.floor(edge))
              else left=Math.max(left,Math.ceil(edge))
            }
            if(sy!==dy){
              const edge=ax+(area+pad+ys-yd)/(sy-dy)
              if((sy-dy)*area>0)right=Math.min(right,Math.floor(edge))
              else left=Math.max(left,Math.ceil(edge))
            }
          }
          for(let x=left;x<=right;x++){
            const q=((x-ax)*sy-ys)/area
            if(q<-.00001)continue
            const r=(yd-dy*(x-ax))/area,p=1-q-r
            if(r<-.00001||p<-.00001)continue
            const d=p*da+q*db+r*dc,at=row+x
            if(d<=z[at])continue
            z[at]=d
            if(mask)mask[at]=Number(mesh===selected)
            const light=p*coords[4*a+3]+q*coords[4*b+3]+r*coords[4*c+3]
            let weight=p*mix[a]+q*mix[b]+r*mix[c],off=0
            if(weight>0){
              const tx=(p*uv[a*2]+q*uv[b*2]+r*uv[c*2])*img.width
              const ty=(p*uv[a*2+1]+q*uv[b*2+1]+r*uv[c*2+1])*img.height
              off=4*(Math.max(0,Math.min(img.height-1,Math.floor(ty)))*img.width+Math.max(0,Math.min(img.width-1,Math.floor(tx))))
              weight*=img.data[off+3]/255
            }
            for(let l=0;l<3;l++)pixels[at*4+l]=light*((p*tone[3*a+l]+q*tone[3*b+l]+r*tone[3*c+l])*255*(1-weight)+img.data[off+l]*weight)
            pixels[at*4+3]=255
          }
        }
      }
    }
  }
}

// Fit the entire shoe arc during a turn, including the forward foot in Step.
export function shoeFrame(scale:number,aspect:number,step:number,poise:number,shift:number){
  const range=Math.max(218*scale,(152+step*78+poise*39+Math.abs(shift)*17)/Math.max(.5,aspect))
  return {range,top:range*.82}
}
export type Inspection="Waist"|"Left cuff"|"Right cuff"
// Project the actual moving wrist into the same camera plane as the rasterizer.
// Left and right belong to the wearer, including when viewed from the back.
export function inspectionFrame(model:Model,area:Inspection,angle:number,scale:number,aspect:number){
  const waist=area==="Waist",side=area==="Left cuff"?1:-1
  const joint=model.rig.getBoneByName(waist?"spine":"elbow"+side)!
  const point=waist?new T.Vector3(0,-12,0):new T.Vector3(side*5,-72,8)
  point.applyMatrix4(joint.matrixWorld)
  const center=point.x*Math.cos(angle)+point.z*Math.sin(angle)
  const range=Math.max((waist?222:165)*scale,(waist?166:89)/Math.max(.5,aspect))
  const top=point.y/model.group.scale.y*scale+range*.5
  return {top,range,center}
}
export type Controls={inspection?:Inspection;auto?:boolean;feet?:boolean;angle:number;playing:boolean;pose:Pose;zoom:boolean;lower?:boolean;headshot?:boolean;reduced:boolean}
export function studio(canvas:HTMLCanvasElement,lost:()=>void,slow:()=>void,firstDraw?:(detailed:boolean,software:boolean)=>void){
  let detailed=false,reported=-1
  const ctx=canvas.getContext("webgl2",{antialias:true,alpha:true,premultipliedAlpha:true})
  const gpu=ctx?new T.WebGLRenderer({context:ctx,canvas,alpha:true,antialias:true}):null
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-175,175,660,0,.1,3000)
  if(gpu)gpu.debug.onShaderError=lost
  const cpu=gpu?null:canvas.getContext("2d")
  if(!gpu&&!cpu)throw Error("Canvas unavailable")
  let width=0,height=0,tier:Tier="performance",stalls=0
  let frame:ImageData|undefined,paint:ReturnType<typeof raster>|undefined
  const budget=turnBudget()
  let lowResolution=false,underPressure=false
  function size(moving:boolean,adaptive:boolean){
    underPressure=adaptive
    lowResolution=moving
    const next=turnBuffer(tier,canvas.clientHeight||440,window.devicePixelRatio,!gpu,moving,!!config.auto,adaptive)
    // A close-up needs room for elbows. Use spare horizontal canvas space
    // without changing the visible height, and cap work on wide screens.
    if(config.zoom&&canvas.clientHeight>0)next.width=Math.max(next.width,Math.floor(next.height*Math.min(.88,canvas.clientWidth/canvas.clientHeight)))
    if(width===next.width&&height===next.height)return
    width=next.width;height=next.height
    if(gpu)gpu.setSize(width,height,false)
    else{
      canvas.width=width;canvas.height=height
      frame=cpu!.createImageData(width,height)
      paint=raster(width,height)
    }
  }
  let model:Model|undefined,scale=1,raf=0,active=true,dirty=true,last=0,time=0,angle=0,shift=1,walk=0,step=0,inspect=0,poise=0,focus=0,lower=0,footFocus=0,drag=0
  let config:Controls={angle:0,playing:false,pose:"Relaxed",zoom:false,reduced:false}
  let test:{light:number;meter:ReturnType<typeof frameTest>;report:(event:Update)=>void;time:number;moving:boolean;remaining:number}|undefined
  function endTrial(event?:Update){
    if(!test)return
    const prev=test
    test=undefined
    budget.reset()
    angle=config.angle*Math.PI/180
    time=prev.time
    drag=0
    dirty=true
    if(event)prev.report(event)
    schedule()
  }
  const interrupt=(why:string)=>endTrial({interrupted:why})
  const stop=()=>{cancelAnimationFrame(raf);raf=0}
  function schedule(){if(!raf&&active&&model)raf=requestAnimationFrame(draw)}
  function draw(t:number){
    raf=0
    if(!model||!active)return
    // Honor idle frame limits. Active turns use the same responsive path
    // for the normal viewer and for the rotation check.
    const rotating=test||Math.abs(Math.sin((config.angle*Math.PI/180-angle)*.5))>.0025
    if(!dirty&&t-last<(rotating?15:gpu?levels[tier].interval:76)){schedule();return}
    if(!dirty&&!test&&tier==="balanced"&&config.playing){
      stalls=slowFrames(stalls,t-last)
      if(stalls===10)slow()
    }
    // Time this draw separately from waiting for the browser’s next frame.
    // This includes submission, not presentation or asynchronous GPU work.
    const started=test?performance.now():0
    // Auto can temporarily lower pixel count on a sustained slow turn.
    // Keep inspection views sharp and skip short, reduced-motion turns.
    const adaptive=budget.next(t,!!config.auto&&tier!=="high"&&!!rotating&&
      !config.zoom&&!config.headshot&&(!!test||!config.reduced))
    const movingBuffer=gpu?adaptive:!!test||(!config.reduced&&!!rotating)
    if(test&&adaptive)test.light++
    if(dirty||movingBuffer!==lowResolution||adaptive!==underPressure)size(movingBuffer,adaptive)
    const dt=Math.min(.11,(t-last)*.001)
    last=t;dirty=false
    const phase=test?.meter.phase(t)??0
    const dest=config.angle*Math.PI/180+phase*2*Math.PI
    const diff=Math.atan2(Math.sin(dest-angle),Math.cos(dest-angle))
    const gap=Math.abs(diff)<.005?0:diff
    const sway=config.pose==="Relaxed"?1:0,stride=config.pose==="Step"?1:0
    const gait=Number(config.pose==="Walk")
    const lift=Number(config.pose==="Inspect"),stance=Number(config.pose==="Poised")
    const closer=Number(config.zoom),down=Number(!!config.lower&&config.zoom),feet=Number(!!config.feet&&config.zoom)
    const easing=config.reduced?1:1-Math.exp(-dt*15)
    const approach=(from:number,to:number)=>Math.abs(to-from)<.002?to:from+(to-from)*easing
    walk=approach(walk,gait);inspect=approach(inspect,lift);poise=approach(poise,stance)
    focus=approach(focus,closer);lower=approach(lower,down);footFocus=approach(footFocus,feet)
    // A small, damped twist follows the turn. Always release to the bind
    // position, including on a paused or reduced-motion avatar.
    drag=config.reduced?0:approach(drag,Math.max(-1,Math.min(1,gap*2)))
    angle=test||gap===0?dest:angle+gap*easing
    shift+=(sway-shift)*easing;step+=(stride-step)*easing
    const playing=test?.moving??config.playing
    if(playing)time+=dt
    model.pose(time,shift,step,inspect,poise,drag,playing,walk)
    let crop:{range:number;top:number;center?:number}|undefined=config.headshot?{top:scale*645,range:scale*210}:undefined
    if(config.zoom&&config.inspection&&!crop)crop=inspectionFrame(model,config.inspection,angle,scale,width/height)
    if(footFocus&&!crop){
      const base=framing(scale,focus,lower)
      const end=shoeFrame(scale,width/height,step+walk,poise,shift)
      crop={top:base.top+(end.top-base.top)*footFocus,range:base.range+(end.range-base.range)*footFocus}
    }
    if(gpu){
      const {range,top}=crop??framing(scale,focus,lower)
      camera.top=top
      camera.bottom=camera.top-range
      const center=crop?.center??0
      camera.left=center-range*width/height*.5;camera.right=center+range*width/height*.5
      camera.position.set(-Math.sin(angle)*1100,0,Math.cos(angle)*1100)
      camera.lookAt(0,0,0)
      camera.updateProjectionMatrix()
      model.group.scale.y=scale
      gpu.render(scene,camera)
    }else if(frame&&paint){
      paint(model,frame.data,angle,scale,focus,lower,crop)
      cpu!.putImageData(frame,0,0)
    }
    canvas.dataset.ready=gpu?"webgl":"software"
    if(firstDraw&&Number(detailed)>reported){
      reported=Number(detailed)
      firstDraw(detailed,!gpu)
    }
    if(test){
      const submitted=performance.now()
      const sample=test.meter.submitted(submitted,submitted-started)
      if(sample){
        const result:Result={...sample,tier,software:!gpu,width,height,adaptiveFrames:test.light}
        endTrial({result})
        return
      }
      const remaining=Math.ceil((1-phase)*duration/1000)
      if(remaining!==test.remaining){
        test.remaining=remaining
        test.report({remaining})
      }
    }
    if(test||lowResolution||config.playing||walk!==gait||inspect!==lift||poise!==stance||focus!==closer||lower!==down||footFocus!==feet||Math.abs(drag)>.002||Math.abs(gap)>.005||Math.abs(sway-shift)+Math.abs(stride-step)>.003)schedule()
  }
  function setVisible(){
    active=!document.hidden&&visible
    budget.reset()
    if(active){dirty=true;schedule()}else{
      interrupt("Keep the avatar visible for all 30 seconds.")
      stop()
    }
  }
  const resize=new ResizeObserver(()=>{
    if(test)interrupt("The preview resized. Try again with the same window size.")
    dirty=true;schedule()
  })
  resize.observe(canvas)
  let visible=true
  const observer=new IntersectionObserver(([e])=>{visible=e.isIntersecting;setVisible()})
  observer.observe(canvas)
  document.addEventListener("visibilitychange",setVisible)
  canvas.addEventListener("webglcontextlost",lost)
  return {
    software:!gpu,
    testRotation(report:(event:Update)=>void){
      if(!active||!model||!canvas.dataset.ready){
        report({interrupted:"Wait for the model to load, then try again."})
        return
      }
      budget.reset()
      test={light:0,meter:frameTest(),report,time,moving:config.playing,remaining:duration/1000}
      report({remaining:test.remaining})
      dirty=true;schedule()
    },
    cancelTest(){endTrial()},
    outfit(body:Body,maps:Map<string,Texture>,continuous:boolean,back:Back|undefined,next:Tier,form?:Form){
      interrupt("The outfit or quality changed. Start a new test when ready.")
      budget.reset()
      tier=next;stalls=0
      const old=model
      model=buildRig(body,maps,continuous,back,tier,old,form)
      detailed=!!form
      scale=body.scale
      if(old){scene.remove(old.group);old.dispose()}
      scene.add(model.group)
      dirty=true;schedule()
    },
    update(next:Controls){
      if(test&&(["angle","zoom","pose","headshot","lower","feet","auto","inspection"] as const).some(k=>config[k]!==next[k])){
        interrupt("The view changed. Start a new test when ready.")
      }
      config=next
      dirty=true;schedule()
    },
    dispose(){
      test=undefined;active=false;stop();observer.disconnect();resize.disconnect()
      document.removeEventListener("visibilitychange",setVisible)
      canvas.removeEventListener("webglcontextlost",lost)
      model?.dispose()
      gpu?.dispose()
    }
  }
}
