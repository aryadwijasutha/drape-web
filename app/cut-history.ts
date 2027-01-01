// One budget for both directions. A successful new edit starts a new branch.
// Masks are large. The active brush keeps just one copy until the stroke ends.
export type Steps<T>={past:T[];future:T[]}
export const emptySteps=<T>():Steps<T>=>({past:[],future:[]})
export function commitStep<T>(steps:Steps<T>,before:T):Steps<T>{
  return {past:[...steps.past.slice(-11),before],future:[]}
}
export function moveStep<T>(steps:Steps<T>,current:T,direction:"undo"|"redo"){
  const {past,future}=steps,undo=direction==="undo"
  const stack=undo?past:future
  if(!stack.length)return
  const rest=stack.slice(0,-1)
  return {value:stack.at(-1)!,steps:undo?{past:rest,future:[...future,current]}:{past:[...past,current],future:rest}}
}
