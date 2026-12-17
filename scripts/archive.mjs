import { zipSync } from "fflate";
import path from "node:path";
import { readdir, readFile, writeFile, mkdir } from "node:fs/promises";
const entries = {};
for (const entry of await readdir("dist", {recursive:true,withFileTypes:true})) {
  if (!entry.isFile()) continue;
  // ZIP paths always use forward slashes.
  const file = path.join(entry.parentPath,entry.name);
  const name = path.relative("dist",file).split(path.sep).join("/");
  entries[name] = [await readFile(file), {level: /\.(webp|bin)$/.test(name) ? 0 : 6}];
}
await mkdir("release", {recursive:true});
await writeFile("release/五中漫游_网站部署包.zip", zipSync(entries));
console.log("网站部署包已生成，根目录包含 index.html。");
