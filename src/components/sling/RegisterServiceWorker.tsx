"use client";

import { useEffect } from "react";

/** Registers the offline service worker for /sling in production builds. */
export function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sling-sw.js", { scope: "/sling" }).catch(() => {
      // Offline play is a bonus; the game works without it.
    });
  }, []);
  return null;
}
