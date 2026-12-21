import {Brand} from "../brand"
export const dynamic="force-dynamic"
export const metadata={title:"Privacy and support · Drape"}
export default function Privacy(){
  const email=process.env.DRAPE_SUPPORT_EMAIL?.trim()
  return <div className="front front-width">
    <div className="front-bar"><a href="/"><Brand/></a><a href="/wardrobe">My wardrobe</a></div>
    <main className="privacy">
      <h1>Privacy and support</h1>
      <p>Drape is a personal wardrobe app. During testing, use only photos you have permission to use. You can try the sample closet before adding anything personal.</p>
      <h2>Sample demo</h2>
      <p>When the demo is available, sample looks, edits and plans stay in memory in this tab. Refresh, reset or leave the demo to clear them. They never sync to your wardrobe. The demo does not accept personal photos.</p>
      <h2>Accounts and approvals</h2>
      <p>Supabase handles email verification and passwords. The Drape owner sees your email, request date and access status, and can approve or pause access. The admin screen has no wardrobe or photo viewer. Access changes are logged.</p>
      <p>In Profile &amp; settings you can change your display name, opening section and profile photo. These details sync to your private wardrobe. Only a small square copy of your profile photo is saved. Remove it and save changes to return to initials. This photo is separate from your dressing room avatar.</p>
      <h2>What you save</h2>
      <p>Vercel serves the app. Supabase stores wardrobe details, garment images, looks, trips, calendar entries, preferences and saved avatar settings under your account. Signed-in devices can sync them. Authorized infrastructure operators may access stored data for support or maintenance.</p>
      <p>Photo editing runs in your browser. Check the cutout before saving. An imported link sends the address to Drape’s server, which requests the picture from the source website. Use public links only.</p>
      <h2>Optional photos and measurements</h2>
      <p>The original try-on and avatar photos stay in the browser. If you save a photo avatar, its cropped face texture, face shape and chosen body settings sync with your account. You can remove the face in Edit avatar and save again, or use a manual avatar from the start.</p>
      <h2>Control and removal</h2>
      <p>Drape uses session cookies and remembers wardrobe display preferences on this device. Sign out on shared devices. Delete individual items from the wardrobe. Closing the tab, signing out or losing access doesn’t delete your account.</p>
      <p>Saved data is retained until removed. To request a copy, correction or account deletion, {email&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)?<>email <a href={"mailto:"+email}>{email}</a></>:"contact the person who invited you"} from your registered email. Backups may retain copies until they expire. Never send passwords or email codes to support.</p>
    </main>
  </div>
}
