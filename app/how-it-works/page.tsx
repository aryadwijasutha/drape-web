import {canTryDemo} from "../../lib/demo-access"
import {Guide} from "../guide-shell"
export const metadata={title:"How it works · Drape"}
export const dynamic="force-dynamic"
export default async function How(){
  return <Guide demo={await canTryDemo()} title="How it works" intro="Start with one favorite piece. A shirt, a pair of jeans and shoes are enough for your first look.">
    <div className="walkthrough">{[
      ["olive","Choose your wardrobe","Open Settings → Profile to choose your avatar. Select Both under Clothes to show to mix menswear and womenswear. Use Add item at the top to upload a garment."],
      ["denim","Build your outfit","Tap pieces to wear them. Pin the ones you want to keep, pick an occasion and choose Complete look. Compare up to three options. Shuffle replaces everything. Undo takes you back."],
      ["oxford","Check the silhouette","Drag the avatar to turn it. Tap Relaxed to step forward or stand straight. Use Style this outfit to tuck a shirt, wear it as a layer or roll the cuffs. Switch to Item photos to compare fabrics."],
      ["rose","Check the other side","Open Back detail to match fabric, choose a plain back or align a photo. Turn to check both seams. Saving a back updates that piece across your outfits. Side views and uncovered areas are estimates."],
      ["white","Plan the week","Save the look or choose Plan or log. Put more than one outfit on a day. Choose Menu → Pack a trip to reuse a plan and check off each garment once."]
    ].map(([id,h,p])=><section key={id}><img src={"/pieces/"+id+".webp"} alt=""/><div><h2>{h}</h2><p>{p}</p></div></section>)}</div>
  </Guide>
}
