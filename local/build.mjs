import {build} from "esbuild";
import {copyFileSync,writeFileSync} from "node:fs";
await build({entryPoints:["local/main.jsx"],bundle:true,minify:true,jsx:"automatic",
  define:{"process.env.NODE_ENV":'"production"'},outfile:"dist/app.js"});
copyFileSync("public/favicon.svg","dist/favicon.svg");
writeFileSync("dist/index.html",`<!doctype html><html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>TradeSphere</title><link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/app.css">
</head><body><div id="root"></div><script src="/app.js"></script></body></html>`);
