"use client"
import {useCallback,useEffect,useRef,useState} from "react"
import {resumeChecks} from "./resume-checks"
import {appendSample,readSync,type SyncSample} from "./sync-metrics"
import {offline,requestProblem} from "./messages"
import type {MemberProfile} from "./member"
import type {Piece,Saved,Section} from "./catalog"
import type {Personal,Studio} from "./personal"
import type {CustomLook,Profile} from "./closet"

type Data = Personal & Studio & import("./preferences").UserOptions & {trash?:Piece[];trashVersion?:string;cleanupPending?:boolean;member:MemberProfile;revision:number;trips:import("./travel").HistoryTrip[];guided:boolean,pieces:Piece[],saved:Saved[],designs:CustomLook[],profiles:Partial<Record<Section,Profile>>}
export type Account={tag:string;name:string|null;email:string;admin:boolean;canReadChangelog?:boolean}
export type SignedIn={wardrobe:Data;account:Account;checked:number}
const api="/api/wardrobe"
const events="drape-sync"
function broadcast(type:"save"|"signout"){
  try{const channel=new BroadcastChannel(events);channel.postMessage(type);channel.close()}catch{}
}

export function useCloud(){
  const [session,setSession]=useState<SignedIn>()
  const [signIn,setSignIn]=useState("")
  const [error,setError]=useState("")
  const [refreshing,setRefreshing]=useState(false)
  const [busy,setBusy]=useState(false)
  const [samples,record]=useState<SyncSample[]>([])
  const clearSamples=()=>record([])
  const marker=useRef<{tag:string;revision:number}|null>(null)
  const writeLock=useRef(false)
  const ticket=useRef(0)
  const background=useRef<ReturnType<typeof resumeChecks>|null>(null)
  const clear=useCallback((link="")=>{
    ticket.current++
    background.current?.reset()
    record([])
    marker.current=null
    setSession(undefined);setSignIn(link);setError("");setRefreshing(false)
  },[])
  const load=useCallback(async(checkOnly:boolean)=>{
    if(writeLock.current)return
    const current=++ticket.current,started=performance.now()
    if(!navigator.onLine){setRefreshing(false);setError(offline);return}
    setRefreshing(true)
    try{
      const known=checkOnly?marker.current:null
      const headers=known?{"X-Drape-Account":known.tag,"X-Drape-Revision":String(known.revision)}:undefined
      const response=await fetch(api,{headers,signal:AbortSignal.timeout(20000),cache:"no-store",credentials:"same-origin"})
      if(response.redirected||response.headers.get("content-type")?.includes("text/html")){
        if(current===ticket.current){clear();setError("Your session ended. Reopen Drape to sign in.")}
        return
      }
      if(response.status===401||response.status===403){
        const info=await response.json() as {signIn:string}
        if(current===ticket.current){clear(info.signIn);if(response.status===401)window.location.replace("/login")}
        return
      }
      if(!response.ok){
        if(current===ticket.current){
          record(xs=>appendSample(xs,"read-error",performance.now()-started))
          setError(requestProblem(response.status,false))
        }
        return
      }
      const {data,bytes}=await readSync<SignedIn|{account:Omit<Account,"name">;revision:number;unchanged:true}>(response)
      const ms=performance.now()-started
      if(current!==ticket.current)return
      if("unchanged" in data){
        if(!known||data.unchanged!==true||known.tag!==data.account?.tag||known.revision!==data.revision)throw Error()
        record(xs=>appendSample(xs,"unchanged",ms,bytes))
        setSession(previous=>previous?.account.tag===known.tag&&previous.wardrobe.revision===known.revision?
          {...previous,account:{...data.account,name:previous.account.name},checked:Date.now()}:previous)
        setSignIn("");setError("")
        return
      }
      const {account,wardrobe}=data
      if(!account?.tag||!Array.isArray(wardrobe?.pieces)||!Number.isSafeInteger(wardrobe.revision)||wardrobe.revision<0)throw Error()
      const same=marker.current?.tag===account.tag
      record(xs=>appendSample(same?xs:[],"refresh",ms,bytes))
      marker.current={tag:account.tag,revision:wardrobe.revision}
      setSignIn("");setError("")
      setSession(previous=>{
        const unchanged=previous?.account.tag===account.tag&&JSON.stringify(previous.wardrobe)===JSON.stringify(wardrobe)
        return {account,wardrobe:unchanged?previous.wardrobe:wardrobe,checked:Date.now()}
      })
    }catch(e){
      if(current===ticket.current)record(xs=>appendSample(xs,"read-error",performance.now()-started))
      if(current===ticket.current)setError(!navigator.onLine?offline:requestProblem(e instanceof Error&&e.name==="TimeoutError"?408:0,false))
    }finally{
      if(current===ticket.current)setRefreshing(false)
    }
  },[clear])
  const refresh=useCallback(async()=>{
    if(writeLock.current){background.current?.request(true);return}
    background.current?.reset()
    return load(false)
  },[load])

  useEffect(()=>{
    let mounted=true
    queueMicrotask(()=>{if(mounted)void refresh()})
    const queue=resumeChecks({
      allowed:()=>!writeLock.current&&document.visibilityState!=="hidden"&&navigator.onLine,
      read:full=>load(!full)
    })
    background.current=queue
    function resume(){if(document.visibilityState!=="hidden")queue.request()}
    function restore(e:PageTransitionEvent){
      if(e.persisted){clear();void refresh()}
    }
    function change(e:MessageEvent){
      if(e.data==="signout"){clear();setError("You signed out in another tab. Reopen Drape to continue.")}
      else if(e.data==="save")queue.request()
    }
    let channel:BroadcastChannel|undefined
    try{channel=new BroadcastChannel(events);channel.onmessage=change}catch{}
    window.addEventListener("pageshow",restore)
    window.addEventListener("focus",resume)
    function disconnect(){setError(offline)}
    function reconnect(){queue.request()}
    window.addEventListener("online",reconnect)
    window.addEventListener("offline",disconnect)
    document.addEventListener("visibilitychange",resume)
    return ()=>{
      mounted=false;ticket.current++
      queue.dispose();background.current=null
      window.removeEventListener("pageshow",restore)
      window.removeEventListener("focus",resume)
      window.removeEventListener("online",reconnect)
      window.removeEventListener("offline",disconnect)
      document.removeEventListener("visibilitychange",resume)
      channel?.close()
    }
  },[clear,refresh,load])

  async function save(body:object,file?:Blob,back?:Blob){
    if(!session)return
    if(writeLock.current)throw Error("Another change is still saving. Wait a moment, then try again.")
    if(!navigator.onLine){setError(offline);throw Error("You’re offline. Reconnect, then save again.")}
    const current=++ticket.current,started=performance.now()
    let rejected=false
    writeLock.current=true;setBusy(true);setRefreshing(false)
    try{
      const form=new FormData()
      form.set("data",JSON.stringify(body))
      if(back)form.set("back",back,"back.webp")
      if(file)form.set("photo",file,"piece.webp")
      if((file?.size??0)+(back?.size??0)+new Blob([JSON.stringify(body)]).size>4_450_000)
        throw Error("Save the front first, then add the back in Edit item. Both photos together are too large for one request.")
      const res=await fetch(api,{signal:AbortSignal.timeout(45000),method:"POST",body:form,headers:{"X-Drape":"wardrobe","X-Drape-Account":session.account.tag,"X-Drape-Revision":String(marker.current?.revision??session.wardrobe.revision)}})
      if(current!==ticket.current)return
      if(res.status===401||res.status===403||res.status===409||res.redirected||res.headers.get("content-type")?.includes("text/html")){
        clear();background.current?.request(true);setError(res.status===409?"The active account changed. Reopen Drape to check which wardrobe you’re using.":"Your session ended. Reopen Drape and check your wardrobe before saving again.");return
      }
      if(!res.ok){
        rejected=true
        const duration=performance.now()-started,kind=res.status===412?"conflict":"write-error"
        record(xs=>appendSample(xs,kind,duration))
        if(res.status===412)setError("Your wardrobe changed. Refresh to check the latest items.")
        const detail=await res.json().catch(()=>null) as {message?:string}|null
        if(res.status===412&&"reviewedAt" in body&&typeof body.reviewedAt==="number"){
          // Re-read once the write lock is released. Never retry a write.
          if(current===ticket.current)background.current?.request(true)
          throw Error("Your draft is still open. Check the latest details before saving again.")
        }
        throw Error(res.status===413&&detail?.message?detail.message:requestProblem(res.status,true,detail?.message))
      }
      const {data:wardrobe,bytes}=await readSync<Data>(res)
      if(!Array.isArray(wardrobe?.pieces)||!Number.isSafeInteger(wardrobe.revision)||wardrobe.revision<0)throw Error(requestProblem(0,true))
      if(current!==ticket.current)return
      const duration=performance.now()-started
      record(xs=>appendSample(xs,"save",duration,bytes))
      marker.current={tag:session.account.tag,revision:wardrobe.revision}
      setSession({...session,account:{...session.account,name:wardrobe.member?.name||null},wardrobe,checked:Date.now()})
      setError("");broadcast("save")
      return wardrobe
    }catch(e){
      if(current!==ticket.current)return
      if(!rejected)record(xs=>appendSample(xs,"write-error",performance.now()-started))
      if(e instanceof TypeError||e instanceof SyntaxError||e instanceof DOMException){
        const message=requestProblem(e.name==="TimeoutError"?408:0,true)
        setError(navigator.onLine?"Sync interrupted. Refresh to check your last changes.":offline)
        throw Error(message)
      }
      throw e
    }finally{
      writeLock.current=false;setBusy(false)
      background.current?.flush()
    }
  }
  async function signOut(){
    if(writeLock.current)return
    writeLock.current=true;ticket.current++;setBusy(true);setRefreshing(false)
    try{
      const response=await fetch("/api/auth",{method:"POST",headers:{"X-Drape":"auth","Content-Type":"application/json"},body:JSON.stringify({mode:"logout"})})
      if(!response.ok)throw Error()
      broadcast("signout");clear();window.location.replace("/")
    }catch{setError("Couldn’t sign out. Reconnect and try again.")}
    finally{writeLock.current=false;setBusy(false);background.current?.flush()}
  }
  return {samples,clearSamples,session,signIn,refresh,error,refreshing,busy,save,signOut}
}
export type Cloud=ReturnType<typeof useCloud>
