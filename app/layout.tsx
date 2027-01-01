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
import "./studio44.css";
import "./review.css";
import "./dressing.css";
import "./experience.css";
import "./panel-editor.css";
import "./settings.css";
import "./fitting.css";
import "./wayfinding.css";
import "./type-library.css";
import "./phone.css";
import "./after-add.css";
import "./access.css";
import "./section-tour.css";
import {Recovery} from "./feedback-ui";
export const metadata: Metadata = {
  title: "Drape — Your personal wardrobe",
  description: "Collect your clothes and find your best outfits for any occasion.",
  icons: { icon: "/favicon.svg", apple: "/apple-touch-icon.png" },
  appleWebApp: { capable:true, title:"Drape", statusBarStyle:"default" },
};
export const viewport = {width:"device-width",initialScale:1,themeColor:"#ffffff"}
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en"><head><link rel="manifest" href="/manifest.webmanifest" crossOrigin="use-credentials"/></head><body><Recovery>{children}</Recovery></body></html>
}
