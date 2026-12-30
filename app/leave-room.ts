"use client"
import {useRef} from "react"

export type ExitGate={current:((next:()=>void)=>void)|null}
export function useRoomExit(){
  const gate=useRef<ExitGate["current"]>(null)
  function leave(next:()=>void){
    if(gate.current)gate.current(next)
    else next()
  }
  return {gate,leave}
}
