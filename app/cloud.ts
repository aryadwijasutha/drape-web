"use client"
import {useCallback,useEffect,useRef,useState} from "react"
import type {MemberProfile} from "./member"
import type {Piece,Saved,Section} from "./catalog"
import type {Personal,Studio} from "./personal"
import type {CustomLook,Profile} from "./closet"

type Data = Personal & Studio & {member:MemberProfile;revision:number;trips:import("./travel").HistoryTrip[];guided:boolean,pieces:Piece[],saved:Saved[],designs:CustomLook[],profiles:Partial<Record<Section,Profile>>}
export type Account={tag:string;name:string|null;email:string;admin:boolean}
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
  const writeLock=useRef(false)
  const ticket=useRef(0)
  const clear=useCallback((link="")=>{
    ticket.current++
    setSession(undefined);setSignIn(link);setError("");setRefreshing(false)
  },[])
  const refresh=useCallback(async()=>{
    if(writeLock.current)return
    const current=++ticket.current
    setRefreshing(true)
    try{
      const response=await fetch(api,{cache:"no-store",credentials:"same-origin"})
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
      const {account,wardrobe}=await response.json() as SignedIn
      if(!account?.tag||!Array.isArray(wardrobe?.pieces))throw Error()
      if(current!==ticket.current)return
      lastRevision.current=wardrobe.revision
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

  useEffect(()=>{
    let mounted=true
    queueMicrotask(()=>{if(mounted)void refresh()})
    let last=0
    const resume=()=>{
      if(document.visibilityState==="hidden"||Date.now()-last<800)return
      last=Date.now();void refresh()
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
  },[clear,refresh])

  async function save(body:object,file?:Blob){
    if(!session||writeLock.current)return
    const current=++ticket.current
    writeLock.current=true;setBusy(true);setRefreshing(false)
    try{
      const form=new FormData()
      form.set("data",JSON.stringify(body))
      if(file)form.set("photo",file,"piece.webp")
      const res=await fetch(api,{method:"POST",body:form,headers:{"X-Drape":"wardrobe","X-Drape-Account":session.account.tag,"X-Drape-Revision":String(lastRevision.current)}})
      if(current!==ticket.current)return
      if(res.status===401||res.status===403||res.status===409||res.redirected||res.headers.get("content-type")?.includes("text/html")){
        clear();window.location.reload();return
      }
      if(res.status===412)setError("Your wardrobe changed on another device. Refresh before continuing.")
      if(!res.ok){
        const detail=await res.json().catch(()=>null) as {message?:string}|null
        throw Error(detail?.message||"Couldn’t save. Please try again.")
      }
      const wardrobe=await res.json() as Data
      if(current!==ticket.current)return
      lastRevision.current=wardrobe.revision
      setSession({...session,account:{...session.account,name:wardrobe.member?.name||null},wardrobe,checked:Date.now()})
      setError("");broadcast("save")
      return wardrobe
    }catch(e){
      if(e instanceof TypeError)setError("Couldn’t save your changes. Reconnect and try again.")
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
