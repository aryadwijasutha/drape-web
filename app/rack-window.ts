// Share an observer per rack. Keep buttons, labels and grid geometry in place
// for keyboard navigation, even when a private cutout is expensive to decode.
type Waiting={observer:IntersectionObserver;callbacks:Map<Element,()=>void>}
const racks=new WeakMap<Element,Waiting>()
export function nearRack(root:Element|null,card:Element,show:()=>void){
  if(!root||typeof IntersectionObserver==="undefined"){show();return}
  let queue=racks.get(root)
  if(!queue){
    const callbacks=new Map<Element,()=>void>()
    // On mobile the rack grows with the document. Using it as the
    // observer root would bring every thumbnail into the loading window.
    // The viewport accounts for both layouts and still clips nested racks.
    const options={root:null,rootMargin:"160px 0px",scrollMargin:"160px 0px"}
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries)if(entry.isIntersecting)callbacks.get(entry.target)?.()
    },options)
    queue={observer,callbacks}
    racks.set(root,queue)
  }
  const {observer,callbacks}=queue
  function stop(){
    if(!callbacks.delete(card))return
    observer.unobserve(card)
    if(!callbacks.size){observer.disconnect();racks.delete(root!)}
  }
  callbacks.set(card,()=>{stop();show()})
  observer.observe(card)
  return stop
}
