import assert from "node:assert/strict"
import {raster} from "../app/renderer"
import {mannequin} from "../app/turn"
import {defaults} from "../app/closet"
import {buildRig} from "../app/rig"

// Compare raster coverage with an exhaustive oracle that has no row bounds.
const w=86,h=64,draw=raster(w,h),pixels=new Uint8ClampedArray(w*h*4)
const model=buildRig(mannequin(defaults("Men"),"Men",[],{},"#cb956e","#231918"),new Map(),true,undefined,"performance")
model.rig.boneMatrices!.fill(0)
for(const i of [0,5,10,15])model.rig.boneMatrices![i]=1
const mesh=model.meshes[0]
model.meshes.splice(1)
const g=mesh.geometry
g.setIndex([0,1,2])
for(let j=0;j<3;j++){
  g.attributes.skinIndex.setXYZW(j,0,0,0,0)
  g.attributes.skinWeight.setXYZW(j,1,0,0,0)
}
const check=(tri:number[])=>{
  const [ax,ay,bx,by,cx,cy]=tri
  const dx=bx-ax,dy=by-ay,sx=cx-ax,sy=cy-ay,area=dx*sy-dy*sx
  for(let j=0;j<3;j++)g.attributes.position.setXYZ(j,tri[j*2]-w/2,h-tri[j*2+1],0)
  draw(model,pixels,0,1,false,0,{top:h,range:h})
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const q=((x-ax)*sy-(y-ay)*sx)/area
    const r=(dx*(y-ay)-dy*(x-ax))/area
    const inBox=x>=Math.min(ax,bx,cx)&&x<=Math.max(ax,bx,cx)&&y>=Math.min(ay,by,cy)&&y<=Math.max(ay,by,cy)
    const covered=inBox&&Math.abs(area)>=.0001&&Math.min(q,r,1-q-r)>=-.00001
    if(covered!==!!pixels[4*(y*w+x)+3])assert.fail(JSON.stringify({tri,x,y,covered}))
  }
}
const triangles=[
  [0,0,w,0,0,h],[0,0,w,h,w,h-.25],[-120,-7,201,21,6,3],[4,2,37,2,70,2],
  [22.25,4,22.5,55,22.75,51],[0,40,85,40,49,40.125],[0,40,30,5,80,5],
  [2,60,32,8,40,5],[100,10,104,11,115,60],[-7,-3,76,-2,40,-9]
]
let seed=937
for(let i=0;i<380;i++){
  const next=()=>{seed=(seed*48271)%2147483647;return (seed%550-90)/4}
  triangles.push(Array.from({length:6},next))
}
for(const tri of triangles){
  check(tri)
  check([...tri.slice(0,2),...tri.slice(4),...tri.slice(2,4)])
}
model.dispose()
console.log(triangles.length*2,"triangle projections checked across",w*h*triangles.length*2,"pixel positions, including narrow seams and both windings.")
