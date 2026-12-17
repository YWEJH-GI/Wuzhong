import geometryUrl from "../assets/scene/geometry.bin?url";
import groundUrl from "../assets/scene/ground.bin?url";
import occlusionUrl from "../assets/scene/occlusion.bin?url";

// Only URL strings are imported. The web edition fetches a photo when its slide opens.
const photos = import.meta.glob<string>("../assets/photos/*.webp", {
  query: "?url", import: "default", eager: true,
});

export function photoUrl(index: number): string {
  const id = String(index + 1).padStart(2, "0");
  const url = photos[`../assets/photos/${id}.webp`];
  if (!url) throw new Error(`找不到校园图集第 ${id} 张图片`);
  return url;
}

async function inflate(url: string, name: string, size: number) {
  const response = await fetch(url);
  if (!response.ok || !response.body) throw new Error(`${name}加载失败 (${response.status})`);
  const stream = response.body.pipeThrough(new DecompressionStream("gzip"));
  const buffer = await new Response(stream).arrayBuffer();
  if (buffer.byteLength !== size) throw new Error(`${name}数据长度不符`);
  return buffer;
}

export async function loadScene() {
  const [ground, geometry, grid] = await Promise.all([
    inflate(groundUrl, "地面", 3000 * 3360),
    inflate(geometryUrl, "校园模型", 60306168),
    inflate(occlusionUrl, "光照", 384 * 480 * 32),
  ]);
  return { terrain: new Uint8Array(ground), mesh: new Uint8Array(geometry), grid };
}
