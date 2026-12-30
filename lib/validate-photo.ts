import sharp from "sharp"

// Decode a bounded, single frame on the server before a private upload or
// a remote import. Retain the existing compressed bytes after validation.
export async function validPhoto(raw:Uint8Array,mime:string){
  const expected:Record<string,string>={"image/jpeg":"jpeg","image/png":"png","image/webp":"webp","image/avif":"heif"}
  if(!Object.hasOwn(expected,mime))return false
  try{
    const photo=sharp(raw,{limitInputPixels:20_000_000,failOn:"warning",sequentialRead:true})
    const meta=await photo.metadata()
    if(meta.format!==expected[mime]||(meta.pages??1)!==1||!meta.height||!meta.width||
      Math.max(meta.width,meta.height)>8192)return false
    await photo.resize({width:80,height:80,fit:"inside",withoutEnlargement:true}).raw().toBuffer()
    return true
  }catch{return false}
}
