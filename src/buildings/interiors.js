import interiorVertSource from "../render/shaders/interiorVert.glsl?raw";
import interiorFragSource from "../render/shaders/interiorFrag.glsl?raw";
import { makeAtlas } from "../render/atlas.js";
import { gl, cv } from "../core/dom.js";
import { min, cos, sin, norm, plus, abs, PI, max, hypot } from "../core/math";
import { createClassrooms } from "./classrooms.js";
import { createStairs } from "./stairs.js";
import { createGym } from "./gym.js";
import { createOutdoorDetails } from "../world/outdoors.js";
import {
  base,
  endRooms, endRoom, sharesXinminPlan,
  floorH,
  rows,
  columns,
  wings,
  bays,
  span,
  inOurWing,
  numberAt,
  ourRoom,
  schools,
  rooms,
  mainRoom,
} from "../world/layout";
import { classOne } from "../npc/roster.js";
import { faces } from "../npc/crowd.js";
import { state } from "../core/state";
import { F, U, R } from "../core/camera";
import { halfHeight } from "../core/projection";

function makeInteriors({ T, I, program, common, buf, attr, nearPlane }) {
  const { canvas, uv } = makeAtlas();
  const tex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(T, tex);
  gl.texImage2D(T, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  gl.generateMipmap(T);
  gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  if (aniso)
    gl.texParameterf(
      T,
      aniso.TEXTURE_MAX_ANISOTROPY_EXT,
      min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),
    );
  gl.activeTexture(gl.TEXTURE0);
  const inside = program(common + interiorVertSource, common + interiorFragSource);
  const groups = new Map();
  let verts = [],
    indices = [],
    rgbCache = new Map();
  function rgb(hex) {
    if (!rgbCache.has(hex)) {
      let n = parseInt(hex, 16);
      rgbCache.set(hex, [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]);
    }
    return rgbCache.get(hex);
  }
  function quad(a, b, c, d, col, k = 0, tex = null) {
    const [r, g, bv] = rgb(col),
      n = verts.length / 9,
      [x, y, X, Y] = tex ? uv[tex] : [0, 0, 0, 0];
    verts.push(
      ...a,
      r,
      g,
      bv,
      k,
      x,
      Y,
      ...b,
      r,
      g,
      bv,
      k,
      X,
      Y,
      ...c,
      r,
      g,
      bv,
      k,
      X,
      y,
      ...d,
      r,
      g,
      bv,
      k,
      x,
      y,
    );
    indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  function box(x, y, z, w, d, h, col, k = 0, ang = 0) {
    const u = cos(ang) * w * 0.5,
      v = sin(ang) * w * 0.5,
      j = -sin(ang) * d * 0.5,
      l = cos(ang) * d * 0.5;
    const pt = (s, t, q) => [x + s * u + t * j, y + s * v + t * l, z + q * h * 0.5];
    const a = pt(-1, -1, -1),
      b = pt(1, -1, -1),
      c = pt(1, 1, -1),
      e = pt(-1, 1, -1),
      A = pt(-1, -1, 1),
      B = pt(1, -1, 1),
      C = pt(1, 1, 1),
      D = pt(-1, 1, 1);
    quad(a, b, B, A, col, k);
    quad(b, c, C, B, col, k);
    quad(c, e, D, C, col, k);
    quad(e, a, A, D, col, k);
    quad(a, b, c, e, col, k);
    quad(A, B, C, D, col, k);
  }
  function rod(a, b, r, col, k = 0, sides = 8, r2 = r) {
    const f = norm(plus(b, a, -1)),
      x = abs(f[2]) > 0.99 ? [1, 0, 0] : norm([-f[1], f[0], 0]);
    const y = [f[1] * x[2] - f[2] * x[1], f[2] * x[0] - f[0] * x[2], f[0] * x[1] - f[1] * x[0]];
    const pt = (t, q, z) => plus(plus(t, x, cos(q) * z), y, sin(q) * z);
    for (let i = 0; i < sides; i++) {
      let u = (i * 2 * PI) / sides,
        v = ((i + 1) * 2 * PI) / sides;
      let A = pt(a, u, r),
        B = pt(a, v, r),
        C = pt(b, v, r2),
        D = pt(b, u, r2);
      quad(A, B, C, D, col, k);
      quad(a, A, B, a, col, k);
      quad(b, C, D, b, col, k);
    }
  }
  function panel(id, x, y, z, w, h, axis = 1, k = 3) {
    const a = abs(axis) === 1 ? 0 : -Math.sign(axis),
      b = abs(axis) === 1 ? Math.sign(axis) : 0;
    const p = (i, j) => [x + a * i * w * 0.5, y + b * i * w * 0.5, z + j * h * 0.5];
    quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), "ffffff", k, id);
  }
  function group(key, fn) {
    if (groups.has(key)) return;
    verts = [];
    indices = [];
    fn();
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    buf(new Float32Array(verts));
    attr(0, 3, 36);
    attr(1, 4, 36, 12);
    attr(2, 2, 36, 28);
    buf(new Uint32Array(indices), I);
    groups.set(key, [vao, indices.length]);
    gl.bindVertexArray(null);
    verts = [];
    indices = [];
  }
  const white = "f3f0e7",
    metal = "59666b",
    oak = "c89160",
    wood = "9c593a",
    tile = "b7cdc6",
    dark = "293a3e",
    frame = "232f33";

  const { shell, curtains, lectern, desks } = createClassrooms({
    box,
    white,
    frame,
    rod,
    quad,
    panel,
    uv,
    metal,
  });
  const { crossingHall, hallFurniture, hallGlass, stairs, stairSign } = createStairs({
    box,
    panel,
    rod,
    quad,
    metal,
    white,
    frame,
  });
  const { gym } = createGym({ rod, quad, box, metal, panel });
  // Keep one copy of each layout on the GPU. Cull the desk sets outside their room.
  group("endClass", () => {
    shell(1, 0, false, true);
    for (const sign of [-1, 1]) {
      box(sign * endRoom.door, 7.165, 3.7, 1.98, 0.085, 0.73, "e9e3ce");
      panel("no小教室", sign * endRoom.door, 7.216, 3.7, 1.89, 0.67, 2);
    }
  });
  group("endSeats", () => desks(2021, endRoom.rows, endRoom.columns));
  for (let a of [-1, 1]) {
    group("far" + a, () => shell(a, 0, true));
    for (let s of [-1, 0, 1]) group("wall" + a + "_" + s, () => shell(a, s));
  }
  for (let j = 0; j < 3; j++) {
    group("lecture" + j, () => lectern(j));
    group("cloth" + j, () => curtains(j - 1));
    group("seat" + j, () => desks(27 + 701 * j));
  }
  function modelHead(id, x, y, z, h = 1) {
    const detail = id >= 39 || id === 0,
      small = id === 12;
    const [wide, jaw, cut, rim, tone] = {
      0: [0.191, 0.77, 6, 0, "e4b395"],
      39: [0.192, 0.76, 5, 2, "d69e80"],
      40: [0.197, 0.82, 0, 2, "dba989"],
      41: [0.184, 0.71, 1, 2, "d9a488"],
      42: [0.192, 0.76, 2, 1, "e0aa8d"],
      43: [0.179, 0.73, 0, 3, "c48e73"],
      44: [0.19, 0.8, 3, 2, "dbab92"],
    }[id] || [
      0.191 + 0.013 * cos(id),
      0.73 + 0.094 * sin(id),
      [13, 14, 20, 21, 22, 34, 35, 36].includes(id) ? 6 : id % 6,
      [1, 3, 4, 5, 7, 8, 10, 16, 17, 18, 20, 22, 23, 24, 25, 26, 28, 29, 30, 31, 32, 35, 37].includes(id)
        ? (id % 3) + 1
        : 0,
      ["deaa8b", "d29d80", "e7b899"][id % 3],
    ];
    const hair = ["242128", "211d21", "23212a", "292328"][id % 4],
      dark = "302329",
      n = detail ? 16 : 9;
    const P = (a, b, c) => [x + h * a, y + h * b, z + h * c];
    function oval(a, b, c, w, d, r, color, ang = 0, N = 7) {
      const point = (j, k) => {
        let t = (k * PI) / N,
          q = (j * PI * 2) / (N + 2),
          u = w * cos(q) * sin(t),
          v = r * cos(t);
        return P(
          a + u * cos(ang) - v * sin(ang),
          b + d * sin(q) * sin(t),
          c + v * cos(ang) + u * sin(ang),
        );
      };
      for (let j = 0; j < N + 2; j++)
        for (let k = 0; k < N; k++)
          quad(point(j, k), point(j + 1, k), point(j + 1, k + 1), point(j, k + 1), color);
    }
    const at = (i, k) => {
      let a = (i * PI) / n,
        t = cos((k * PI) / n),
        q = sin((k * PI) / n),
        f = max(0, -sin(a));
      return P(
        wide * cos(a) * q * (1 + min(0, t + 0.13) * (1 - jaw)),
        0.189 * sin(a) * q - 0.024 * f * f * max(0, -t),
        0.263 * t,
      );
    };
    for (let i = 0; i < 2 * n; i++)
      for (let j = 0; j < n; j++) quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), tone);
    for (let s of [-1, 1]) {
      oval(s * wide, 0.002, -0.035, 0.034, 0.032, 0.061, tone, 0, 5);
      oval(s * 0.076, -0.174, 0.017, 0.043, 0.012, 0.016, "f8e7d8", s * 0.04, 6);
      oval(s * 0.074, -0.185, 0.017, 0.016, 0.009, 0.019, "33272a", 0, 6);
      if (detail) oval(s * 0.074 - 0.004, -0.193, 0.023, 0.005, 0.003, 0.005, "fff6e8", 0, 4);
      oval(s * 0.08, -0.174, 0.066, 0.055, 0.009, 0.009, hair, s * (id === 0 ? 0.041 : -0.085), 6);
      if (rim) {
        let color = rim === 1 ? "695144" : rim === 2 ? "575361" : "25212a",
          count = detail ? 24 : 12;
        const v = (i) => {
          let t = (2 * PI * i) / count,
            F = (a) => Math.sign(a) * abs(a) ** (rim === 1 ? 1 : 0.59);
          return P(s * (0.087 + 0.074 * F(cos(t))), -0.208 + 0.012 * cos(t), 0.009 + 0.055 * F(sin(t)));
        };
        for (let i = 0; i < count; i++)
          rod(v(i), v(i + 1), h * (rim === 3 ? 0.007 : 0.0045), color, 0, 5);
        rod(v(0), P(s * 0.195, 0.015, 0.017), 0.005 * h, color);
        rod(P(0, -0.218, 0.027), P(s * 0.022, -0.216, 0.023), 0.005 * h, color);
      }
    }
    oval(0, -0.187, -0.032, 0.021, 0.026, 0.033, tone, 0, 6);
    if (detail) {
      for (let s of [-1, 1]) {
        oval(s * 0.019, -0.202, -0.053, 0.009, 0.004, 0.0036, "9d6954", 0, 4);
        oval(s * 0.117, -0.15, -0.047, 0.027, 0.007, 0.009, "d59075", 0, 5);
      }
      oval(0, -0.181, -0.113, 0.036, 0.005, 0.008, "bf806c", 0, 6);
    }
    for (let s of [-1, 1])
      rod(
        P(0, -0.183, -0.105),
        P(s * 0.053, -0.174, -0.096 + 0.009 * sin(id)),
        0.0057 * h,
        "894f44",
        0,
        6,
        0.003 * h,
      );
    oval(0, 0.056, 0.078, wide + 0.015, 0.168, 0.192, hair, 0, 9);
    oval(0, -0.005, 0.168, wide + 0.009, 0.172, cut === 0 ? 0.108 : 0.138, hair, 0, 10);
    for (let s of [-1, 1]) {
      oval(s * wide * 0.935, -0.011, 0.084, 0.028, 0.084, 0.095, hair, 0, 6);
      if (cut === 6) {
        oval(s * 0.171, 0.03, -0.101, 0.051, 0.131, 0.256, hair, 0.13 * s);
        oval(0, 0.191, -0.185, 0.111, 0.092, 0.257, hair);
      }
    }
    for (let j = -5; j <= 5; j++) {
      let t = j / 5,
        w = 0.068,
        d = 0.059,
        r = 0.068,
        b = t * 0.154,
        level = 0.2 - 0.039 * t * t,
        tilt = 0;
      if (cut === 0) {
        r = 0.045;
        level += 0.012;
        w = 0.049;
      }
      if (cut === 1) {
        level -= 0.041;
        r = 0.129;
        tilt = 0.54 * Math.sign(j);
        b += 0.05 * Math.sign(j || 1);
      }
      if (cut === 2) {
        tilt = 0.26 * t;
        r = 0.082 + 0.022 * sin(j * 2.44);
        level += 0.022;
      }
      if (cut === 3) {
        tilt = -0.86;
        r = 0.099;
        level += t * 0.044;
      }
      if (cut === 4 || cut === 6) {
        level -= 0.05;
        tilt = -0.173;
        r = 0.081 + 0.018 * cos(j * 4);
      }
      if (cut === 5) {
        level += 0.043 * cos(j * 2.2);
        r = 0.103;
        tilt = sin(j * 0.66);
        w = 0.059;
      }
      oval(b, -0.117 + 0.059 * t * t, level, w, d, r, hair, tilt, detail ? 8 : 5);
      if (cut === 5 || cut === 1)
        oval(
          b,
          -0.139 + 0.059 * t * t,
          level - 0.046,
          w * 0.4,
          d * 0.77,
          r * 0.81,
          "221e23",
          tilt + 0.29,
          6,
        );
    }
  }

  group("office", () => {
    for (let y of [-4.2, 0, 4.2])
      for (let x of [-4, 0, 4]) {
        for (let q of [-0.73, 0.73]) box(x + q, y, 4.585, 0.019, 0.019, 0.517, metal);
        box(x, y, 4.284, 2.42, 0.412, 0.106, "c3c9c7", 6);
        for (let j of [-1, 1]) box(x, y + 0.104 * j, 4.204, 2.312, 0.079, 0.067, "fffce7", 4);
      }

    const ash = "e0dfd6",
      trim = "596064",
      oak = "ad744f",
      paper = "f1efe7";
    const files = ["285e83", "51726f", "944735", "4f6882", "e4d4ae", "365269"];
    function plant(x, y, z) {
      rod([x, y, z], [x, y, z + 0.31], 0.138, "c4936b", 1, 9, 0.195);
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4,
          r = 0.16 + (0.22 * (i % 3)) / 2,
          h = z + 0.49 + 0.38 * sin(a) ** 2;
        const mid = [x + r * 0.58 * cos(a), y + r * 0.58 * sin(a), h + 0.065],
          off = [-0.075 * sin(a), 0.075 * cos(a), 0];
        quad(
          [x, y, z + 0.3],
          plus(mid, off),
          [x + r * cos(a), y + r * sin(a), h - 0.055],
          plus(mid, off, -1),
          i % 2 ? "61874e" : "3a6241",
        );
      }
    }
    // Full height files along the outside walls and a duty board.
    for (let j of [-1, 1]) {
      for (let k = -2; k <= 2; k++) {
        if (j < 0 && abs(k) < 2) continue;
        let y = k * 1.848;
        box(7.734 * j, y, 1.568, 0.896, 1.82, 3.135, "bfc1b9");
        box(7.263 * j, y, 2.208, 0.066, 1.7, 1.65, "4c595b");
        for (let s of [-1, 1]) {
          box(7.242 * j, y + 0.445 * s, 0.694, 0.085, 0.865, 1.25, ash);
          box(7.182 * j, y + 0.104 * s, 1.038, 0.051, 0.044, 0.264, trim);
          box(7.2 * j, y + 0.847 * s, 2.213, 0.09, 0.071, 1.704, ash);
        }
        for (let r = 0; r < 2; r++) {
          box(7.171 * j, y, 1.368 + 0.841 * r, 0.218, 1.71, 0.059, ash);
          for (let q = 0; q < 11; q++) {
            let z = 1.398 + 0.841 * r,
              h = 0.585 + 0.127 * cos(q + r * 2 + k) ** 2;
            box(
              7.174 * j,
              y - 0.73 + q * 0.141,
              z + h / 2,
              0.156,
              0.126,
              h,
              files[(q + 2 * k + r + 6) % 6],
            );
            box(7.084 * j, y - 0.73 + q * 0.141, z + h * 0.65, 0.018, 0.097, 0.204, paper);
          }
        }
      }
    }
    box(-8.108, 0, 2.397, 0.161, 4.92, 2.35, "684634", 1);
    panel("notice", -8.014, 0, 2.397, 4.79, 2.215);
    box(-8.097, 0, 3.998, 0.17, 0.784, 0.784, trim);
    panel("clock", -7.992, 0, 3.998, 0.727, 0.727);
    box(-7.721, 0, 0.617, 0.924, 5.365, 1.226, oak, 1);
    box(-7.713, 0, 1.245, 1.02, 5.51, 0.088, "d3af85", 1);
    for (let q = -2; q <= 2; q++) {
      box(-7.241, q * 1.056, 0.632, 0.057, 1.021, 1.095, "c99562", 1);
      box(-7.203, q * 1.056, 0.967, 0.044, 0.219, 0.043, trim);
    }
    // Printer & paper tray
    box(-7.605, 0, 1.566, 0.754, 1.329, 0.55, ash);
    box(-7.594, 0, 1.827, 0.761, 1.335, 0.089, trim);
    box(-7.599, 0, 1.909, 0.772, 1.342, 0.078, white);
    box(-7.213, 0, 1.633, 0.041, 0.989, 0.162, dark);
    box(-7.138, 0, 1.567, 0.287, 0.836, 0.032, paper);
    plant(-7.59, -2, 1.286);
    plant(-7.59, 2, 1.286);
    for (let x of [-3.54, 3.54])
      for (let y of [-2.071, 2.071]) {
        box(x, y, 1.125, 2.432, 4.142, 0.093, "cd996d", 1);
        box(x, y, 1.059, 2.405, 4.128, 0.045, "703e2a", 1);
        box(x, y, 1.511, 0.064, 4.12, 0.751, "779697");
        box(x, y, 1.896, 0.068, 4.138, 0.035, trim);
        for (let r of [-1, 0, 1]) box(x, y + r * 1.996, 0.535, 2.363, 0.087, 1.04, "cecabc");
        for (let j of [-1, 1])
          for (let s of [-1, 1]) {
            const a = x + 0.41 * j,
              b = y + 1.04 * s,
              t = x + 1.824 * j;
            box(x + 0.738 * j, b + 0.643 * s, 0.509, 0.84, 0.591, 1.006, "b2b6af");
            for (let k = 0; k < 3; k++) {
              box(x + 1.171 * j, b + 0.643 * s, 0.202 + 0.308 * k, 0.04, 0.559, 0.283, "e7e3d9");
              box(x + 1.202 * j, b + 0.643 * s, 0.26 + 0.308 * k, 0.036, 0.242, 0.032, trim);
            }
            // Monitor, keyboard, mouse, thermos, exercise books
            box(a, b, 1.197, 0.333, 0.438, 0.048, trim);
            box(a, b, 1.382, 0.068, 0.104, 0.42, trim);
            box(a, b, 1.775, 0.089, 0.962, 0.612, "252a31");
            box(a + 0.051 * j, b, 1.78, 0.019, 0.891, 0.534, "638594");
            box(a + 0.064 * j, b, 1.78, 0.013, 0.622, 0.451, "dae4df");
            for (let k = 0; k < 6; k++)
              box(a + 0.072 * j, b, 1.65 + 0.053 * k, 0.005, 0.483, 0.012, "819397");
            box(x + 0.863 * j, b, 1.204, 0.304, 0.769, 0.053, "282f34");
            for (let k = 0; k < 5; k++)
              box(x + (0.763 + k * 0.05) * j, b, 1.241, 0.037, 0.718, 0.016, "485052");
            box(x + 0.865 * j, b - 0.534 * s, 1.207, 0.149, 0.092, 0.079, trim);
            for (let k = 0; k < 5; k++) {
              box(
                x + 0.815 * j,
                b + 0.664 * s,
                1.191 + k * 0.047,
                0.52,
                0.401,
                0.039,
                paper,
                0,
                0.07 * cos(k),
              );
              box(
                x + 0.815 * j,
                b + 0.664 * s,
                1.213 + k * 0.047,
                0.521,
                0.402,
                0.007,
                files[k],
                0,
                0.07 * cos(k),
              );
            }
            rod(
              [a, b - 0.712 * s, 1.17],
              [a, b - 0.712 * s, 1.516],
              0.082,
              s > 0 ? "658785" : "924436",
              0,
              9,
            );
            rod([a, b - 0.712 * s, 1.514], [a, b - 0.712 * s, 1.559], 0.084, "dadbd4", 6, 9);
            // Swivel chair
            rod([t, b, 0.099], [t, b, 0.647], 0.073, trim, 6);
            for (let i = 0; i < 5; i++) {
              const u = i * PI * 0.4;
              box(t + 0.21 * cos(u), b + 0.21 * sin(u), 0.105, 0.46, 0.065, 0.069, trim, 0, u);
              box(t + 0.395 * cos(u), b + 0.395 * sin(u), 0.056, 0.093, 0.096, 0.109, dark);
            }
            box(t, b, 0.655, 0.714, 0.759, 0.147, "303b43");
            box(t + 0.326 * j, b, 1.13, 0.101, 0.749, 0.957, "253138");
            box(t + 0.389 * j, b, 1.225, 0.033, 0.634, 0.684, "465159");
            for (let v of [-1, 1]) {
              box(t, b + 0.369 * v, 0.813, 0.058, 0.059, 0.354, trim);
              box(t, b + 0.369 * v, 0.997, 0.523, 0.071, 0.061, dark);
            }
          }
        plant(x + 0.233, y + 0.122, 1.171);
      }
  });

  for (let f of [-1, 1])
    group("officeWindow" + f, () => {
      let x = 0;
      box(x, 6.137, 1.023, 5.02, 0.882, 0.095, "bf9268", 1);
      for (let s of [-2.31, 0, 2.31]) box(x + s, 6.137, 0.5, 0.089, 0.801, 1, "797b75");
      for (let j = 0; j < 5; j++)
        box(
          x - 0.98,
          6.152,
          1.096 + 0.05 * j,
          0.58,
          0.413,
          0.048,
          j % 2 ? "548397" : "efe5d4",
          0,
          0.04 * j,
        );
      for (let j = 0; j < 6; j++)
        box(x + 1.1 + j * 0.113, 6.23, 1.389, 0.1, 0.429, 0.64, j % 2 ? "65868a" : "335b6d");
    });
  const landmarks = [];
  function landmark(name, x, y, z, r, fn, angle = 0) {
    landmarks.push([name, x, y, z, r]);
    group(name, () => {
      fn();
      if (angle)
        for (let i = 0; i < verts.length; i += 9) {
          let a = verts[i],
            b = verts[i + 1];
          verts[i] = a * cos(angle) - b * sin(angle);
          verts[i + 1] = b * cos(angle) + a * sin(angle);
        }
    });
  }
  const drawLakeLife = createOutdoorDetails({landmark, group, box, rod, panel, quad});
  // The legacy model has raised lettering. Cover it without changing the source mesh.
  landmark("northPlaque", -57.1, schools[2][2], 6.16, 5, () => {
    box(0, 0, 0, .14, 5.52, 1.5, "393939", 6);
    panel("northPlaque", .085, 0, 0, 5.46, 1.45, 1, 5);
  });
  function foliage(x, y, z, w, angle, h = w) {
    let s = w * 0.5 * sin(angle),
      c = w * 0.5 * cos(angle);
    quad(
      [x - c, y - s, z],
      [x + c, y + s, z],
      [x + c - s * 0.44, y + s + c * 0.44, z + h],
      [x - c - s * 0.44, y - s + c * 0.44, z + h],
      "ffffff",
      20,
      "leafSpray",
    );
  }
  function shadeTree(x, y, h, w) {
    rod([x, y, 0], [x, y, 1.86], 0.36, "e3dfce", 0, 9, 0.301);
    rod([x, y, 1.86], [x, y, h], 0.306, "544431", 0, 9, 0.144);
    for (let j = 0; j < 9; j++) {
      const a = 2.4 * j,
        v = w * (0.44 + 0.4 * sin(j * 9) ** 2),
        P = [x + cos(a) * v, y + sin(a) * v, h + 0.89 * cos(j * 4)];
      rod([x, y, h * 0.55], P, 0.12, "514334", 0, 6, 0.055);
      for (let l = 0; l < 3; l++) foliage(...P, w * 1.32, a + l * 2.1, w * (0.71 + 0.37 * cos(j) ** 2));
    }
  }
  for (let s of [-1, 1])
    landmark("lane" + s, 30 * s, 137, 0.16, 22, () => {
      for (let k of [-1, 1]) {
        for (let i = -2; i <= 2; i++) {
          let x = i * 5.43,
            y = k * 4.66;
          shadeTree(x, y, 5.4 + sin(i + k) * 0.54, 4.65);
          for (let q = 0; q < 9; q++) foliage(x - 2.4 + 0.6 * q, y + 0.46 * k, 0, 1.9, q * 2.37, 1.25);
        }
        for (let x of [-8.16, 8.16]) {
          box(x, k * 4.14, 2.04, 0.54, 0.52, 4.06, "273334");
          box(x, k * 4.14, 3.51, 0.553, 0.533, 0.96, "f7e8b8", 5 - 1);
          for (let i = 0; i < 4; i++) box(x, k * 4.14, 3.04 + 0.313 * i, 0.58, 0.56, 0.045, "303c3e");
        }
      }
    });
  landmark(
    "pavilion",
    235,
    341,
    11.1,
    27,
    () => {
      box(0, 0, -0.35, 14.8, 14.8, 0.74, "aa9d8c", 2);
      for (let i of [-1, 1]) {
        for (let j of [-1, 1]) {
          box(i * 5, j * 5, 3.38, 0.744, 0.744, 6.76, "f2ecdc");
          box(i * 5, j * 5, 0.51, 0.98, 0.98, 1.02, "968b7b");
          box(i * 5, j * 5, 5.92, 1.41, 1.39, 0.58, "efe9d8");
          box(i * 5, j * 5, 6.31, 2.01, 1.99, 0.31, "fff7ec");
        }
        box(i * 5, 0, 6.48, 0.78, 13.5, 0.87, "ede7cf");
        box(0, i * 5, 6.48, 13.5, 0.78, 0.87, "ede7cf");
      }
      box(0, -5.575, 6.07, 4.58, 0.16, 1.474, "251d19");
      panel("plaquette", 0, -5.67, 6.08, 4.31, 1.27, -2, 5);
      box(0, 0, 7.01, 15.7, 15.7, 0.27, "f9f4e9");
      for (let j = 0; j < 4; j++) {
        let s = sin((PI * j) / 2),
          c = cos((PI * j) / 2);
        const v = (q, t) => [
          q * (7.86 - 7.78 * t) * c + s * 7.86 * (1 - t),
          q * (7.86 - 7.78 * t) * s - c * 7.86 * (1 - t),
          7.13 + 2.22 * t,
        ];
        quad(v(-1, 0), v(1, 0), v(1, 1), v(-1, 1), "304e6b");
        for (let i = -31; i <= 31; i++) rod(v(i / 32, 0), v(i / 32, 1), 0.087, "547598", 0, 6, 0.022);
        rod(v(1, 0), v(1, 1), 0.189, "e4e0ce");
      }
      shadeTree(-10, -3, 7.7, 6);
      for (let j = -2; j <= 2; j++) {
        shadeTree(5.6 * j, 9.4, 4.5 + 0.683 * cos(j), 5.25);
        for (let k = 0; k < 5; k++) foliage(5.6 * j + sin(k * 2.4), 8.6, -1.36, 6.4, k * 1.735, 7.1);
      }
      for (let i = 0; i < 106; i++) {
        let x = 10 + 3.94 * sin(i * 2.4),
          y = -7 + 4.6 * cos(i * 2.4),
          h = 10.5 - 2.6 * sin(i * 0.74),
          end = -3 + 5 * cos(i * 1.57);
        const v = (j) => [
          x + 0.56 * sin(j * 0.54 + i),
          y + 0.44 * cos(j * 0.62 + i),
          h + ((end - h) * j) / 17,
        ];
        for (let j = 0; j < 17; j++) {
          const a = v(j),
            b = v(j + 1);
          rod(a, b, 0.028, "738333", 0, 4);
          for (let k of [-1, 1])
            quad(
              a,
              plus(a, [k * 0.16, 0.22, -0.21]),
              plus(a, [k * 0.24, 0.26, -0.93]),
              plus(a, [k * 0.06, 0.12, -0.37]),
              ["759538", "9cb445", "526f2c"][(i + j) % 3],
            );
        }
      }
    },
    -PI / 4,
  );
  // West link and the open northwest terrace connect at the washroom landing.
  for (const school of schools.filter(sharesXinminPlan))
    for (let f = 0; f < 5; f++)
    landmark("link" + schools.indexOf(school) + "-" + f, 130 * school[1], school[2], base + floorH * f, 31, () => {
      const reflect = () => {
        if (school[1] > 0) for (let i = 0; i < verts.length; i += 9) verts[i] *= -1;
      };
      const plaster = "fffef7",
        floor = "b2b5b5";
      function slab(x, y, w, d) {
        box(x, y, -0.136, w, d, 0.28, floor, 17);
        box(x, y, -0.307, w, d, 0.06, plaster);
      }
      function rail(x, y, l, vertical) {
        const at = (t, z) => [x + (vertical ? 0 : t), y + (vertical ? t : 0), z];
        box(x, y, 0.55, vertical ? 0.34 : l, vertical ? l : 0.34, 1.11, "f4f5f2", 18);
        rod(at(-l / 2, 1.52), at(l / 2, 1.52), 0.067, "9daab4", 23, 14);
        let n = Math.ceil(l / 1.57);
        for (let j = 0; j <= n; j++)
          rod(at(l * (j / n - 0.5), 1.09), at(l * (j / n - 0.5), 1.52), 0.036, "9daab4", 23);
      }
      slab(0, 0, 5.57, 33.26);
      for (let s of [-1, 1]) {
        if (f) rail(s * 2.59, 0, 33.25, true);
        for (let j = -2; j <= 2; j++) if (f < 4) box(s * 2.53, j * 8, 2.48, 0.59, 0.59, 5.04, plaster);
        if (f < 4) rod([0, s * 7.45, 4.82], [0, s * 7.45, 4.91], 0.32, "fffce1", 4, 12);
        slab(1.98, s * 18.36, 9.61, 4.76);
        if (f) rail(4.69, s * 15.99, 4.24, false);
        if (f < 4 || s < 0) box(-2.57, s * 18.86, 2.45, 0.39, 5.46, 4.97, plaster);
        if (s < 0 || f < 4) box(-0.67, s * 20.65, 2.46, 4.31, 0.33, 5.04, plaster);
      }
      if (f !== 4) return reflect();
      slab(-6.75, 18.36, 7.87, 4.76);
      slab(-4.71, 27.41, 11.51, 13.39);
      rail(-10.38, 25.03, 17.93, true);
      rail(-4.72, 33.91, 11.52, false);
      rail(-6.62, 16.17, 7.83, false);
      rail(1.02, 33.21, 1.46, true);
      for (let x of [-10.36, -4.72, 1.02]) box(x, 33.91, 1.02, 0.55, 0.55, 2.07, "efeee9", 18);
      // Washbasins face the broad passage. Openings flank the counter.
      const washStart = verts.length;
      box(-5.73, 22.59, 4.61, 9.75, 4.15, 0.32, plaster);
      box(-5.73, 24.58, 2.22, 9.62, 0.25, 4.5, plaster);
      for (let x of [-10.38, -0.995, -5.73]) box(x, 22.62, 2.22, 0.23, 3.86, 4.5, plaster);
      box(-5.73, 20.86, 2.24, 5.22, 0.27, 4.49, plaster);
      box(-5.73, 20.86, 3.96, 9.52, 0.32, 1.05, plaster);
      for (let s of [-1, 1]) {
        const x = -5.73 + s * 3.59;
        box(x, 22.64, 1.59, 1.99, 0.157, 3.19, "aec9c7");
        panel(s < 0 ? "men" : "women", x, 20.681, 3.897, 1.57, 0.619, 2 * school[1], 5);
        box(x, 20.72, 2.95, 1.99, 0.31, 0.088, "52676e");
        box(x, 20.79, 3.17, 2, 0.19, 0.53, "fbfaf3");
      }
      box(-5.73, 20.677, 2.43, 4.98, 0.092, 1.54, "a8c3ce", 6);
      box(-5.73, 20.27, 0.647, 4.99, 0.67, 1.276, "c8d7d6", 18);
      box(-5.73, 20.17, 1.247, 5.16, 1.04, 0.147, "eeeee6");
      for (let j = -2; j <= 2; j++) {
        let x = -5.73 + j;
        rod([x, 20.128, 1.317], [x, 20.128, 1.432], 0.323, "ffffff", 0, 20, 0.402);
        rod([x, 20.128, 1.433], [x, 20.128, 1.44], 0.344, "afbfbe", 0, 20);
        rod([x, 20.128, 1.441], [x, 20.128, 1.45], 0.045, "657681", 6);
        rod([x, 20.54, 1.29], [x, 20.54, 1.754], 0.039, "8595a1", 6);
        rod([x, 20.54, 1.74], [x, 20.22, 1.74], 0.039, "8595a1", 6);
        rod([x, 20.22, 1.74], [x, 20.22, 1.657], 0.038, "8595a1", 6);
      }
      for (let i = washStart; i < verts.length; i += 9) verts[i] += 2.03;
      box(-4.33, 18.27, 4.61, 12.56, 4.68, 0.3, plaster);
      for (let x of [-8, -3, 1]) rod([x, 18.27, 4.361], [x, 18.27, 4.48], 0.33, "fff9dd", 4, 12);
      reflect();
    });
  const used = new Set();
  uv.contact = [0, 0, 1, 1];
  function portrait(id, x, y, z, h = 1) {
    if (used.has(id)) throw Error("duplicate " + id);
    used.add(id);
    if (id < 45) {
      modelHead(id, x, y, z, h);
      return;
    }
    const [u, v, U, V] = uv["portrait" + id],
      start = verts.length / 9,
      rx = h * (0.193 + 0.009 * cos(3.4 * id)),
      rz = h * (0.271 + 0.011 * sin(id)),
      nx = 24,
      ny = 24;
    for (let j = 0; j <= ny; j++) {
      const t = j / ny,
        rr =
          t < 0.23
            ? Math.sqrt(0.004 + 1 - ((0.23 - t) / 0.23) ** 2)
            : t < 0.64
              ? 1
              : Math.sqrt(0.005 + 1 - ((t - 0.64) / 0.36) ** 2);
      for (let i = 0; i <= nx; i++) {
        let q = sin((i / nx - 0.5) * PI),
          nose = 0.036 * Math.exp(-q * q * 44 - (t - 0.645) ** 2 * 122);
        verts.push(
          x + q * rx * rr,
          y - h * (0.191 * rr * Math.pow(max(0, 1 - q * q), 0.34) + nose),
          z + rz * (1 - 2 * t),
          1,
          1,
          1,
          21,
          u + (U - u) * (0.5 + 0.498 * q),
          v + (V - v) * t,
        );
        if (i && j) {
          const k = start + j * (nx + 1) + i;
          indices.push(k - nx - 2, k - 1, k, k - nx - 2, k, k - nx - 1);
        }
      }
    }
    const hair = id % 3 ? "211e22" : "292426";
    for (let j = 0; j < 14; j++) {
      const at = (i, q) => {
        let a = (i * PI) / 14;
        return [x + rx * 0.994 * cos(a) * sin(q), y + 0.196 * h * sin(a) * sin(q), z + rz * cos(q)];
      };
      for (let m = 0; m < 12; m++)
        quad(
          at(j, (m * PI) / 12),
          at(j + 1, (m * PI) / 12),
          at(j + 1, ((m + 1) * PI) / 12),
          at(j, ((m + 1) * PI) / 12),
          m < 9 ? hair : "bb8e76",
        );
    }
    for (let s of [-1, 1])
      rod([x + s * rx, y, z - 0.08], [x + s * rx, y, z + 0.018], 0.032 * h, "c99174", 0, 7, 0.04 * h);
    if ([0, 13, 14, 20, 21, 22, 34, 35, 36].includes(id))
      for (let s of [-1, 1]) {
        for (let q = 0; q < 4; q++)
          rod(
            [
              x + s * (rx + 0.042 * sin(q)),
              y + 0.071 - 0.031 * q,
              z - ([13, 21].includes(id) ? 0.65 : 0.34),
            ],
            [x + s * rx * 0.85, y + 0.038, z + 0.14],
            0.044,
            hair,
            0,
            7,
            0.08,
          );
      }
    if (id === 39 || id === 41)
      for (let k = -6; k <= 6; k++) {
        let a = [x + k * 0.029, y - 0.071, z + 0.226 - 0.003 * k * k],
          b = plus(a, [0.019, -0.081, -0.029]);
        rod(a, b, 0.036, hair);
        rod(b, plus(b, [-0.027, -0.021, -0.057 + 0.025 * cos(k * 2)]), 0.035, hair, 0, 7, 0.009);
      }
  }
  for (let i of [0, 40, 41, 42, 43, 44, 45, 46]) group("face" + i, () => portrait(i, 0, 0, 0));
  const navy = "202539",
    skyBlue = "22c2ea",
    blackT = "22222a",
    milk = "f4f2ee";
  function person(id, x, y, style, pose = "", h = 1) {
    const seated = pose.includes("sit"),
      kneel = pose.includes("knee"),
      kit = style === "team",
      blue = style === skyBlue;
    const flesh = ["cf9e82", "dbae92", "d39e81", "e5b59c"][id % 4],
      pants = id === 13 ? "c0bdb6" : id === 21 ? "8c9195" : navy;
    const top = kit ? milk : style,
      arm = kit ? navy : style;
    const hip = kneel ? 0.583 : seated ? 0.818 : 1.186 * h,
      sh = hip + 0.728 * h,
      headZ = sh + 0.376 * h,
      broad = 0.277 + 0.022 * sin(id * 4.34);
    function stem(a, b, r, c, t = r) {
      rod(a, b, r, c, 0, 9, t);
    }
    function torso(z, r, d, Z, R, D, c) {
      const at = (i, f) => {
        const a = (PI * 2 * i) / 18;
        return [x + cos(a) * (f ? R : r), y + sin(a) * (f ? D : d), f ? Z : z];
      };
      for (let i = 0; i < 18; i++)
        quad(at(i, 0), at(i + 1, 0), at(i + 1, 1), at(i, 1), c, id === 39 ? 24 : 0);
    }
    torso(hip - 0.13, 0.267, 0.167, hip + 0.26, 0.265, 0.173, blue ? navy : top);
    torso(hip + 0.26, 0.265, 0.173, sh, broad, 0.192, top);
    torso(sh, broad, 0.192, sh + 0.08, 0.119, 0.108, top);
    stem([x, y, sh + 0.01], [x, y, headZ - 0.116], 0.109, flesh);
    stem([x, y, sh + 0.063], [x, y, sh + 0.104], 0.137, kit ? navy : milk);
    portrait(id, x, y - 0.034, headZ, h);
    if (kit) panel("shirts", x, y - 0.197, sh - 0.261, 0.433, 0.109, -2, 5);
    if (blue || id === 34 || id === 15 || id === 35) {
      for (let s of [-1, 1])
        stem([x + s * 0.17, y - 0.111, sh + 0.054], [x + s * 0.045, y - 0.197, sh - 0.21], 0.057, top);
      stem([x, y - 0.189, sh - 0.127], [x, y - 0.173, hip - 0.05], 0.012, blue ? navy : milk);
      if (blue)
        stem([x + 0.145, y - 0.165, sh - 0.213], [x + 0.145, y - 0.182, sh - 0.213], 0.049, "c5e0e8");
    }
    if (id === 1) {
      box(x, y, headZ + 0.26, 0.619, 0.592, 0.05, "992130", 0, 0.24);
      stem([x, y, headZ + 0.166], [x, y, headZ + 0.25], 0.222, "bc2029");
      stem([x + 0.25, y, headZ + 0.273], [x + 0.245, y - 0.04, headZ - 0.052], 0.009, "efce59");
    }
    if (id === 4 || id === 16)
      stem([x, y - 0.18, sh + 0.038], [x, y - 0.18, hip + 0.1], 0.032, "95887e", 0.065);
    for (let s of [-1, 1]) {
      const foot = [x + s * 0.173, y - (seated ? 0.426 : kneel && s === 1 ? 0.536 : 0), 0.124],
        knee = [
          x + s * 0.195,
          y - (seated ? 0.49 : kneel ? 0.487 : 0.029),
          kneel && s < 0 ? 0.159 : seated ? 0.697 : kneel ? 0.591 : 0.634 * h,
        ];
      if (kneel && s < 0) foot[1] = y + 0.082;
      stem([x + s * 0.139, y, hip], knee, 0.157, pants, 0.134);
      stem(knee, foot, 0.13, pants, 0.095);
      box(foot[0], foot[1] - 0.079, 0.12, 0.213, 0.415, 0.183, id === 2 ? "e9bdc0" : milk);
      box(foot[0], foot[1] - 0.076, 0.045, 0.221, 0.424, 0.064, "aca59c");
      if (kit || seated)
        stem(plus(knee, [s * 0.124, 0, 0]), plus(foot, [s * 0.092, 0, 0]), 0.013, "dcdede");
      const A = [x + s * broad * 0.87, y, sh - 0.015];
      let B = [x + s * 0.348, y - 0.071, sh - 0.42],
        C = [x + s * 0.335, y - 0.183, hip - 0.087];
      if (seated || kneel) C = [x + s * 0.149, y - 0.478, hip + 0.071];
      if (pose.includes("peace") && s === 1) {
        B = [x + 0.41, y - 0.17, sh - 0.243];
        C = [x + 0.413, y - 0.362, sh + 0.127];
      }
      if (pose.includes("raise") && s < 0) {
        B = [x - 0.46, y - 0.12, sh + 0.27];
        C = [x - 0.571, y - 0.156, sh + 0.666];
      }
      if (pose.includes("fold")) C = [x - s * 0.14, y - 0.283, sh - 0.365 + s * 0.086];
      if (id === 16) C = [x + s * 0.116, y - 0.39, hip + 0.315];
      if (id === 39) C = [x + s * 0.075, y - 0.472, hip + 0.258];
      stem(A, B, 0.132, arm, 0.096);
      stem(plus(A, [0, 0, 0.07]), plus(A, [s * 0.028, 0, -0.106]), 0.083, arm, 0.136);
      stem(B, C, 0.096, kit || [9, 24, 39].includes(id) ? flesh : blue ? navy : top, 0.072);
      stem(C, plus(C, [0, -0.042, 0.099]), 0.072, flesh, 0.071);
      if (pose.includes("peace") && s === 1)
        for (let q of [-1, 1])
          stem(
            plus(C, [q * 0.031, -0.031, 0.08]),
            plus(C, [q * 0.08, -0.051, 0.214]),
            0.021,
            flesh,
            0.016,
          );
      if (id === 39) {
        stem(
          [x + s * 0.122, y - 0.146, sh + 0.088],
          [x + s * 0.089, y - 0.208, sh - 0.061],
          0.008,
          "322c29",
        );
        stem([x + s * 0.089, y - 0.208, sh - 0.061], [x, y - 0.218, sh - 0.196], 0.008, "322c29");
        stem([x, y - 0.214, sh - 0.199], [x, y - 0.212, sh - 0.302], 0.013, "828389");
        stem([x, y - 0.212, sh - 0.231], [x + 0.058 * s, y - 0.212, sh - 0.255], 0.012, "797d83");
        stem([x, y - 0.212, sh - 0.284], [x + 0.021 * s, y - 0.212, sh - 0.296], 0.007, "797d83");
        if (s > 0) stem([x + 0.176, y - 0.349, 1.129], [x + 0.176, y - 0.389, 1.174], 0.074, "1c2027");
      }
    }
    if (id === 39) {
      box(x, y - 0.314, 0.938, 0.682, 0.365, 0.136, "ad2535");
      box(x, y - 0.32, 1.025, 0.563, 0.301, 0.087, "252126");
      box(x, y - 0.551, 1.17, 0.245, 0.144, 0.052, "292d38", 0, 0.057);
    }
    if (id === 16) {
      stem([x, y - 0.34, hip + 0.21], [x, y - 0.39, sh], 0.113, "878761", 0.286);
      for (let i = 0; i < 13; i++)
        stem(
          [x + 0.19 * sin(i * 4), y - 0.37 + 0.13 * cos(i * 4), sh - 0.061],
          [x + 0.216 * sin(i * 4), y - 0.42 + 0.14 * cos(i * 4), sh + 0.047 + 0.064 * sin(i)],
          0.078,
          i % 2 ? "f6bf33" : "fff6dc",
        );
    }
    if (id === 11 || id === 36) box(x, y - 0.317, hip + 0.112, 0.527, 0.316, 0.145, "1cb9db", 0, -0.16);
    if (id === 34 || id === 35) box(x, y - 0.51, hip + 0.109, 0.179, 0.213, 0.044, "31373b", 0, 0.2);
    quad(
      [x - 0.5, y - 0.58, 0.028],
      [x + 0.5, y - 0.58, 0.028],
      [x + 0.5, y + 0.5, 0.028],
      [x - 0.5, y + 0.5, 0.028],
      "433934",
      22,
      "contact",
    );
  }
  landmark("castTrack", -238, 155, 0.17, 6, () => {
    for (let i = 1; i <= 9; i++)
      person(
        i,
        (i - 5) * 0.814,
        i === 6 ? 0.57 : 0,
        i === 4 ? "aaa7a2" : i === 9 ? skyBlue : "team",
        i === 1 ? "raise" : i === 2 ? "fold" : i === 8 ? "peace" : "",
        i === 6 ? 1.16 : 1 + 0.036 * sin(i),
      );
    person(10, -0.51, -0.91, "team", "knee");
    person(11, 0.51, -0.91, "team", "knee");
    person(12, 2.14, -0.94, "b8dd32", "", 0.637);
  });
  landmark("castReunion", 12, -24, 0.19, 6, () => {
    [blackT, navy, "eee5d7", "464547", "242330", navy, "242731"].forEach((t, k) =>
      person(13 + k, (k - 3) * 0.85, 0, t, k === 2 ? "peace" : "", 0.98 + 0.048 * cos(k)),
    );
    for (let i = 0; i < 3; i++)
      person(20 + i, (i - 1) * 0.92, -0.91, [blackT, "b8b6b2", navy][i], i ? "knee" : "knee peace");
  });
  landmark(
    "castPlaza",
    -54,
    75,
    0.19,
    7,
    () => {
      for (let k = -2; k <= 2; k++) box(0, k * 0.119, 0.607, 6.25, 0.111, 0.103, "83654c", 1);
      for (let x of [-2.64, 0, 2.64]) box(x, 0, 0.28, 0.39, 0.622, 0.56, "949895");
      [skyBlue, milk, blackT, skyBlue, "e6c441", skyBlue, "525d53", blackT, navy].forEach((t, k) =>
        person(
          23 + k,
          (k - 4) * 0.814,
          0.86,
          t,
          [2, 5, 6].includes(k) ? "peace" : "",
          1 + 0.077 * cos(k * 3),
        ),
      );
      [blackT, blackT, "5cdae2", "e96799", blackT, milk, "719dc7"].forEach((t, k) =>
        person(32 + k, (k - 3) * 0.849, 0, t, "sit", 0.94 + 0.046 * cos(k)),
      );
      shadeTree(0, 1.89, 4.55, 3.22);
      for (let k = 0; k < 185; k++) {
        let a = [
          3.27 * sin(k * 2.42),
          1.96 + 0.62 * cos(k),
          3.94 + 0.854 * cos(k * 7.6) + 0.6 * cos(k * 9),
        ];
        rod(a, plus(a, [0, 0, 0.11]), 0.113, k % 3 ? "eeaaca" : "ffd9df", 0, 6, 0.05);
      }
    },
    PI / 2,
  );
  landmark(
    "castJia",
    223,
    2.2,
    11.965,
    4,
    () => {
      for (let i = -3; i <= 3; i++) {
        box(i * 0.932, 0.035, 0.724, 0.861, 0.6, 0.105, "13767b");
        box(i * 0.932, 0.35, 1.06, 0.867, 0.096, 0.793, "11656a");
        box(i * 0.932, 0.27, 1.15, 0.75, 0.134, 0.54, i % 2 ? "308ec4" : "195fa6");
      }
      person(39, 0, 0, "dedfdf", "sit");
    },
    PI,
  );
  if (used.size !== 47) throw Error("缺少彩蛋角色");
  group("lectureOne", () => lectern("one"));
  group("names", () => {
    classOne.forEach((p, i) => {
      if (!p.seat) return;
      const [r, c] = p.desk,
        x = rows[r],
        y = columns[c];
      box(x - 0.35, y, 1.042, 0.023, 0.391, 0.147, "246462");
      panel("name" + i, x - 0.364, y, 1.042, 0.372, 0.133, -1);
      box(x + 0.155, y, 1.139, 0.296, 0.409, 0.017, "fcf8e8");
      for (let k = 0; k < 6; k++) box(x + 0.055 + 0.039 * k, y, 1.149, 0.003, 0.357, 0.002, "a1b9c1");
      box(x + 0.137, y, 1.15, 0.271, 0.005, 0.003, "a1b9c1");
    });
  });
  for (const w of wings) {
    const west = sharesXinminPlan(schools[w.building]) && w.dir === -1;
    const L = west ? 61 : 73;
    landmark("roof" + w.name + w.dir, w.side * (67.85 + L / 2), w.y + 1.6 * w.dir, 26.57, 46, () => {
      const e = L * 0.5,
        d = 10.34;
      box(0, 0, 0.12, L, 2 * d, 0.39, "f5f4ee");
      box(0, 0, 0.376, L + 0.25, 2 * d + 0.25, 0.138, "989da3");
      for (let s of [-1, 1]) {
        quad([-e, d * s, 0.45], [e, d * s, 0.45], [e - 9, 0, 3.23], [-e + 9, 0, 3.23], "2c4965");
        quad(
          [s * e, -d, 0.45],
          [s * e, d, 0.45],
          [s * (e - 9), 0, 3.23],
          [s * (e - 9), 0, 3.23],
          "29445b",
        );
        for (let j of [-1, 1]) rod([s * e, j * d, 0.45], [s * (e - 9), 0, 3.23], 0.126, "8f9ca4");
        for (let i = 1; i < 110; i++) {
          let t = (2 * i) / 110 - 1;
          rod([e * t, s * d, 0.45], [(e - 9) * t, 0, 3.23], 0.062, "415d7a", 0, 4);
        }
      }
      rod([-e + 9, 0, 3.28], [e - 9, 0, 3.28], 0.154, "8796a3");
    });
  }
  for (let w of wings)
    for (let f = 0; f < 5; f++) {
      group("sign" + w.building + "_" + w.dir + "_" + f, () => {
        for (let c = 0; c < bays(f); c++) {
          let x = (c - (bays(f) - 1) / 2) * w.side * w.dir * span(f);
          for (let i of [-6.84, 6.84]) {
            box(x + (i * w.flip * span(f)) / 16.8, 7.177, 3.717, 1.35, 0.087, 0.65, "d9d7c4", 6);
            panel(
              inOurWing(w, c, f) ? "oneSign" : "no" + numberAt(w, c, f),
              x + (i * w.flip * span(f)) / 16.8,
              7.229,
              3.717,
              1.29,
              0.589,
              2,
            );
          }
        }
        const k = w.side * w.dir,
          x = 28.02 * k;
        stairSign("cornerTitle", x, 7.109, 4.27, 2.47, 0.791, 2);
        stairSign("floor" + f, x + 1.87 * k, 7.111, 4.26, 1.031, 0.702, 2);
        // Direction markers on corridor beams remain visible when approaching parallel to the wall.
        for (const sign of [-1, 1]) {
          const u = k * (sign < 0 ? -24.97 : 24.85),
            normal = sign < 0 ? k : -k;
          box(u, 8.968, 4.35, 0.158, 3.76, 1.023, "e1e1d6");
          stairSign(
            sign < 0 ? "toCross" : "cornerTitle",
            u + normal * 0.132,
            8.909,
            4.298,
            2.77,
            0.867,
            normal,
          );
          if (sign > 0 && w === ourRoom.w && f === 4)
            stairSign("toClassOne", u - normal * 0.132, 8.909, 4.298, 2.77, 0.867, -normal);
          else stairSign("floor" + f, u - normal * 0.132, 8.94, 4.25, 1.1, 0.687, -normal);
        }
        for (let j of [-1, 1]) {
          box(25.2 * j, 10.427, 2.958, 0.74, 0.103, 0.599, "d8ccb4");
          panel("floor" + f, 25.2 * j, 10.366, 2.958, 0.674, 0.489, -2);
        }
        for (let h of [-1, 1]) {
          const a = x + h * 1.362 * k;
          const label = h < 0 ? (f === 4 ? null : "higher") : f === 0 ? null : "lower";
          if (label) {
            box(a, 2.894, 4.41, 2.46, 0.188, 0.81, "d4d8ce");
            stairSign(label, a, 3.071, 4.38, 2.19, 0.719, 2);
          }
        }
        if (f !== 4) stairSign("mid" + f, x, -5.68, 4.011, 1.628, 0.774, 2);
        if (w.side === -1) stairSign("bridgeWay", x + 1.45 * k, 10.287, 3.81, 2.28, 0.746, -2);
      });
    }
  group("stairs", stairs);
  group("stairs2", () => {
    stairs(-1);
    for (let i = 0; i < verts.length; i += 9) verts[i] *= -1;
  });
  group("gym", gym);
  for (const b of [-1, 1]) group("cross" + b, () => crossingHall(b > 0, true));
  group("crossPlain", () => crossingHall(true));
  group("hallTables", () => hallFurniture(1));
  group("entranceTables", () => hallFurniture(0));
  group("hallGlass", hallGlass);
  const locations = {};
  for (let n of [
    "E",
    "F",
    "R",
    "U",
    "zoom",
    "nearZ",
    "metricScale",
    "twilight",
    "atlas",
    "zone",
    "offset",
    "spanX",
    "basis",
  ])
    locations[n] = gl.getUniformLocation(inside, n);
  const place = (x, y, z, s, zone) => {
    gl.uniform4f(locations.offset, x, y, z, s);
    gl.uniform1i(locations.zone, zone);
  };
  function render(name) {
    let [v, n] = groups.get(name);
    gl.bindVertexArray(v);
    gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, 0);
  }

  const paintFaces = () => {
    if (!faces.length) return;
    gl.useProgram(inside);
    for (let [id, x, y, z, dir, tilt, s] of faces) {
      const c = cos(dir),
        t = sin(dir),
        a = cos(tilt),
        b = sin(tilt),
        r = s / state.campusScale;
      gl.uniformMatrix3fv(locations.basis, false, [
        -r * c,
        r * t,
        0,
        -r * t * a,
        -r * c * a,
        s * b,
        r * t * b,
        r * c * b,
        s * a,
      ]);
      place(x, y, z, 1, 4);
      render("face" + id);
    }
    gl.bindVertexArray(null);
  };
  function drawRooms(seen, time, glass = false) {
    gl.useProgram(inside);
    for (let [a, b] of [
      ["E", state.eye],
      ["F", F()],
      ["U", U()],
      ["R", R()],
    ])
      gl.uniform3fv(locations[a], b);
    const k = halfHeight(state.fov);
    gl.uniform2f(locations.zoom, (k * cv.width) / cv.height, k);
    gl.uniform1i(locations.atlas, 3);
    gl.uniform1f(locations.metricScale, state.campusScale);
    gl.uniform1f(locations.nearZ, nearPlane());
    gl.uniform1f(locations.twilight, +state.evening);
    gl.uniformMatrix3fv(locations.basis, false, [1, 0, 0, 0, 1, 0, 0, 0, 1]);
    gl.uniform1f(locations.spanX, 1);
    if (glass) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      for (const [, side, cy] of schools)
        if (seen(side * 66, cy, 13, 23, false)) {
          place(side * 66, cy, base, -side, 1);
          render("hallGlass");
        }
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
      return;
    }

    if (seen(136, 298, .6, 9, false) && hypot(state.eye[0]-136,state.eye[1]-298,state.eye[2])<65) {
      drawLakeLife(time, (name,x,y,z,angle) => {
        const c=cos(angle), s=sin(angle);
        gl.uniformMatrix3fv(locations.basis, false, [c,s,0,-s,c,0,0,0,1]);
        place(x,y,z,1,4);
        render(name);
      });
      gl.uniformMatrix3fv(locations.basis, false, [1,0,0,0,1,0,0,0,1]);
    }
    for (const [name, x, y, z, r] of landmarks) {
      if (!state.showPupils && name.startsWith("cast")) continue;
      if (
        !seen(x, y, z + 2, r, false) ||
        hypot(state.eye[0] - x, state.eye[1] - y, state.eye[2] - z) >
          (name.startsWith("roof") || name === "pavilion" || name === "northPlaque" || name.startsWith("link")
            ? 1200
            : name.startsWith("cast")
              ? 53
              : 126)
      )
        continue;
      place(x, y, z, 1, 4);
      render(name);
    }
    for (const {x, y, z, w, f, face} of endRooms) {
      if (!seen(x, y, z+2.4, 12, false)) continue;
      const d = hypot(x-state.eye[0], y-state.eye[1], z+2.4-state.eye[2]);
      gl.uniform1f(locations.spanX, endRoom.scale);
      place(x, y, z, w.dir, 0);
      render(d > 52 ? "far1" : "endClass");
      if (d < 36 && abs(state.eye[2]-z-2.4) < 8) {
        render("cloth1");
        place(x, y, z, face, 0);
        render("lecture" + f%3);
        if (d < 25) render("endSeats");
      }
    }
    for (const room of rooms) {
      const { x, y, z, w, f, c } = room;
      if (!seen(x, y, z + 2.45, 12, false)) continue;
      const dx = abs(x - state.eye[0]),
        dy = abs(y - state.eye[1]),
        dz = abs(z + 2.42 - state.eye[2]),
        d = hypot(dx, dy, dz);
      const slot = Math.sign(c - (bays(f) - 1) / 2) * w.dir * w.side;
      gl.uniform1f(locations.spanX, span(f) / 16.8);
      if (d > 50 || (dz > 11 && dy < 8)) {
        place(x, y, z, w.dir, 3);
        render("far" + w.flip);
        continue;
      }
      place(x, y, z, w.dir, 0);
      render("wall" + w.flip + "_" + slot);
      if (d < 34 && dz < 8.5) {
        if (f === 4 && c === 1) continue;
        render("cloth" + (slot + 1));
        if (f === 0) {
          render("office");
          render("officeWindow" + w.flip);
          continue;
        }
        const lesson = room === mainRoom ? 0 : (c + 2 * f + 2 + w.building + (w.dir < 0 ? 1 : 0)) % 3;
        render(room === ourRoom ? "lectureOne" : "lecture" + lesson);
        if (room === ourRoom && !state.groupShot) render("names");
        if (!state.groupShot && d < 26 && (dx < 11.9 || dy > 6.25) && dz < (dy < 6.35 ? 2.64 : 6.41))
          render("seat" + lesson);
      }
    }
    gl.uniform1f(locations.spanX, 1);
    for (let w of wings) {
      if (!seen(w.side * 99, w.y + w.dir * 6, 13, 36, false)) continue;
      place(126.01 * w.side, w.y, base, w.dir, 1);
      render(w.side * w.dir === 1 ? "stairs" : "stairs2");
      for (let f = 0; f < 5; f++) {
        if (
          abs(state.eye[2] - base - 5.28 * f) > 13 ||
          abs(state.eye[1] - w.y) > 56 ||
          abs(state.eye[0] - 98 * w.side) > 74
        )
          continue;
        place(98 * w.side, w.y, base + 5.28 * f, w.dir, 1);
        render("sign" + w.building + "_" + w.dir + "_" + f);
      }
    }
    schools.forEach(([, side, cy], i) => {
      if (seen(side * 66, cy, 13.4, 27, false)) {
        place(side * 66, cy, base, -side, 1);
        render(sharesXinminPlan(schools[i]) ? "cross" + side : "crossPlain");
        for (let j = 0; j < 5; j++) {
          const z = base + floorH * j;
          if (
            abs(state.eye[2] - z - 2.4) < 9 &&
            hypot(state.eye[0] - side * 63, state.eye[1] - cy) < 46 &&
            seen(side * 63, cy, z + 2.4, 10, false)
          ) {
            place(side * 66, cy, z, -side, 1);
            render(j ? "hallTables" : "entranceTables");
          }
        }
      }
    });
    if (
      seen(219, 33, 14, 56, false) &&
      hypot(state.eye[0] - 219, state.eye[1] - 33, state.eye[2]) < 160
    ) {
      place(219, 33, 5.74, 1, 2);
      render("gym");
    }
    gl.bindVertexArray(null);
  }
  return { drawRooms, paintFaces };
}

export { makeInteriors };
