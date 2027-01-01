export const areas=["Fitting","Wardrobe","Recognition","Navigation","Matching","Admin"] as const
export type Area=typeof areas[number]
export const testStates=["To check","Retest","Verified"] as const
export type TestState=typeof testStates[number]
export type TestMark={state:TestState;revision:string}
export type TestRecords=Record<string,TestMark>
export const testKey=(id:string,key:string)=>id+"/"+key
export const validState=(state:unknown):state is TestState=>testStates.some(s=>s===state)
export type Review={key?:string;preview?:keyof typeof previews;title:string;status:"Passed offline"|"Target missed"|"Needs staging"|"Needs testers"|"Needs devices";result:string;next:string;related?:string}
// Curated entry points open only existing read-only sample data. URLs
// are fixed here rather than taken from release descriptions or the hash.
export const previews={
  compare:{label:"Compare sample outfits",url:"/demo?look=1&view=compare"},
  swap:{label:"Try a sample swap",url:"/demo?look=0&view=swap"},
  women:{label:"Try women’s fit",url:"/demo?look=1&view=body"},
  body:{label:"Try body controls",url:"/demo?look=0&view=body"},
  hair:{label:"Try hair and face",url:"/demo?look=0&view=hair"},
  rotation:{label:"Test rotation on this device",url:"/demo?look=0&view=rotation"},
  cm:{label:"Compare garment measurements",url:"/demo?look=1&view=cm"},
  fabric:{label:"Compare fabrics",url:"/demo?look=1&view=fabric"},
  sizes:{label:"Compare S and XXL from the side",url:"/demo?look=1&view=sizes"},
  auto:{label:"Find the clearest view",url:"/demo?look=1&view=auto"},
  outfit:{label:"Try the sample outfit",url:"/demo?look=1"},
  room:{label:"Try the dressing room",url:"/demo?look=0"}
} as const
export type Release={earlierVersions?:number[];preview?:keyof typeof previews;review?:Review[];id:string;version:number;date:string;area:Area;title:string;result:string;checks:string;note?:string}
export function findReleases(entries:Release[],query:string,area="",notes=false){
  const words=query.toLowerCase().replace(/\b(?:checkpoint|cp)\s*#?\s*(\d+\w*)\b/g,"#$1").replace(/\bversion\s*(\d+)\b/g,"v$1").trim().split(/\s+/)
  // Only treat a bare number as an ID when it is the full query.
  // Keep “3D”, “2D” and phrases such as “30 FPS” searchable.
  const direct=words.length===1&&(/^\d+$/.test(words[0])||entries.some(e=>e.id.toLowerCase()===words[0]))
  return entries.filter(e=>{
    if(area&&e.area!==area||notes&&!e.note)return false
    const full=[e.area,e.date,e.title,e.result,e.checks,e.note,...(e.review??[]).flatMap(r=>[r.title,r.status,r.result,r.next])].join(" ").toLowerCase()
    return words.every(q=>direct||/^#\d+[a-z]?$/.test(q)?e.id.toLowerCase()===q.replace("#",""):/^v\d+$/.test(q)?q==="v"+e.version||!!e.earlierVersions?.some(v=>q==="v"+v):full.includes(q))
  })
}


export function checkpointHash(hash:string){
  const parsed=/^#cp-(\d+[a-z]?)$/i.exec(hash)
  return parsed?"#"+parsed[1].toUpperCase():""
}

// Checkpoint labels can contain letters. Resolve boundaries against the
// release version instead of comparing text or coercing labels to numbers.
export function sinceHash(hash:string,entries:Release[]){
  const id=/^#since-(\d+[a-z]?)$/i.exec(hash)?.[1].toUpperCase()
  return id&&entries.some(e=>e.id===id)?id:""
}
export function updatesAfter(entries:Release[],id:string){
  const boundary=entries.find(e=>e.id===id)
  return boundary?entries.filter(e=>e.version>boundary.version):entries
}


export function reviewFilters(rows:Review[],state:(r:Review)=>TestState=()=>"To check"){
  const pending=rows.filter(r=>r.status!=="Passed offline"&&state(r)!=="Verified")
  const tracked=rows.some(r=>r.key)
  return [
    {value:"",label:"All checks",rows},
    {value:"pending",label:"Open checks",rows:pending},
    ...(tracked?["Retest","Verified"].map(value=>({value,label:value,rows:rows.filter(r=>r.key&&state(r)===value)})):[]),
    ...Array.from(new Set(rows.map(r=>r.status)),status=>({value:status,label:status,rows:rows.filter(r=>r.status===status)}))
  ]
}

// Copy only curated tasks and the release ID. Exclude the owner, their
// review marker and all server URLs and private wardrobe data.
export function openPlan(id:string,rows:Review[],state?:(r:Review)=>TestState){
  const tasks=reviewFilters(rows,state)[1].rows
  return ["Drape · Beta checks · #"+id,...tasks.map((r,i)=>
    (i+1)+". "+r.title+" · "+r.status+(state?.(r)==="Retest"?" · Retest":"")+"\n"+r.next
  )].join("\n\n")
}
