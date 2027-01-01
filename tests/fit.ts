import {extraWords,socks} from "../app/extra-types"
import {strict as check} from "node:assert"
import {type Piece, sections, sampleSet, secondSample, fits, kinds, groups, groupOf} from "../app/catalog"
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
  // Exercise the complete original product and the complete second
  // collection separately. Cover cross-collection pairs below. Multiplying
  // every new accessory by every shirt repeats identical garment geometry.
  const allItems=sampleSet(section)
  const s=dimensions(defaults(section),section==="Women")
  const checked=new Set<string>()
  function testLook(items:Piece[]){
    if(!validSelection(items,section))return
    sets++
    // Clothing bounds depend on the garments, shoes, belt and tie. Keep
    // the full context for all accessories, including both wrist slots.
    const key=items.filter(p=>p.group!=="Accessories"||p.kind==="Belt"||p.kind==="Tie").map(p=>p.id).join("/")
    const known=checked.has(key)
    for(const p of items){
      if(!known||p.group==="Accessories")check(boundsFor(p,s,items).every(Number.isFinite))
      if(p.group==="Shoes")check.equal(zIndex(p),0)
      if(p.group==="Accessories")check(socks(p.kind)?zIndex(p)<0:zIndex(p)>2)
    }
    if(!known)checked.add(key)
  }
  function product(pool:Piece[],start:Piece[]){
    const slots=Array.from(new Set(pool.map(slot))).map(k=>pool.filter(p=>slot(p)===k))
    function visit(items:Piece[],i:number){
      if(i===slots.length){testLook(items);return}
      visit(items,i+1)
      for(const p of slots[i]){
        if(p.group==="One-pieces"&&items.some(q=>q.group==="Tops"||q.group==="Bottoms"))continue
        if((p.group==="Tops"||p.group==="Bottoms")&&items.some(q=>q.group==="One-pieces"))continue
        visit([...items,p],i+1)
      }
    }
    visit(start,0)
  }
  const first=allItems.filter(p=>!secondSample(p)),second=allItems.filter(secondSample)
  for(const stock of [first,second]){
    product(stock.filter(p=>!Object.hasOwn(extraWords,p.kind)),[])
    product(stock.filter(p=>p.group==="Accessories"),[piece("T-shirt"),piece("Jeans"),piece("Sneakers")])
  }
  for(const old of first)for(const fresh of second)testLook([old,fresh])
  const wardrobe=allItems.filter(p=>p.group==="Accessories")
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
