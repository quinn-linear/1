import { copyFileSync, mkdirSync, readdirSync } from "node:fs";

// Keep the Android project and test modules out of the public site.
const destination = "public/undertone";
mkdirSync(destination, { recursive: true });
for (const file of readdirSync("undertone", { withFileTypes: true })) {
  if (!file.isFile() || /\.test\.m?js$/.test(file.name)) continue;
  if (/^(index\.html|style\.css|[\w-]+\.m?js)$/.test(file.name)) {
    copyFileSync("undertone/" + file.name, destination + "/" + file.name);
  }
}
