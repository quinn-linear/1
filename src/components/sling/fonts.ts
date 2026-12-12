import localFont from "next/font/local";

// Inter for type, Reenie Beanie for the pencilled notes on the drawing. Both are SIL Open Font License 1.1.
export const slingSans = localFont({ src: "./fonts/Inter.woff2", variable: "--font-sling", weight: "400 700", display: "swap" });
export const slingHand = localFont({ src: "./fonts/ReenieBeanie.woff2", variable: "--font-hand", weight: "400", display: "block" });

export const slingFontClasses = `${slingSans.variable} ${slingHand.variable}`;
