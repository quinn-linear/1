import type { Metadata, Viewport } from "next";
import Press from "./Press";
const title = "Blink Press — a daily print game";
const description =
  "Three inks, three taps. Line up today’s print and keep your edition.";
export const metadata: Metadata = {
  title: { absolute: title },
  description,
  applicationName: "Blink Press",
  alternates: { canonical: "/blink" },
  openGraph: {
    title,
    description,
    siteName: "Blink Press",
    url: "/blink",
    images: ["/blink/card"],
  },
  twitter: {
    title,
    description,
    card: "summary_large_image",
    images: ["/blink/card"],
  },
};
export const viewport: Viewport = { themeColor: "#e2e8df" };
export default function Page() {
  return <Press />;
}
