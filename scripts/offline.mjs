import { build } from "vite";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";

// Generate the standalone edition directly in memory, leaving the web build intact.
const outputs = await build({
  build: {
    write: false, assetsInlineLimit: Number.MAX_SAFE_INTEGER,
  },
  mode: "offline",
});
const { output } = [outputs].flat()[0];
const scripts = output.filter(o => o.type === "chunk");
assert.equal(scripts.length, 1);
let html = output.find(o => o.fileName === "index.html").source;
for (const file of output) {
  if (file.type === "chunk" || file.fileName === "index.html") continue;
  assert(file.fileName.endsWith(".css"), "Non-inline resource " + file.fileName);
  html = html.replace(/<link [^>]*rel="stylesheet"[^>]*>/, () => '<style>' + file.source + '</style>');
}
html = html.replace(/<script [^>]*src="[^"]+"[^>]*><\/script>/, () =>
  '<script type="module">' + scripts[0].code.replace(/<\/script/gi, "<\\/script") + '</script>');
assert(!/<(?:script|link) [^>]*(?:src|href)="\.\/assets\//.test(html));
assert.equal(html.match(/data:image\/webp;base64,/g)?.length, 46);
await mkdir("release", {recursive:true});
await writeFile("release/五中漫游_离线版.html", html);
console.log("离线版已生成，双击 HTML 即可体验。");
