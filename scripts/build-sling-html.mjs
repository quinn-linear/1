#!/usr/bin/env node
/**
 * Builds Sling as one self-contained HTML file and a Newgrounds upload (see docs/newgrounds.md):
 *   npm run build:sling-html                        # dist/sling/index.html, dist/sling-newgrounds.zip
 *   SLING_SHARE_URL=https://www.newgrounds.com/portal/view/123456 npm run build:sling-html
 * SLING_SHARE_URL is the link put in shared results; leave it unset for no link.
 * Scripts, styles, fonts and icon are inlined, so the file runs from disk or any static host.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32 } from "node:zlib";
import { build } from "esbuild";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "dist");
const shareUrl = process.env.SLING_SHARE_URL ?? "";
if (shareUrl && !/^https:\/\//.test(shareUrl)) throw new Error("SLING_SHARE_URL must start with https://");

const entry = `import { createRoot } from "react-dom/client";
import SlingGame from "@/components/sling/SlingGame";
createRoot(document.getElementById("root")).render(<SlingGame />);
`;
const js = (
  await build({
    stdin: { contents: entry, loader: "tsx", resolveDir: ROOT },
    bundle: true,
    minify: true,
    write: false,
    format: "iife",
    target: "es2019",
    jsx: "automatic",
    alias: { "@": join(ROOT, "src") },
    define: { "process.env.NODE_ENV": '"production"', "process.env.NEXT_PUBLIC_SLING_SHARE_URL": JSON.stringify(shareUrl) },
    legalComments: "none",
    logLevel: "warning",
  })
).outputFiles[0].text.replace(/<\/script/gi, "<\\/script");

const source = `@import "tailwindcss" source(none);\n@source "../src/components/sling";\n`;
const css = (await postcss([tailwind({ base: ROOT })]).process(source, { from: join(ROOT, "scripts", "sling.css") })).css;

const b64 = (p) => readFileSync(join(ROOT, p)).toString("base64");
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#f2f2f0">
<title>Sling \u2014 a daily one-tap orbit game</title>
<link rel="icon" type="image/png" href="data:image/png;base64,${b64("public/sling/icons/icon-192.png")}">
<style>
@font-face{font-family:"Sling Sans";font-weight:400 700;font-display:block;src:url(data:font/woff2;base64,${b64("src/components/sling/fonts/Inter.woff2")}) format("woff2")}
@font-face{font-family:"Sling Hand";font-weight:400;font-display:block;src:url(data:font/woff2;base64,${b64("src/components/sling/fonts/ReenieBeanie.woff2")}) format("woff2")}
:root{--font-sling:"Sling Sans";--font-hand:"Sling Hand"}
html,body{margin:0;height:100%;background:#f2f2f0;overflow:hidden}
${css}
</style>
</head>
<body>
<div id="root"></div>
<script>${js}</script>
</body>
</html>
`;

const DOS_DATE = (0 << 9) | (1 << 5) | 1; // Jan 1, 1980

/** A minimal zip (stored, not compressed) holding index.html at the top level, which is what Newgrounds expects. */
function zip(files) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const [name, data] of files) {
    const n = Buffer.from(name);
    const crc = crc32(data) >>> 0;
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(DOS_DATE, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(n.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(DOS_DATE, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(n.length, 28);
    central.writeUInt32LE(offset, 42);
    locals.push(local, n, data);
    centrals.push(central, n);
    offset += local.length + n.length + data.length;
  }
  const dir = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(dir.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, dir, end]);
}

mkdirSync(join(OUT, "sling"), { recursive: true });
writeFileSync(join(OUT, "sling", "index.html"), html);
writeFileSync(join(OUT, "sling-newgrounds.zip"), zip([["index.html", Buffer.from(html)]]));
console.log(`dist/sling/index.html (${Math.round(html.length / 1024)} KB), dist/sling-newgrounds.zip${shareUrl ? `, share link ${shareUrl}` : ", no share link"}`);
