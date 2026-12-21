// Keep the original file and metadata in the browser. Save just the square preview.
export async function picture(file:File){
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>10*1024*1024)
    throw Error("Choose a JPG, PNG or WebP up to 10 MB.")
  const url=URL.createObjectURL(file)
  try{
    const image=new Image()
    image.src=url
    await image.decode()
    const canvas=document.createElement("canvas")
    const width=image.naturalWidth,height=image.naturalHeight,side=Math.min(width,height)
    canvas.width=canvas.height=192
    const ctx=canvas.getContext("2d")
    if(!side||!ctx)throw Error()
    ctx.fillStyle="#eef1ff"
    ctx.fillRect(0,0,192,192)
    ctx.imageSmoothingQuality="high"
    ctx.drawImage(image,(width-side)/2,(height-side)/2,side,side,0,0,192,192)
    for(const quality of [.85,.7,.55]){
      const photo=canvas.toDataURL("image/jpeg",quality)
      if(photo.startsWith("data:image/jpeg;base64,")&&photo.length<=65000)return photo
    }
    throw Error()
  }catch{throw Error("Couldn’t read this picture. Try another image.")}
  finally{URL.revokeObjectURL(url)}
}
