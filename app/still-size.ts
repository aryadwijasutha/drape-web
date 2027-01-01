// The client re-encodes cropped stills at up to 1100 px on the longest
// side. Inspect the container and the coded frame before storing a photo.
// This is structural validation. The browser checks decoded pixels too.
export function stillSize(buffer:ArrayBuffer){
  const bytes=new Uint8Array(buffer),data=new DataView(buffer)
  const tag=(i:number)=>String.fromCharCode(bytes[i],bytes[i+1],bytes[i+2],bytes[i+3])
  const u24=(i:number)=>data.getUint16(i,true)+bytes[i+2]*65536
  if(bytes.length<26||tag(0)!=="RIFF"||tag(8)!=="WEBP"||data.getUint32(4,true)!==bytes.length-8)return
  let width=0,height=0,canvasWidth=0,canvasHeight=0
  let cursor=12
  while(cursor<bytes.length){
    if(cursor+8>bytes.length)return
    const kind=tag(cursor),length=data.getUint32(cursor+4,true)
    const start=cursor+8,end=start+length
    if(end>bytes.length||length===0)return
    if(kind==="ANIM"||kind==="ANMF")return
    if(kind==="VP8X"){
      if(cursor!==12||length!==10||bytes[start]&2)return
      canvasWidth=1+u24(start+4)
      canvasHeight=1+u24(start+7)
    }else if(kind==="VP8L"){
      if(width||length<=5||bytes[start]!==0x2f)return
      const bits=data.getUint32(start+1,true)
      if(bits>>>29)return
      width=1+(bits&0x3fff)
      height=1+((bits>>>14)&0x3fff)
    }else if(kind==="VP8 "){
      if(width||length<=10||bytes[start]&1||u24(start+3)!==0x2a019d)return
      width=data.getUint16(start+6,true)&0x3fff
      height=data.getUint16(start+8,true)&0x3fff
      if(!width||!height)return
    }else if(cursor===12)return
    cursor=end+(length&1)
  }
  if(cursor!==bytes.length||!width||!height||Math.max(width,height)>1100)return
  if(canvasWidth&&(canvasWidth!==width||canvasHeight!==height))return
  return {width,height}
}
