import type { Metadata, Viewport } from "next";
import Press from "./Press";
const title = "Double Take — two clues, one word";
const description =
  "Beat the clock. Find the word that fits both clues. One mistake ends the streak.";
export const metadata: Metadata = {
  title: { absolute: title },
  description,
  applicationName: "Double Take",
  alternates: { canonical: "/blink" },
  openGraph: {
    title,
    description,
    siteName: "Double Take",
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
export const viewport: Viewport = { themeColor: "#19152b" };
export default function Page() {
  return <Press />;
}
