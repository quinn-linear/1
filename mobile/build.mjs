import { build } from "esbuild";
import { mkdir, writeFile } from "node:fs/promises";
const result = await build({
  stdin: {
    contents: `import {createRoot} from 'react-dom/client';import Press from '../src/app/blink/Press';createRoot(document.getElementById('app')).render(<Press/>);`,
    loader: "tsx",
    resolveDir: process.cwd(),
  },
  bundle: true,
  jsx: "automatic",
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
  outfile: "www/app.js",
  write: false,
});
const js = result.outputFiles.find((f) => f.path.endsWith(".js"));
const css = result.outputFiles.find((f) => f.path.endsWith(".css"));
await mkdir("www", { recursive: true });
await writeFile(
  "www/index.html",
  `<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1, viewport-fit=cover"><title>Double Take</title><style>*{margin:0;padding:0;box-sizing:border-box;border:0 solid}body{background:#19152b}button{background:none;color:inherit;font:inherit} ${css.text}</style><div id=app></div><script>${js.text}</script></html>`,
);
