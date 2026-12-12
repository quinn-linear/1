import type { Metadata } from "next";
import { Bricolage_Grotesque } from "next/font/google";

const display = Bricolage_Grotesque({ variable: "--font-sling", subsets: ["latin"], weight: ["500", "700", "800"] });

export const metadata: Metadata = {
  title: { absolute: "SLING \u2014 Privacy policy" },
  description: "How SLING handles your data: it doesn't collect any.",
  alternates: { canonical: "/sling/privacy" },
};

const BLUE = "#2c4bb0";
const PINK = "#ff4f9a";

export default function SlingPrivacyPage() {
  return (
    <main className={`${display.variable} min-h-dvh px-6 py-12`} style={{ background: "#f4ecda", color: BLUE, fontFamily: "var(--font-sling), ui-sans-serif, system-ui, sans-serif" }}>
      <article className="mx-auto max-w-[38rem] space-y-5 text-[17px] leading-relaxed">
        <a href="/sling" className="text-[14px] font-bold uppercase tracking-[0.12em] underline underline-offset-4">
          ← Back to SLING
        </a>
        <h1 className="text-[44px] font-extrabold leading-none tracking-[-0.03em]">Privacy policy</h1>
        <p className="text-[14px] font-bold uppercase tracking-[0.12em]" style={{ color: PINK }}>
          Last updated December 12, 2026
        </p>
        <p>SLING is a small game. It doesn&rsquo;t ask who you are, and it doesn&rsquo;t collect, sell or share personal data.</p>
        <h2 className="pt-2 text-[22px] font-extrabold">What stays on your device</h2>
        <p>
          Your best score and number of tries for each day, and your sound and vibration settings, are saved in your browser&rsquo;s or app&rsquo;s local storage on your device. They are never sent to us. Clearing the
          app&rsquo;s data or your browser storage deletes them.
        </p>
        <h2 className="pt-2 text-[22px] font-extrabold">Sharing</h2>
        <p>
          Nothing is shared unless you press a share button. When you do, your result goes to the app you pick (your phone&rsquo;s share sheet, your clipboard, or X&rsquo;s post composer), and that
          app&rsquo;s own privacy policy applies.
        </p>
        <h2 className="pt-2 text-[22px] font-extrabold">No accounts, ads or tracking</h2>
        <p>There are no accounts, no ads, no analytics and no third-party trackers in the game.</p>
        <h2 className="pt-2 text-[22px] font-extrabold">Server logs</h2>
        <p>
          The game is loaded from a web server. Like any website, the hosting provider may keep standard request logs, such as IP address, browser type and the time of the request, for security and to
          keep the service running. We don&rsquo;t use these logs to identify you.
        </p>
        <h2 className="pt-2 text-[22px] font-extrabold">Children</h2>
        <p>SLING doesn&rsquo;t knowingly collect information from anyone, including children.</p>
        <h2 className="pt-2 text-[22px] font-extrabold">Changes and contact</h2>
        <p>If this policy changes, this page will be updated. For questions, use the developer contact details on SLING&rsquo;s Google Play listing.</p>
      </article>
    </main>
  );
}
