"use client";

import dynamic from "next/dynamic";

// The game reads the player's local date, saved progress and the canvas, so it only renders in the browser.
const SlingGame = dynamic(() => import("./SlingGame"), {
  ssr: false,
  loading: () => <div className="fixed inset-0" style={{ background: "#f2f2f0" }} />,
});

export function SlingLoader() {
  return <SlingGame />;
}
