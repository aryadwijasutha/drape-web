type Box=Pick<DOMRect,"left"|"right"|"top"|"bottom">

// Use the usable viewport (without scrollbars, keyboard or bottom navigation).
// A target may be out of view or so tall that it cannot be avoided entirely.
export function tourPlacement(view:{width:number;height:number},card:{width:number;height:number},anchor:Box,focus?:Box){
  const gap=12
  const w=card.width,h=card.height
  const right=view.width-w-gap,bottom=view.height-h-gap
  const bound=(val:number,max:number)=>Math.max(gap,Math.min(max,val))
  const small=view.width<=690
  let x=small?(view.width-w)/2:bound(anchor.right-w+gap,right)
  let y=bound(anchor.bottom+8,bottom)
  if(anchor.top>h+gap&&anchor.bottom+8>bottom)y=bound(anchor.top-h-8,bottom)
  if(focus&&focus.right>x-gap&&focus.left<x+w+gap&&focus.bottom>y-gap&&focus.top<y+h+gap){
    // Keep a highlighted control readable. Prefer the space immediately
    // below it so a wardrobe tour leaves the avatar visible on desktop.
    if(focus.bottom+gap<=bottom)y=focus.bottom+gap
    else if(focus.top-h-gap>=gap)y=focus.top-h-gap
    else if(!small&&focus.left>w+2*gap)x=bound(focus.left-w-gap,right)
    else if(!small&&focus.right+gap<right)x=focus.right+gap
    else {
      // Pick the larger free side. In a short viewport scroll the guide
      // itself when that leaves enough room for its text and actions.
      const above=focus.top-2*gap
      const below=view.height-focus.bottom-2*gap
      const free=Math.max(above,below)
      if(free>=190){
        return {x:Math.round(x),y:Math.round(below>above?focus.bottom+gap:gap),height:Math.floor(free)}
      }
      y=above>below?gap:Math.max(gap,bottom)
    }
  }
  return {x:Math.round(x),y:Math.round(y),height:h}
}
