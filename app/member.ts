import type {Section} from "./catalog"

export type MemberProfile = {
  name:string
  photo?:string
  section:"Last used"|Section
}
export const emptyMember:MemberProfile={name:"",section:"Last used"}

export function initials(name:string|null,email:string){
  return (name?.trim().split(/\s+/).slice(0,2).map(n=>Array.from(n)[0]).join("")||Array.from(email)[0]||"D").toUpperCase()
}
