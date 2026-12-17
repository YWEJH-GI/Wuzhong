import { BufferGeometry, BufferAttribute, InterleavedBuffer, InterleavedBufferAttribute } from "three";
// The original mesh uses byte planes and signed deltas. Each vertex stores X, Y, Z and a material index.
export function decodeCampus(mesh: Uint8Array, M: { n: number; m: number; names: string[] }) {
  if (mesh.byteLength !== 4 * (M.n * 4 + M.m)) throw Error("模型顶点与索引长度不匹配");
  const bytes = mesh;
  let pos = 0;
  function unpack<T extends Uint32Array | Float32Array>(n: number, div: number[], o: T): T {
    const k = div.length,
      L = n * k;
    let x = 0;
    for (let i = 0; i < L; i++) {
      x =
        (x +
          (bytes[pos + i] |
            (bytes[pos + L + i] << 8) |
            (bytes[pos + 2 * L + i] << 16) |
            (bytes[pos + 3 * L + i] << 24))) |
        0;
      let col = Math.floor(i / n);
      o[(i % n) * k + col] = x / div[col];
    }
    pos += L * 4;
    return o;
  }
  let vv = unpack(M.n, [512, 512, 4096, 1], new Float32Array(M.n * 4)),
    indices = unpack(M.m, [1], new Uint32Array(M.m));
  // Smooth only organic surfaces. Facades keep the shader-computed flat normal.
  let vn = new Float32Array(M.n * 3),
    sm = M.names.map((n) => /叶|greyrock|岩层|塘岸|汉白玉/.test(n));
  for (let i = 0; i < indices.length; i += 3) {
    let a = indices[i] * 4;
    if (!sm[vv[a + 3]]) continue;
    let b = indices[i + 1] * 4,
      c = indices[i + 2] * 4;
    let x = vv[b] - vv[a],
      y = vv[b + 1] - vv[a + 1],
      z = vv[b + 2] - vv[a + 2],
      u = vv[c] - vv[a],
      v = vv[c + 1] - vv[a + 1],
      w = vv[c + 2] - vv[a + 2];
    for (let k = i; k < i + 3; k++) {
      let j = 3 * indices[k];
      vn[j] += y * w - z * v;
      vn[j + 1] += z * u - x * w;
      vn[j + 2] += x * v - y * u;
    }
  }
  for (let i = 0; i < vn.length; i += 3) {
    let h = Math.sqrt(vn[i] ** 2 + vn[i + 1] ** 2 + vn[i + 2] ** 2) || 1;
    vn[i] /= h;
    vn[i + 1] /= h;
    vn[i + 2] /= h;
  }
  const model = new BufferGeometry();
  const packed = new InterleavedBuffer(vv, 4);
  model.setAttribute("position", new InterleavedBufferAttribute(packed, 3, 0));
  model.setAttribute("materialIndex", new InterleavedBufferAttribute(packed, 1, 3));
  model.setAttribute("normal", new BufferAttribute(vn, 3));
  model.setIndex(new BufferAttribute(indices, 1));
  return model;
}
