import {extraWords,socks} from "../app/extra-types"
import {strict as check} from "node:assert"
import {type Piece, sections, sampleSet, fits, kinds, groups, groupOf} from "../app/catalog"
import {slot,defaults,dimensions,validSelection} from "../app/closet"
import {boundsFor,accessoryBox,clothing,zIndex} from "../app/fit"
import {surface,stretch,shoeProfile} from "../app/warp"

const builds=[[0,0,0],[-7,-7,-6],[11,-3,2],[9,17,11],[0,1,12],[-10,-10,-10],[16,22,16],[-10,22,16],[16,-10,-10]]
function piece(kind:string):Piece{
  return {id:kind,name:kind,kind,group:groupOf(kind),pattern:"Solid",color:"Blue",fit:"Regular"}
}
let count=0,sets=0
for(const section of sections){
  for(const [shoulders,waist,hips] of builds){
    const s=dimensions({...defaults(section),shoulders,waist,hips},section==="Women")
    for(const g of groups)for(const kind of Object.keys(kinds[g]))for(const fit of fits){
      const p={...piece(kind),fit,section}
      const [x,y,w,h]=boundsFor(p,s,[p])
      check([x,y,w,h].every(Number.isFinite))
      check(w>0&&h>0&&Math.abs(x)+w/2<210&&y-h/2>=0&&y+h/2<660,kind)
      count++
      if(g==="Accessories"||g==="Shoes")continue
      const m=clothing(p,s,[p])
      check(m.panels.every(a=>a.d.startsWith("M")&&a.d.endsWith("Z")&&!/undefined|NaN|Infinity/.test(a.d)))
      if(m.pants){
        check(m.inner<29&&m.outside>29)
        if(!m.short){
          check.equal(m.hem,599)
          check.equal(clothing(p,s,[p,piece("Boots")]).hem,564)
        }
      }
      if(!m.bottom){
        check.equal(m.panels.filter(a=>a.region==="sleeve").length,m.cuff?2:0)
        if(m.cuff>=310)check.equal(m.armEnd,s.wrist)
      }
    }
    check.equal(accessoryBox("Watch",s)[0],s.wrist+1)
    check.equal(accessoryBox("Sunglasses",s)[1],66)
    check.equal(accessoryBox("Belt",s)[1],266)
    const top=piece("T-shirt"),belt=piece("Belt"),pants=piece("Jeans")
    check(clothing(top,s,[top,pants,belt]).tuck)
    check(!clothing(top,s,[top,pants]).tuck)
    check(zIndex(belt)<zIndex(piece("Coat")))
    check(zIndex(piece("Sneakers"))<zIndex(piece("Jeans")))
    check(zIndex(piece("Sunglasses"))>zIndex(piece("Hijab")))
  }
  // Include partial looks, every choice for each slot and every compatible
  // combination of accessories. These are geometry tests, not image ratings.
  // Preserve the original exhaustive product. Check all new accessory
  // combinations separately so we do not repeat the same apparel geometry
  // for every glove, cuff height, hat and glasses combination.
  const allItems=sampleSet(section)
  let wardrobe=allItems.filter(p=>!Object.hasOwn(extraWords,p.kind))
  let slots=Array.from(new Set(wardrobe.map(slot)))
  const s=dimensions(defaults(section),section==="Women")
  const visit=(items:Piece[],i:number)=>{
    if(i<slots.length){
      visit(items,i+1)
      for(const p of wardrobe)if(slot(p)===slots[i])visit([...items,p],i+1)
      return
    }
    if(!items.length||!validSelection(items,section))return
    sets++
    for(const p of items){
      check(boundsFor(p,s,items).every(Number.isFinite))
      if(p.group==="Shoes")check.equal(zIndex(p),0)
      if(p.group==="Accessories")check(socks(p.kind)?zIndex(p)<0:zIndex(p)>2)
    }
  }
  visit([],0)
  wardrobe=allItems.filter(p=>p.group==="Accessories")
  slots=Array.from(new Set(wardrobe.map(slot)))
  visit([piece("T-shirt"),piece("Jeans"),piece("Sneakers")],0)
  for(const extra of wardrobe.filter(p=>Object.hasOwn(extraWords,p.kind))){
    for(const item of allItems.filter(p=>p.group!=="Accessories")){
      check(validSelection([item,extra],section))
      for(const p of [item,extra])check(boundsFor(p,s,[item,extra]).every(Number.isFinite))
    }
  }
}
function raster(w:number,h:number,paint:(x:number,y:number)=>number){
  const data=new Uint8ClampedArray(w*h*4)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const color=paint(x,y)
    if(color)data.set([color,color,color,255],(y*w+x)*4)
  }
  return {data,width:w,height:h}
}
for(const dir of [-1,1]){
  const side=raster(130,50,(x,y)=>{
    const u=dir===1?x:129-x
    return y>=Math.min(u*.32,31)?(y>=43?222:30):0
  })
  const info=shoeProfile(surface(side))
  check(info.single)
  check.equal(info.direction,dir)
  check.equal(info.upper,"#1e1e1e")
  check.equal(info.sole,"#dedede")
}
check(!shoeProfile(surface(raster(134,50,x=>x<58||x>75?200:0))).single)
const tee=surface(raster(110,120,(x,y)=>x<20||x>89?0:x>38&&x<71&&y>27&&y<87?237:23))
const panel=raster(120,140,(x,y)=>Math.abs(x-60)<50-y*.11?1:0)
stretch(tee,panel,"torso",false,false)
const pixel=(x:number,y:number)=>panel.data[(y*120+x)*4]
check.equal(pixel(60,60),237)
check.equal(pixel(33,60),23)
check.equal(pixel(3,60),0)
const trousers=surface(raster(120,140,(x,y)=>y<36?35:x<=50?48:x>=70?168:0))
const mask=raster(120,140,(x,y)=>y<40||x<47||x>73?1:0)
stretch(trousers,mask,"pants",false,false)
for(const [x,color] of [[24,48],[60,0],[106,168]])check.equal(mask.data[(107*120+x)*4],color)
console.log(count,"body, style and fit cases,",sets,"compatible sample selections. Shoe direction, print and leg mapping passed.")
