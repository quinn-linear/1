import type { Metadata, Viewport } from "next";
import { RegisterServiceWorker } from "@/components/sling/RegisterServiceWorker";
import { SlingLoader } from "@/components/sling/SlingLoader";
import { slingFontClasses } from "@/components/sling/fonts";

const TITLE = "Sling \u2014 a daily one-tap orbit game";
const DESCRIPTION = "Fling from planet to planet with one tap. Everyone gets the same sky, and a new one every day. How many hops can you make?";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/sling" },
  manifest: "/sling/manifest.webmanifest",
  icons: { icon: "/sling/icons/icon-192.png", apple: "/sling/icons/icon-192.png" },
  appleWebApp: { capable: true, title: "SLING", statusBarStyle: "default" },
  openGraph: { type: "website", siteName: "Sling", url: "/sling", title: TITLE, description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export const viewport: Viewport = {
  themeColor: "#f2f2f0",
  viewportFit: "cover",
};

export default function SlingPage() {
  return (
    <div className={slingFontClasses}>
      <SlingLoader />
      <RegisterServiceWorker />
    </div>
  );
}
