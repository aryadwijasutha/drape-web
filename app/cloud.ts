"use client"
import {useCallback,useEffect,useRef,useState} from "react"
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
  const lastRevision=useRef(-1)
  const accountTag=useRef("")
  const writeLock=useRef(false)
  const ticket=useRef(0)
  const clear=useCallback((link="")=>{
    ticket.current++
    lastRevision.current=-1;accountTag.current=""
    setSession(undefined);setSignIn(link);setError("");setRefreshing(false)
  },[])
  const load=useCallback(async(checkOnly:boolean)=>{
    if(writeLock.current)return
    const current=++ticket.current
    setRefreshing(true)
    try{
      const tag=accountTag.current,revision=lastRevision.current
      const conditional=checkOnly&&!!tag&&Number.isSafeInteger(revision)&&revision>=0
      const headers=conditional?{"X-Drape-Account":tag,"X-Drape-Revision":String(revision)}:undefined
      const response=await fetch(api,{signal:AbortSignal.timeout(20000),cache:"no-store",credentials:"same-origin",headers})
      if(response.redirected||response.headers.get("content-type")?.includes("text/html")){
        if(current===ticket.current){clear();setError("Your session ended. Reopen Drape to sign in.")}
        return
      }
      if(response.status===401||response.status===403){
        const info=await response.json() as {signIn:string}
        if(current===ticket.current){clear(info.signIn);if(response.status===401)window.location.replace("/login")}
        return
      }
      if(!response.ok)throw Error()
      const payload=await response.json() as SignedIn|{unchanged:true;revision:number;account:Omit<Account,"name">}
      if(current!==ticket.current)return
      if("unchanged" in payload){
        if(!conditional||payload.unchanged!==true||payload.account?.tag!==tag||payload.revision!==revision)throw Error()
        setSession(previous=>previous?.account.tag===tag&&previous.wardrobe.revision===revision
          ?{...previous,account:{...payload.account,name:previous.account.name},checked:Date.now()}:previous)
        setSignIn("");setError("")
        return
      }
      const {account,wardrobe}=payload
      if(!account?.tag||!Array.isArray(wardrobe?.pieces)||!Number.isSafeInteger(wardrobe.revision))throw Error()
      lastRevision.current=wardrobe.revision
      accountTag.current=account.tag
      setSignIn("");setError("")
      setSession(previous=>{
        const unchanged=previous?.account.tag===account.tag&&JSON.stringify(previous.wardrobe)===JSON.stringify(wardrobe)
        return {account,wardrobe:unchanged?previous.wardrobe:wardrobe,checked:Date.now()}
      })
    }catch{
      if(current===ticket.current)setError("Couldn’t reach your wardrobe. Check your connection and try again.")
    }finally{
      if(current===ticket.current)setRefreshing(false)
    }
  },[clear])
  // A manual refresh always reloads everything, including after recovery.
  const refresh=useCallback(()=>load(false),[load])

  useEffect(()=>{
    let mounted=true
    queueMicrotask(()=>{if(mounted)void refresh()})
    let last=0
    const resume=()=>{
      if(document.visibilityState==="hidden"||Date.now()-last<800)return
      last=Date.now();void load(true)
    }
    function restore(e:PageTransitionEvent){
      if(e.persisted){clear();void refresh()}
    }
    function change(e:MessageEvent){
      if(e.data==="signout"){clear();setError("You signed out in another tab. Reopen Drape to continue.")}
      else if(e.data==="save")resume()
    }
    let channel:BroadcastChannel|undefined
    try{channel=new BroadcastChannel(events);channel.onmessage=change}catch{}
    window.addEventListener("pageshow",restore)
    window.addEventListener("focus",resume)
    window.addEventListener("online",resume)
    document.addEventListener("visibilitychange",resume)
    return ()=>{
      mounted=false;ticket.current++
      window.removeEventListener("pageshow",restore)
      window.removeEventListener("focus",resume)
      window.removeEventListener("online",resume)
      document.removeEventListener("visibilitychange",resume)
      channel?.close()
    }
  },[clear,refresh,load])

  async function save(body:object,file?:Blob,back?:Blob){
    if(!session)return
    if(writeLock.current)throw Error("Another change is still saving. Wait a moment, then try again.")
    if(!navigator.onLine){setError(offline);throw Error("You’re offline. Reconnect, then save again.")}
    const current=++ticket.current
    writeLock.current=true;setBusy(true);setRefreshing(false)
    try{
      const form=new FormData()
      form.set("data",JSON.stringify(body))
      if(back)form.set("back",back,"back.webp")
      if(file)form.set("photo",file,"piece.webp")
      if((file?.size??0)+(back?.size??0)+new Blob([JSON.stringify(body)]).size>4_450_000)
        throw Error("Save the front first, then add the back in Edit item. Both photos together are too large for one request.")
      const res=await fetch(api,{signal:AbortSignal.timeout(45000),method:"POST",body:form,headers:{"X-Drape":"wardrobe","X-Drape-Account":session.account.tag,"X-Drape-Revision":String(lastRevision.current)}})
      if(current!==ticket.current)return
      if(res.status===401||res.status===403||res.status===409||res.redirected||res.headers.get("content-type")?.includes("text/html")){
        clear();void refresh();setError(res.status===409?"The active account changed. Reopen Drape to check which wardrobe you’re using.":"Your session ended. Reopen Drape and check your wardrobe before saving again.");return
      }
      if(!res.ok){
        if(res.status===412)setError("Your wardrobe changed. Refresh to check the latest items.")
        const detail=await res.json().catch(()=>null) as {message?:string}|null
        if(res.status===412&&"reviewedAt" in body&&typeof body.reviewedAt==="number"){
          // Run only after finally releases the write lock. Never retry a write.
          queueMicrotask(()=>{if(current===ticket.current)void refresh()})
          throw Error("Your draft is still open. Check the latest details before saving again.")
        }
        throw Error(res.status===413&&detail?.message?detail.message:requestProblem(res.status,true,detail?.message))
      }
      const wardrobe=await res.json() as Data
      if(!Array.isArray(wardrobe?.pieces))throw Error(requestProblem(0,true))
      if(current!==ticket.current)return
      lastRevision.current=wardrobe.revision
      setSession({...session,account:{...session.account,name:wardrobe.member?.name||null},wardrobe,checked:Date.now()})
      setError("");broadcast("save")
      return wardrobe
    }catch(e){
      if(current!==ticket.current)return
      if(e instanceof TypeError||e instanceof SyntaxError||e instanceof DOMException){
        const message=requestProblem(e.name==="TimeoutError"?408:0,true)
        setError(navigator.onLine?"Sync interrupted. Refresh to check your last changes.":offline)
        throw Error(message)
      }
      throw e
    }finally{writeLock.current=false;setBusy(false)}
  }
  async function signOut(){
    if(writeLock.current)return
    writeLock.current=true;ticket.current++;setBusy(true);setRefreshing(false)
    try{
      const response=await fetch("/api/auth",{method:"POST",headers:{"X-Drape":"auth","Content-Type":"application/json"},body:JSON.stringify({mode:"logout"})})
      if(!response.ok)throw Error()
      broadcast("signout");clear();window.location.replace("/")
    }catch{setError("Couldn’t sign out. Reconnect and try again.")}
    finally{writeLock.current=false;setBusy(false)}
  }
  return {session,signIn,refresh,error,refreshing,busy,save,signOut}
}
export type Cloud=ReturnType<typeof useCloud>
