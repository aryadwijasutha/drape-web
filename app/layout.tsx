import type { Metadata } from "next";
import "./globals.css";
import "./room.css";
import "./size.css";
import "./planner.css";
import "./stylist.css";
import "./account.css";
import "./studio.css";
import "./travel.css";
import "./portrait.css";
import "./quick-actions.css";
import "./nav.css";
import "./front.css";
import "./demo.css";
export const metadata: Metadata = {
  title: "Drape — Your personal wardrobe",
  description: "Collect your clothes and find your best outfits for any occasion.",
  icons: { icon: "/favicon.svg", apple: "/apple-touch-icon.png" },
  appleWebApp: { capable:true, title:"Drape", statusBarStyle:"default" },
};
export const viewport = {width:"device-width",initialScale:1,themeColor:"#ffffff"}
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en"><head><link rel="manifest" href="/manifest.webmanifest" crossOrigin="use-credentials"/></head><body>{children}</body></html>
}
