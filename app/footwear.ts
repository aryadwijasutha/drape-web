import {palette,type Piece} from "./catalog"
import type {Ring,Surface} from "./turn"

type Add=(c:string,r:Ring[],s?:Partial<Surface>)=>void
type Profile=[y:number,z:number,radius:number,depth:number][]
const shade=(hex:string,t:number)=>"#"+hex.slice(1).match(/../g)!.map(v=>Math.round(t<0?parseInt(v,16)*(1+t):parseInt(v,16)*(1-t)+255*t).toString(16).padStart(2,"0")).join("")

// Model the foot around its ankle pivot. The outer toes shorten towards the
// outside of each foot. All features use the same leg joint, including heels.
export function footwear(side:number,skin:string,item:Piece|undefined,add:Add,sock=false){
  const k=item?.kind,flat=k==="Ballet flats",open=k==="Sandals",mule=k==="Mules"
  const boot=k==="Boots",oxford=k==="Dress shoes",loafer=k==="Loafers"
  const upper=item?palette[item.color]:skin,trim=shade(upper,.17),shadeLeather=shade(upper,-.27)
  const sole=flat?"#342933":open?"#574134":"#29252a"
  const center=(z:number)=>side*(29+Math.max(0,z)*.142)
  function shape(c:string,rows:Profile,dy=0,offset=0,photo=false,foot=false){
    add(c,rows.map(([y,z,w,d])=>[y+dy,center(z)+side*offset,z,w,d]),photo&&item?{shoe:true,texture:item.id,material:k}:{shoe:!foot})
  }
  // A skin-tone shoe is still a shoe, even if its exact color matches.
  const foot=(rows:Profile,dy:number,offset=0)=>shape(skin,rows,dy,offset,false,true)
  if(!item||open||flat||mule){
    const lift=item?open?-6:-5:0
    foot([[583,0,9.6,11.7],[594,0,10.2,12.5],[602,2,10.7,15.7],[609,6,11.8,20],
      [617,12,13.1,26.8],[624,13,13.5,27.4],[629,13,12.9,26],[632,11,9,22]],lift)
    foot([[614,28,7,7],[618,29,13,11],[624,30,15.1,13.6],[630,30,14,12],[632,30,11,9]],lift)
    if(sock&&(!item||open))foot([[619,35,12,10],[624,37,15,13.8],[629,37,15,13.9],[632,36,12.5,12]],lift)
    if(!sock&&(!item||open))for(let i=0;i<5;i++){
      const z=44-i*i*.49,w=[4.2,3.45,3.1,2.8,2.25][i]
      foot([[623+i*.55,z-1,w*.52,4.1],[626,z,w,7.5-i*.52],[630,z,w*.98,7-i*.52],[632,z-1,w*.68,5]],lift,[-11,-4.5,1.6,7.2,12][i])
    }
    if(!item)return
  }

  // The heel and forefoot touch the floor independently. Round the top edge
  // and keep the outsole clear of the trouser cuff.
  const low=open||flat||mule
  const y=low?626:boot?620:623
  const width=flat?16.9:open?17.5:boot?20.5:18.3
  const depth=oxford?40.5:boot?40:open?36.7:38
  shape(sole,[[y-1,18,width-1,depth-1],[y,18,width,depth],[y+2,18,width+.45,depth+.4],
    [low?630:627,18,width,depth],[low?631:628,18,width-1,depth-1]])
  shape(sole,[[y,-1,width-3,17],[631,-1,width-3.3,16.9],[632,-1,width-4.2,16]])
  shape(sole,[[y+1,33,width-1.1,depth-15],[630,33,width-1.4,depth-16],[632,32,width-3,depth-19]])
  shape(open?"#bc8857":shadeLeather,[[y-2,18,width-.8,depth-.4],[y-.4,18,width+.1,depth],[y+.35,18,width,depth]])
  if(open){
    // Two independent arched straps leave the heel and toes visible.
    for(const [z,h] of [[12,595],[32,605]]){
      shape(upper,[[h,z,6,5.8],[h+2,z,13,6.4],[h+7,z,16.6,6.9],[617,z,17.2,7],[625,z,16.9,7]],0,0,true)
      shape(trim,[[h+1,z+3,10,2.2],[h+3,z+4,13,2.2],[h+8,z+4,16.9,2.4],[624,z+4,17.15,2.4]])
      // Wrap the outer edge down to the welt. A single ellipse at the
      // top can disappear into the foot on narrow grades.
      for(const sign of [-1,1]){
        shape(upper,[[h+3,z,1.1,3],[h+7,z,2.6,5],[619,z,3,5.4],[625,z,2.1,4.7]],0,sign*14.5)
      }
    }
    shape(upper,[[589,0,11.2,13.1],[591,0,12.3,14],[596,1,12.5,15],[600,1,12.9,16.7]],0,0,true)
    shape("#c49c64",[[590,2,1,3],[591,2,2,4],[597,2,2,4],[598,2,1,3]],0,12.5)
    return
  }
  if(flat||mule){
    if(flat){
      shape(upper,[[602,-8,8.6,6.7],[606,-4,12.9,11.8],[616,4,15.3,19],[626,9,15.5,24]],0,0,true)
      // Low sides follow the sole on both sides of the foot.
      for(const sign of [-1,1]){
        shape(upper,[[605,-6,1,5],[610,6,2.2,14],[617,11,3.7,23],[625,13,4,25]],0,sign*12.5)
        shape(trim,[[605,-6,1,5],[607,-3,1.2,7],[610,7,1.4,13]],0,sign*12.5)
      }
    }
    shape(upper,[[flat?607:601,flat?35:26,8,7],[613,33,15.4,18.4],[618,32,16.7,23],[625,29,16.3,25.7]],0,0,true)
    shape(trim,[[flat?607:601,flat?33:25,8.1,4],[flat?609:604,flat?34:25,12,5],[flat?611:607,flat?33:25,14.1,4]])
    return
  }
  if(boot){
    shape(upper,[[545,0,14.7,17.5],[547,0,16.4,18.1],[566,0,15.2,17.3],[581,0,14.6,16.3],
      [586,1,15.6,17.4],[589,1,14.2,17.1],[596,2,15.5,19.5],[603,5,16.6,23.7],[609,10,17.1,28]],0,0,true)
    shape(trim,[[544,0,16.1,18.1],[545,0,16.7,18.8],[548,0,16.7,18.8],[549,0,16.2,18.5]])
  }
  shape(upper,[[boot?592:loafer?596:589,0,13.8,15.6],[600,2,15.9,19.3],[607,7,16.9,25.2],
    [612,15,width-1.3,33],[y-5,18,width-1,depth-1.3],[y,18,width-.6,depth-.8]],0,0,true)
  shape(upper,[[605,29,7,8],[608,32,13.3,16],[612,34,width-2.4,depth-16.7],[y-.5,33,width-2.2,depth-15.5]],0,0,true)
  if(loafer){
    shape(shadeLeather,[[597,20,8,7],[602,21,14,8],[610,21,16.1,9],[618,21,17.7,9]])
    shape(trim,[[598,21,9,7],[600,22,13,7],[605,22,15,7],[609,22,16,7]])
    shape(shadeLeather,[[596,21,5,1.6],[598,21,6.4,2],[600,21,6,1.6]])
  }
  if(oxford||boot){
    // Half-embedded tongue bridges the ankle and toe box.
    shape(shadeLeather,[[boot?563:587,10,7,6],[592,14,9,5],[599,18,10,6],[605,27,11,8],[610,29,12,9]])
    const levels=boot?[[569,16],[577,16],[585,17],[591,18],[596,21],[600,24],[604,31]]:[[591,18],[595,20],[599,23],[603,29]]
    for(const [h,z] of levels){
      shape(trim,[[h-1,z-2,8.3,2.1],[h,z-1,10,2.65],[h+1.6,z,8.4,2.3]])
      for(const sign of [-1,1])shape(shadeLeather,[[h-1,z-4,2,1.8],[h,z-3,2.2,2.3],[h+2,z-3,1.8,2.4]],0,sign*8.7)
    }
  }
}
