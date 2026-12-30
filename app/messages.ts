// Never display network exceptions or raw response bodies.
export function requestProblem(status:number,saving:boolean,detail?:string){
  if(status===413)return "This upload is too large. Try a smaller photo."
  if(status===429)return "Too many requests. Wait a minute, then try again."
  if(status===408||status===504)return saving?"The save took too long to confirm. Check your wardrobe before trying again.":"Loading took too long. Check your connection and try again."
  if(status===403)return "Access denied. Reopen Drape with the account that owns this wardrobe."
  if(status===412)return detail||"Your wardrobe changed elsewhere. Refresh to see the latest version."
  if(status>=400&&status<500&&detail)return detail
  if(status>=500)return saving?"Drape couldn’t confirm the save. Check your wardrobe before retrying.":"Drape is temporarily unavailable. Try again in a moment."
  return saving?"We couldn’t confirm the save. Check your connection and wardrobe before retrying.":"Couldn’t reach your wardrobe. Check your connection and try again."
}
export const offline="You’re offline. Reconnect to sync your wardrobe."
export function addressProblem(text:string){
  let u:URL
  try{u=new URL(text.trim())}catch{return "Enter the full image address, starting with https://."}
  if(u.protocol!=="https:"||u.username||u.password||u.port||!u.hostname.includes(".")||/^[0-9.]+$|\.(local|internal|localhost|home|lan)$/.test(u.hostname))return "Use a public HTTPS image address without a password or port."
  return ""
}
export function photoProblem(file:Blob){
  if(!file.size)return "This file is empty. Choose another photo."
  if(file.size>30000000)return "This photo is over 30 MB. Choose a smaller photo."
  if(file.type&&!file.type.startsWith("image/"))return "Choose an image file such as a JPG, PNG, AVIF or WebP."
  return ""
}
export function itemHint(saving:boolean,working:boolean,link:boolean,needsPhoto:boolean,kind:string,invalid:boolean){
  if(saving)return "Saving changes…"
  if(working)return "Preparing the photo…"
  if(link)return "Import the link with the arrow, or close the link field."
  if(needsPhoto)return "Add a photo to continue."
  if(!kind)return "Choose an item type."
  if(invalid)return "Check the highlighted measurements."
  return ""
}
