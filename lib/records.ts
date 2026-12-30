import type {SupabaseClient} from "@supabase/supabase-js"

export type Entries=Record<string,{updated:number;details:string}>
export type State={entries:Entries;revision:number}
export const storage=(db:SupabaseClient)=>db.storage.from("drape-photos")
export const photoPath=(owner:string,id:string)=>owner+"/"+id+".webp"

// Returning to an open tab normally only needs this one column. A missing
// row represents an empty, never-saved wardrobe, just like readState.
export async function readRevision(db:SupabaseClient,owner:string):Promise<number>{
  const result=await db.from("drape_wardrobes").select("revision").eq("owner",owner).maybeSingle()
  if(result.error)throw Error("Wardrobe is unavailable")
  return result.data?.revision??0
}

export async function readState(db:SupabaseClient,owner:string):Promise<State>{
  const result=await db.from("drape_wardrobes").select("entries,revision").eq("owner",owner).maybeSingle()
  if(result.error)throw Error("Wardrobe is unavailable")
  return result.data??{entries:{},revision:0}
}

// A single compare-and-swap keeps multi-item changes (like a trip) atomic.
// The primary key also serializes the first save from two new devices.
export async function commit(db:SupabaseClient,owner:string,state:State):Promise<"ok"|"conflict">{
  const {entries,revision}=state
  const table=db.from("drape_wardrobes")
  const result=await (revision===0?table.insert({owner,entries,revision:1}):
    table.update({entries,revision:revision+1}).eq("owner",owner).eq("revision",revision)).select("revision").maybeSingle()
  if(result.error?.code==="23505")return "conflict"
  if(result.error)throw Error("Could not save wardrobe")
  return result.data?"ok":"conflict"
}
