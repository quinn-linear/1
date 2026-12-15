import { build } from "esbuild";
import { readFile, writeFile } from "node:fs/promises";
const result = await build({
  entryPoints: ["orbit.js"],
  bundle: true,
  loader: { ".webp": "dataurl" },
  minify: true,
  write: false,
  legalComments: "inline",
});
const html = await readFile("shell.html", "utf8");
const license = await readFile("node_modules/three/LICENSE", "utf8");
await writeFile(
  "Orbit.html",
  html +
    "<!-- " +
    license +
    " -->\n<script>" +
    result.outputFiles[0].text.replaceAll("</script", "<\\/script") +
    "</script>",
);
