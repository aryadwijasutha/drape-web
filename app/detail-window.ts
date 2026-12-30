// Locate the strongest visible change using an integral image. Both
// canvases and the difference map use this same rectangle in pixel units.
type PhotoMask={width:number;height:number;mask:Uint8Array}
export type DetailWindow={x:number;y:number;width:number;height:number}
export function detailWindow(a:PhotoMask,b:PhotoMask):DetailWindow|undefined{
  const {width:w,height:h}=a
  if(!w||!h||w!==b.width||h!==b.height||a.mask.length!==w*h||b.mask.length!==w*h)return
  const stride=w+1,sum=new Uint32Array(stride*(h+1))
  for(let y=0;y<h;y++){
    let total=0
    for(let x=0;x<w;x++){
      if(a.mask[y*w+x]!==b.mask[y*w+x])total++
      sum[(y+1)*stride+x+1]=total+sum[y*stride+x+1]
    }
  }
  if(!sum[sum.length-1])return
  const width=Math.max(1,Math.round(w*.4)),height=Math.max(1,Math.round(h*.4))
  // Count changes in the center as well. This avoids putting a sleeve
  // or hem directly against the crop edge if a centered view is possible.
  const score=(x:number,y:number,dx:number,dy:number)=>{
    const top=y*stride+x,bot=top+dy*stride
    return sum[bot+dx]-sum[bot]-sum[top+dx]+sum[top]
  }
  let best=-Infinity,bx=0,by=0
  const i=Math.floor(width*.15),j=Math.floor(height*.15)
  const m=Math.floor(width*.32),n=Math.floor(height*.32)
  for(let y=0;y<=h-height;y++)for(let x=0;x<=w-width;x++){
    const coverage=score(x,y,width,height)
    if(!coverage)continue
    const inset=score(x+i,y+j,width-2*i,height-2*j)
    const center=score(x+m,y+n,width-2*m,height-2*n)
    const bias=((2*x+width-w)/w)**2+((2*y+height-h)/h)**2
    const value=coverage+inset*.65+center*.33-bias*.01
    if(value>best){best=value;bx=x;by=y}
  }
  return {x:bx,y:by,width,height}
}
