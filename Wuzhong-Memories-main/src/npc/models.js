import actorVertSource from "../render/shaders/actorVert.glsl?raw";
import actorFragSource from "../render/shaders/actorFrag.glsl?raw";
import { gl, cv } from "../core/dom.js";
import { abs, max, min, PI, cos, sin, clamp, plus, norm, hypot, atan2, dot } from "../core/math";
import { classOne, staff } from "./roster.js";
import { state } from "../core/state";
import { wingAt } from "../world/layout";
import { gymIn } from "../physics/floors";
import { faces, pupils } from "./crowd.js";
import { F, R, U, metric } from "../core/camera";
import { halfHeight } from "../core/projection";

function makeActors({ B, I, program, common, buf, attr, nearPlane }) {
  // Instances share small lathed meshes. Transform axes are length-scaled in the actor's own frame.
  const actorProgram = program(common + actorVertSource, common + actorFragSource);
  const meshes = [],
    stride = 18,
    capacity = 13500;
  function createGeometry(verts, ind, limit = capacity) {
    const va = gl.createVertexArray();
    gl.bindVertexArray(va);
    buf(new Float32Array(verts));
    attr(0, 3, 24);
    attr(1, 3, 24, 12);
    buf(new Uint16Array(ind), I);
    const buffer = gl.createBuffer();
    gl.bindBuffer(B, buffer);
    gl.bufferData(B, limit * stride * 4, gl.DYNAMIC_DRAW);
    for (let i = 2; i <= 7; i++) {
      attr(i, 3, stride * 4, (i - 2) * 12);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.bindVertexArray(null);
    const m = { va, buffer, n: ind.length, data: new Float32Array(stride * limit), count: 0 };
    meshes.push(m);
    return m;
  }
  function lathe(profile, n = 10, square = 1) {
    let verts = [],
      ind = [];
    const p = (x) => Math.sign(x) * Math.pow(abs(x), square);
    for (let k = 0; k < profile.length; k++) {
      const [z, r] = profile[k],
        a = profile[max(0, k - 1)],
        b = profile[min(k + 1, profile.length - 1)];
      const h = b[0] - a[0],
        dr = a[1] - b[1];
      for (let j = 0; j < n; j++) {
        let angle = ((j + 0.5) * PI * 2) / n,
          x = p(cos(angle)),
          y = p(sin(angle));
        verts.push(
          x * r,
          y * r,
          z,
          Math.sign(x) * abs(x) ** (2 / square - 1) * h,
          Math.sign(y) * abs(y) ** (2 / square - 1) * h,
          dr,
        );
        if (k) {
          const u = (k - 1) * n + j,
            v = (k - 1) * n + ((j + 1) % n);
          ind.push(u, v, u + n, v, v + n, u + n);
        }
      }
    }
    return createGeometry(verts, ind);
  }
  function sphere(n, m) {
    return lathe(
      Array.from({ length: m + 1 }, (_, i) => [-cos((PI * i) / m), sin((PI * i) / m)]),
      n,
    );
  }
  const ball = sphere(12, 8),
    small = sphere(8, 5),
    rough = sphere(6, 4);
  // The facial relief and the hairline use a shared, head-local coordinate system.
  const smooth = sphere(24, 16);
  const tuft = lathe(
    [
      [-1, 0.055],
      [-0.65, 0.34],
      [0.09, 0.91],
      [0.47, 0.99],
      [0.8, 0.751],
      [1, 0.14],
    ],
    10,
  );
  const profile = [
    [-1, 0.115],
    [-0.977, 0.302],
    [-0.91, 0.491],
    [-0.803, 0.641],
    [-0.66, 0.77],
    [-0.465, 0.89],
    [-0.314, 0.953],
    [-0.17, 0.983],
    [0.045, 1],
    [0.25, 0.977],
    [0.51, 0.927],
    [0.725, 0.803],
    [0.86, 0.627],
    [0.952, 0.37],
    [1, 0],
  ];
  const fineFace = lathe(profile, 48, 0.86);
  function faceRadius(z) {
    let i = 1;
    while (i < profile.length - 1 && profile[i][0] < z) i++;
    const [a, r] = profile[i - 1],
      [b, s] = profile[i];
    return r + (s - r) * clamp((z - a) / (b - a), 0, 1);
  }
  function skinDepth(x, z) {
    const m = faceRadius(z),
      n = 2 / 0.86;
    return 0.004 + 0.186 * max(0.00001, m ** n - abs(x / 0.198) ** n) ** (1 / n);
  }
  function makeCap(style) {
    const verts = [],
      ind = [],
      n = 96,
      h = 24;
    const buzz = style === "crop",
      messy = style === "messy",
      part = style === "part" || style === "wave",
      fluff = style === "wave" || style === "raised";
    // Sweep the part towards the temples. Ridges vary with the azimuth of each lock.
    function at(i, k) {
      const a = (i / n) * PI * 2,
        v = k / h,
        x = sin(a),
        y = cos(a),
        front = clamp(y, 0, 1);
      const w = part ? 0.087 : style === "side" ? 0.56 : 0;
      const crest = Math.exp(-26 * (x - w) ** 2) * front;
      const rim =
        (buzz ? 0.473 : messy ? 0.353 : part ? 0.452 : style === "side" ? 0.454 : 0.503) +
        (part ? 0.136 * crest : 0) +
        (style === "side" ? 0.19 * x + 0.073 * crest : 0) +
        (style === "raised" ? 0.086 * x : 0) -
        0.022 * sin(5 * a + 0.6) -
        (messy ? 0.099 * sin(12 * a + 0.3) + 0.05 * cos(19 * a) : 0);
      const edge = clamp(
        y > 0 ? -0.03 + (rim + 0.03) * min(1, front * 1.76) : -0.026 + 0.615 * y,
        -0.68,
        0.75,
      );
      const z = edge + (1 - edge) * sin(v * PI * 0.5);
      const sweep = part
        ? 0.63 * Math.tanh((x - w) * 5)
        : style === "side"
          ? -0.87
          : messy
            ? 0.21 * sin(9 * a)
            : -0.32;
      const phi = a + sweep * sin((v * PI) / 1.58);
      const waves = 0.62 * sin(25 * phi) + 0.24 * sin(57 * phi) + 0.27 * sin(16 * phi + 0.7);
      const relief = (buzz ? 0.009 : messy ? 0.052 : 0.018) * waves;
      const split = part ? -0.088 * crest : style === "side" ? -0.034 * crest : 0;
      const bulk = buzz ? 0.043 : style === "part" ? 0.093 : fluff ? 0.147 : messy ? 0.16 : 0.103;
      const r =
        (1 + max(part ? 0.071 : 0.031, bulk + relief + split)) *
        (1 + 0.052 * sin(PI * v)) *
        (k === 0 ? 0.921 : 1) *
        faceRadius(z);
      const sp = (t) => Math.sign(t) * abs(t) ** 0.86;
      const lift = buzz ? 0.022 : fluff ? 0.067 : messy ? 0.06 : part ? 0.054 : 0.043;
      const sweepLift = part
        ? (0.036 * sin(PI * clamp(abs(x - w) * 1.03, 0, 1)) + 0.003 * crest) * sin(v * PI) * front
        : 0;
      return [
        0.198 * r * sp(x) + 0.014 * sin(v * PI) * sweep,
        0.004 + 0.186 * r * sp(y),
        sweepLift + 0.25 * z + lift * v + sin(v * PI) * (0.007 + relief * 0.34 + split * 0.069),
      ];
    }
    for (let k = 0; k <= h; k++)
      for (let i = 0; i < n; i++) {
        const p = at(i, k),
          u = plus(at(i + 0.47, k), at(i - 0.47, k), -1),
          v = plus(at(i, min(k + 0.35, h)), at(i, max(k - 0.35, 0)), -1);
        const N =
          k === h
            ? [0, 0, 1]
            : norm([v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]]);
        verts.push(...p, ...N);
        if (k) {
          const a = (k - 1) * n + i,
            b = (k - 1) * n + ((i + 1) % n);
          ind.push(a, b, a + n, b, b + n, a + n);
        }
      }
    return createGeometry(verts, ind, 16);
  }
  const hairCaps = new Map(classOne.map(({ look }) => [look.style, makeCap(look.style)]));
  const face = lathe(
    [
      [-1, 0.16],
      [-0.94, 0.49],
      [-0.71, 0.784],
      [-0.31, 0.956],
      [0.18, 1],
      [0.59, 0.917],
      [0.85, 0.674],
      [1, 0],
    ],
    16,
    0.88,
  );
  const limb = lathe(
    [
      [-1, 0],
      [-0.959, 0.67],
      [-0.81, 0.79],
      [-0.21, 0.91],
      [0.61, 1],
      [0.866, 0.941],
      [1, 0.2],
    ],
    9,
  );
  const torso = lathe(
    [
      [-1, 0],
      [-0.985, 0.9],
      [-0.83, 0.98],
      [-0.4, 0.944],
      [0.46, 1],
      [0.74, 0.978],
      [0.915, 0.803],
      [1, 0.386],
    ],
    12,
    0.72,
  );
  const block = lathe(
    [
      [-1, 0],
      [-0.99, 0.94],
      [-0.9, 1],
      [0.9, 1],
      [0.99, 0.94],
      [1, 0],
    ],
    12,
    0.21,
  );
  const shadowShape = createGeometry(
    [-1, -1, 0, 0, 0, 1, 1, -1, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1, -1, 1, 0, 0, 0, 1],
    [0, 1, 2, 0, 2, 3],
  );
  const colors = new Map();
  function color(name) {
    if (!colors.has(name)) {
      let v = parseInt(name, 16);
      colors.set(name, [(v >> 16) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255]);
    }
    return colors.get(name);
  }
  let home, sc, co, si, brightness, daylight;
  function put(m, x, y, z, X, Y, Z, c, kind = 0, factor = 1) {
    if (m.count * stride >= m.data.length) return;
    const v = m.data;
    let i = m.count++ * stride;
    v[i++] = home[0] + ((co * x + si * y) * sc) / state.campusScale;
    v[i++] = home[1] + ((co * y - si * x) * sc) / state.campusScale;
    v[i++] = home[2] + z * sc;
    for (let q of [X, Y, Z]) {
      v[i++] = (co * q[0] + si * q[1]) * sc;
      v[i++] = (co * q[1] - si * q[0]) * sc;
      v[i++] = q[2] * sc;
    }
    const col = color(c);
    v[i++] = col[0];
    v[i++] = col[1];
    v[i++] = col[2];
    v[i++] = kind;
    v[i++] = daylight;
    v[i++] = factor * brightness;
  }
  function shape(m, x, y, z, rx, ry, rz, c, k = 0, f = 1) {
    put(m, x, y, z, [rx, 0, 0], [0, ry, 0], [0, 0, rz], c, k, f);
  }
  function link(m, a, b, r, c, depth = 1) {
    const z = plus(b, a, -1).map((v) => v * 0.5),
      len = hypot(...z);
    if (len < 0.001) return;
    const h = hypot(z[0], z[2]),
      u = h < 0.00001 ? [r, 0, 0] : [(z[2] * r) / h, 0, (-z[0] * r) / h];
    const v = [
      ((z[1] * u[2]) / len) * depth,
      ((z[2] * u[0] - z[0] * u[2]) / len) * depth,
      ((-z[1] * u[0]) / len) * depth,
    ];
    put(m, a[0] + z[0], a[1] + z[1], a[2] + z[2], u, v, z, c);
  }
  function drawClassmate(p, teacher, d) {
    const look = p.look,
      portrait = p.portrait === true;
    const role = teacher ? staff.indexOf(p) : -1,
      t = state.timeNPC,
      seed = p.phase ?? (role + 1) * 0.92;
    const walking = !!p.walking,
      seat = p.seat,
      run = p.run,
      pose = p.pose,
      notes = pose === "notes",
      q = p.stride || 0;
    const bob = sin(1.9 * t + seed),
      beat = sin(t * 0.92 + seed * 2),
      sway = walking ? cos(q) : 0,
      front = teacher && d < 7 && !portrait;
    const up = walking ? (run ? 0.083 : 0.039) * abs(sin(q)) : 0.008 * bob;
    const mid = d < 18 || teacher,
      near = d < 10.75 || (teacher && d < 17),
      hi = d < 6.6;
    const orb = near ? ball : mid ? small : rough;
    const shirt = look
        ? look.fabric
        : teacher
          ? p.hue
          : ["229dce", "239dcc", "2aabd7", "219bc9"][p.id % 4],
      ink = look ? look.pants || "223044" : teacher ? "283544" : "143459",
      white = "eeeede";
    const skin = look
        ? look.skin
        : ["e3ac85", "d89f78", "efc29c", "e8b68c"][p.skin ?? (staff.indexOf(p) + 2) % 4],
      hair = look ? look.hair : ["201c20", "272325", "211e21", "302422", "242329"][p.hair];
    const female = p.hair === 2 || p.hair === 3 || p.hair === 4;
    const facing = front ? atan2(state.eye[0] - p.pos[0], state.eye[1] - p.pos[1]) : p.dir;
    if (p.angle === undefined) p.angle = p.dir;
    if (!p.lookUntil || p.lookUntil <= t)
      p.angle +=
        atan2(sin(facing - p.angle), cos(facing - p.angle)) *
        clamp((t - (p.lastPose ?? t)) * (front ? 5 : 8), 0, 1);
    p.lastPose = t;
    home = p.pos;
    co = cos(p.angle);
    si = sin(p.angle);
    sc = portrait ? p.height : teacher ? (female ? 0.977 : 1.015) : seat ? 0.995 : p.height;
    daylight = !seat && !wingAt(home[0], home[1]) && !gymIn(home[0], home[1]) ? 1 : 0;
    if (look) daylight = -1;
    brightness = 1;
    const hip = seat ? 0.858 : 1.211 + up;
    const lean = notes ? 0.145 : seat ? 0.065 + 0.016 * beat : walking ? (run ? 0.142 : 0.041) : 0.011;
    const lift = seat ? (p.height - 1) * 0.93 - (notes ? 0.053 : 0) + 0.007 * bob : 0;
    const sh = hip + 0.758 + lift,
      neck = sh + 0.106,
      hy = lean * 1.39 + (notes ? 0.045 : 0.006),
      hz = sh + (look ? 0.402 : 0.331);
    const sx = female ? 0.244 : 0.266;
    const under = seat ? 0.012 : 0.029;
    shape(
      shadowShape,
      0,
      0.025,
      under,
      0.805,
      seat ? 0.73 : 0.49,
      0.01,
      "000000",
      2,
      seat ? 0.255 : 0.32,
    );
    if (!seat) shape(shadowShape, 0, 0.012, under + 0.003, 0.469, 0.285, 0.01, "000000", 2, 0.27);
    brightness = 0.84;
    shape(orb, 0, 0, hip, 0.221, 0.142, 0.119, ink);
    for (const side of [-1, 1]) {
      const ph = sway * side,
        kick = walking ? max(0, sin(q) * side) : 0;
      const ankle = seat
        ? [side * 0.174, 0.535, 0.097]
        : [side * 0.159, (run ? 0.538 : 0.381) * ph, 0.104 + (run ? 0.376 : 0.171) * kick];
      const knee = seat
        ? [side * 0.167, 0.484, 0.758]
        : [
            side * 0.157,
            ph * (run ? 0.37 : 0.205) + 0.058 + (run ? 0.317 : 0.19) * kick,
            0.645 + up * 0.51 + 0.119 * kick,
          ];
      const base = [side * 0.132, 0.0, hip];
      link(
        limb,
        plus(knee, plus(knee, base, -1), 0.13),
        plus(base, plus(base, knee, -1), 0.086),
        seat ? 0.116 : 0.132,
        ink,
        0.97,
      );
      link(
        limb,
        plus(ankle, plus(ankle, knee, -1), 0.056),
        plus(knee, plus(knee, ankle, -1), 0.14),
        0.112,
        ink,
        0.96,
      );
      if (mid) {
        shape(orb, ...knee, 0.104, 0.103, 0.104, ink);
        const [x, y, z] = ankle;
        shape(orb, x, y + 0.065, z - 0.021, 0.121, 0.208, 0.086, teacher ? "302c2d" : white);
        shape(orb, x, y + 0.069, z - 0.067, 0.126, 0.213, 0.036, teacher ? "141823" : "a8b9c3");
        if (!teacher) {
          const a = plus(ankle, [side * 0.09, 0, 0.062]),
            b = plus(knee, [side * 0.111, 0, 0]);
          link(limb, a, b, 0.013, "60bbdb");
          link(limb, b, plus(base, [side * 0.126, 0, 0]), 0.015, "60bbdb");
        }
      }
    }
    brightness = 0.99;
    if (look) {
      const type = look.outfit,
        dark = type === "jacket",
        open = type === "denim",
        suit = dark || open;
      const fabric = look.fabric,
        edge = open ? "759ab5" : dark ? "51505a" : "c4d0db";
      link(torso, [0, -0.012, hip - 0.024], [0, lean, sh + 0.105], sx + 0.024, fabric, 0.666);
      shape(orb, 0, lean, neck - 0.005, 0.104, 0.096, 0.157, skin);
      if (mid) {
        if (suit) {
          shape(
            block,
            0,
            lean + 0.16,
            sh - 0.218,
            open ? 0.127 : 0.085,
            0.048,
            0.28,
            open ? "f5f1e7" : "12151f",
          );
          for (let s of [-1, 1]) {
            link(
              block,
              [s * 0.077, 0.188 + lean * 0.48, hip + 0.079],
              [s * 0.132, lean + 0.174, sh + 0.019],
              0.048,
              fabric,
              0.86,
            );
            link(
              limb,
              [s * 0.044, 0.233 + lean * 0.42, hip + 0.115],
              [s * 0.101, lean + 0.215, sh + 0.038],
              0.007,
              edge,
            );
            link(
              limb,
              [s * 0.156, lean + 0.117, sh + 0.125],
              [s * 0.106, lean + 0.207, sh - 0.101],
              0.059,
              fabric,
              0.64,
            );
            link(
              limb,
              [s * 0.269, lean + 0.068, sh + 0.006],
              [s * 0.148, lean + 0.123, sh + 0.037],
              0.01,
              edge,
            );
          }
          if (dark) {
            shape(torso, 0, lean, sh + 0.12, 0.135, 0.139, 0.102, "121521");
            shape(torso, 0, lean, sh + 0.173, 0.142, 0.139, 0.033, "1b1f2c");
            shape(block, 0, lean + 0.2, sh - 0.175, 0.013, 0.019, 0.066, "888077");
          } else {
            link(
              block,
              [-0.207, lean + 0.192, sh + 0.1],
              [0.235, 0.238 + lean * 0.45, hip + 0.084],
              0.051,
              "182033",
              0.54,
            );
            link(
              block,
              [-0.125, lean + 0.221, sh - 0.024],
              [-0.072, lean + 0.228, sh - 0.119],
              0.053,
              "343d4b",
              0.28,
            );
          }
        } else if (type === "sport") {
          shape(torso, 0, lean, sh + 0.08, 0.156, 0.145, 0.038, "dfdfd7");
        } else {
          const varsity = type === "varsity";
          shape(torso, 0, lean, sh + 0.073, 0.173, 0.143, 0.058, varsity ? "2c3e59" : "edf1f7");
          for (let s of [-1, 1]) {
            if (varsity) {
              link(
                limb,
                [s * 0.014, lean + 0.187, sh - 0.075],
                [s * 0.14, lean + 0.117, sh + 0.101],
                0.049,
                "283452",
                0.57,
              );
              link(
                limb,
                [s * 0.014, lean + 0.213, sh - 0.075],
                [s * 0.14, lean + 0.142, sh + 0.096],
                0.021,
                "fffdf3",
                0.7,
              );
            } else {
              link(
                block,
                [s * 0.133, lean + 0.143, sh + 0.11],
                [s * 0.065, lean + 0.21, sh - 0.079],
                0.058,
                "f2f5f8",
                0.41,
              );
              link(
                limb,
                [s * 0.052, lean + 0.189, sh + 0.051],
                [0, lean + 0.202, sh - 0.088],
                0.023,
                type === "polo" ? "233858" : "b2c0cb",
                0.81,
              );
            }
          }
          link(
            limb,
            [0, 0.189 + lean * 0.1, hip + 0.034],
            [0, lean + 0.197, sh - 0.073],
            0.012,
            edge,
            0.53,
          );
          for (let i = 0; i < (teacher ? 5 : 2); i++)
            shape(
              small,
              0,
              lean * (1 - 0.153 * i) + 0.205,
              sh - 0.133 - i * 0.13,
              0.013,
              0.01,
              0.013,
              "fdfdf6",
            );
          if (teacher) {
            shape(block, -0.155, lean + 0.172, sh - 0.237, 0.078, 0.025, 0.099, "dbe3f0");
            shape(block, -0.155, lean + 0.196, sh - 0.145, 0.079, 0.009, 0.009, "f3f5ff");
            for (let s of [-1, 1])
              shape(block, -0.155 + s * 0.077, lean + 0.196, sh - 0.239, 0.004, 0.005, 0.089, "c6cfdf");
          }
        }
      }
    } else {
      link(
        torso,
        [0, -0.009, hip - (seat ? 0.04 : 0.087)],
        [0, lean, sh + 0.088],
        sx + 0.018,
        teacher ? shirt : ink,
        0.654,
      );
      if (!teacher) {
        link(torso, [0, lean * 0.365, hip + 0.309], [0, lean, sh + 0.099], sx + 0.036, shirt, 0.694);
        shape(
          orb,
          0,
          lean - 0.159,
          sh - 0.044,
          0.193,
          0.115,
          0.138,
          p.id % 5 === 0 ? "d2e1e2" : "2186b1",
        );
        if (mid) shape(block, 0, lean * 0.44 - 0.19, hip + 0.336, 0.207, 0.012, 0.013, "d7edf0");
        if (near) shape(block, -0.117, lean + 0.184, sh - 0.085, 0.04, 0.021, 0.044, white);
      }
      shape(orb, 0, lean, neck - 0.018, 0.106, 0.104, 0.157, skin);
      shape(orb, 0, lean, sh + 0.057, 0.179, 0.144, 0.076, teacher ? white : shirt);
      if (mid) {
        const shirtfront = teacher ? "f6f0df" : "e0f3ed";
        for (let k of [-1, 1]) {
          link(
            limb,
            [0, lean + 0.178, sh - 0.122],
            [k * 0.121, lean + 0.086, sh + 0.081],
            teacher ? 0.041 : 0.022,
            shirtfront,
            0.66,
          );
          if (teacher)
            link(
              limb,
              [k * 0.024, lean + 0.179, sh - 0.268],
              [k * 0.122, lean + 0.125, sh + 0.054],
              0.012,
              "ab483f",
            );
        }
        if (teacher) {
          shape(block, 0, lean + 0.189, sh - 0.348, 0.088, 0.012, 0.114, "ebeddf");
          shape(block, 0, lean + 0.204, sh - 0.28, 0.082, 0.007, 0.02, "237277");
          shape(block, 0, lean + 0.206, sh - 0.341, 0.043, 0.008, 0.027, "adbcba");
          shape(block, 0, lean + 0.207, sh - 0.41, 0.068, 0.007, 0.009, "485d69");
          if (role === 1 || role === 3) {
            link(
              limb,
              [0, lean + 0.199, sh - 0.306],
              [0, lean + 0.175, sh + 0.009],
              0.035,
              role === 1 ? "832f38" : "3d6e97",
              0.5,
            );
            for (let j of [0, 1, 2])
              shape(small, 0, lean + 0.184, hip + 0.095 + 0.097 * j, 0.014, 0.013, 0.014, "c2b493");
          }
        } else link(limb, [0, 0.183, hip + 0.085], [0, lean + 0.203, sh - 0.11], 0.008, "d8eeed");
      }
      if (p.bag && !seat) {
        shape(block, 0, lean - 0.246, sh - 0.288, 0.244, 0.136, 0.36, p.id % 2 ? "344560" : "655140");
        if (mid) {
          shape(block, 0, lean - 0.363, sh - 0.371, 0.194, 0.041, 0.149, "475667");
          for (let k of [-1, 1])
            link(
              limb,
              [k * 0.186, lean + 0.105, sh - 0.46],
              [k * 0.187, lean + 0.116, sh + 0.08],
              0.05,
              "2f4055",
            );
        }
      }
    }
    const gesture = (0.5 + 0.5 * sin(t * 1.54 + seed)) ** 2;
    for (let side of [-1, 1]) {
      const s = side,
        shoulder = [s * sx, lean, sh - 0.007],
        swing = walking ? sway * s * (run ? 0.353 : 0.254) : 0;
      let elbow = [s * (sx + 0.038), lean - swing, sh - 0.416 + abs(swing) * 0.31],
        hand = [s * (sx + 0.043), lean + 0.077 - 1.6 * swing, sh - 0.813 + abs(swing) * 0.64];
      if (seat) {
        elbow = [s * 0.31, 0.237, 1.278 + lift * 0.3];
        hand = [s * 0.178, 0.552 + (s === 1 ? 0.043 * sin(t * 3.6 + seed) : 0), 1.212];
        if (s === 1 && pose === "ask") {
          elbow = [0.39, 0.21, 1.909 + 0.065 * beat];
          hand = [0.347 + 0.05 * bob, 0.201, 2.353 + 0.069 * beat];
        } else if (!look && s === -1 && p.id % 7 === 3) {
          elbow = [-0.314, 0.38, 1.251];
          hand = [-0.172, hy + 0.09, hz - 0.127];
        }
        if (look && s === -1 && state.talking?.a === p) {
          elbow = [-0.322, 0.199, 1.343];
          hand = [-0.38 + 0.051 * beat, 0.4, 1.69 + 0.028 * bob];
        }
      } else if (portrait || (look && teacher)) {
        if (p.group && look.outfit === "denim" && s === -1) {
          elbow = [-0.356, 0.107, sh - 0.398];
          hand = [-0.107, 0.279, sh - 0.174];
        } else if (p.group && look.style === "brushed" && s === 1) {
          elbow = [0.376, 0.083, sh - 0.346];
          hand = [0.429, 0.258, sh + 0.05];
          for (let j of [-1, 1])
            link(
              limb,
              plus(hand, [0.023 * j, 0, 0.042]),
              plus(hand, [0.067 * j, 0, 0.184]),
              0.022,
              skin,
            );
        } else if (p.group && look.style === "raised") {
          elbow = [s * 0.322, 0.024, sh - 0.393];
          hand = [s * 0.162, -0.2, sh - 0.659];
        } else if (p.group && look.outfit === "jacket") {
          elbow = [s * 0.353, 0.037, sh - 0.398];
          hand = [s * 0.188, 0.166, sh - 0.702];
        } else if (!portrait && s === 1) {
          const high = (state.talking?.a === p ? 0.75 : 0.24) + 0.33 * gesture;
          elbow = [0.355, 0.047, sh - 0.37];
          hand = [0.38 + 0.045 * beat, 0.411, sh - 0.67 + 0.76 * high];
        } else if (!portrait) {
          elbow = [-0.32, 0.116, sh - 0.372];
          hand = [-0.193, 0.341, sh - 0.49];
          shape(block, -0.145, 0.28, sh - 0.435, 0.207, 0.039, 0.245, "215052");
          shape(block, -0.145, 0.3, sh - 0.435, 0.201, 0.035, 0.235, "eeeadd");
          shape(block, -0.145, 0.333, sh - 0.435, 0.207, 0.009, 0.245, "22605e");
          shape(block, -0.145, 0.344, sh - 0.319, 0.124, 0.006, 0.04, "f0dca9");
          for (let j = 0; j < 2; j++)
            shape(block, -0.145, 0.352, sh - 0.312 - 0.016 * j, 0.078, 0.004, 0.003, "876a41");
        }
      } else if (teacher) {
        if (s === -1) {
          if (role === 4) {
            elbow = [-0.477, 0.011, sh - 0.382];
            hand = [-0.479, 0.315, sh - 0.578];
            let center = [-0.41, 0.283, sh - 0.444];
            shape(ball, ...center, 0.194, 0.194, 0.194, "d67934");
            for (let axis = 0; axis < 3; axis++) {
              function arc(i) {
                let a = (i * PI) / 12,
                  x = cos(a) * 0.193,
                  y = sin(a) * 0.193;
                return plus(center, axis === 0 ? [x, y, 0] : axis === 1 ? [x, 0, y] : [0, x, y]);
              }
              for (let j = 0; j < 24; j++) link(limb, arc(j), arc(j + 1), 0.007, "542d1e");
            }
          } else if (role === 1 || role === 3) {
            elbow = [-0.351, 0.035, sh - 0.403];
            hand = [-0.337, 0.165, sh - 0.789];
            shape(
              block,
              -0.315,
              0.187,
              sh - 0.849,
              0.036,
              0.201,
              0.252,
              role === 1 ? "81333a" : "354758",
            );
            shape(block, -0.314, 0.193, sh - 0.849, 0.028, 0.199, 0.233, "e6e5d5");
          } else {
            elbow = [-0.341, 0.106, sh - 0.425];
            hand = [-0.182, 0.36, sh - 0.365];
            shape(block, -0.147, 0.304, sh - 0.248, 0.178, 0.043, 0.212, "814534");
            shape(
              block,
              -0.147,
              0.321,
              sh - 0.242,
              0.166,
              0.039,
              0.199,
              ["e5c485", "", "8e2e38", "", "", "264d6b", "275c50"][role],
            );
            shape(block, -0.147, 0.361, sh - 0.196, 0.109, 0.005, 0.041, "fff0ce");
            for (let j of [-1, 1])
              shape(block, -0.147, 0.369, sh - 0.196 + j * 0.011, 0.062, 0.005, 0.004, "8e6849");
          }
        } else {
          const raise =
            (state.talking?.a === p ? 0.97 : pose === "teach" ? 0.76 : pose === "talk" ? 0.53 : 0.15) +
            gesture * 0.45;
          elbow = [0.353 + raise * 0.102, 0.105 + 0.102 * raise, sh - 0.431 + 0.191 * raise];
          hand = [
            0.364 + 0.166 * raise + 0.036 * beat,
            0.289 + 0.134 * raise,
            sh - 0.698 + 0.846 * raise,
          ];
        }
      } else if (walking && run) hand = [s * 0.274, elbow[1] + 0.288, elbow[2] + 0.275];
      else if (p.pose === "standing" && s > 0) hand = [0.27, 0.38, sh - 0.48 + 0.26 * beat];
      const split = plus(hand, plus(elbow, hand, -1), 0.167);
      if (look) {
        const type = look.outfit,
          long = type === "denim" || type === "jacket",
          sleeve = look.sleeve || shirt;
        const upper = plus(shoulder, plus(shoulder, elbow, -1), 0.18),
          end = plus(elbow, plus(shoulder, elbow, -1), long ? -0.18 : 0.105);
        link(limb, end, upper, 0.12, sleeve, 1.04);
        const wrist = plus(hand, plus(elbow, hand, -1), 0.075);
        link(
          limb,
          split,
          plus(elbow, plus(elbow, hand, -1), 0.195),
          long ? 0.095 : 0.084,
          long ? sleeve : skin,
        );
        shape(orb, ...elbow, 0.09, 0.096, 0.092, long ? sleeve : skin);
        link(limb, wrist, plus(hand, plus(elbow, hand, -1), 0.35), 0.07, long ? shirt : skin);
        if (!long) {
          link(limb, elbow, plus(elbow, plus(shoulder, elbow, -1), 0.36), 0.091, skin);
          link(block, plus(end, [0, 0.003, -0.008]), plus(end, [0, -0.022, 0.056]), 0.1, sleeve, 0.99);
        } else
          link(
            limb,
            split,
            plus(hand, plus(elbow, hand, -1), 0.294),
            0.09,
            type === "denim" ? "244a72" : "161d2a",
          );
        if (type === "sport")
          for (const z of [-0.039, 0.028]) {
            link(
              limb,
              [s * 0.108, lean + z, sh + 0.083],
              [s * 0.291, lean + z, sh + 0.054],
              0.018,
              "182942",
            );
            link(
              limb,
              [s * 0.291, lean + z, sh + 0.054],
              [s * 0.364, lean + z, sh - 0.06],
              0.018,
              "182942",
            );
            link(limb, [s * 0.364, lean + z, sh - 0.06], plus(end, [s * 0.093, z, 0]), 0.015, "182942");
          }
      } else {
        link(
          limb,
          plus(elbow, plus(elbow, shoulder, -1), 0.165),
          plus(shoulder, plus(shoulder, elbow, -1), 0.15),
          0.111,
          shirt,
          1.02,
        );
        link(limb, split, plus(elbow, plus(elbow, hand, -1), 0.23), 0.095, teacher ? shirt : ink, 0.99);
        if (mid) {
          shape(orb, ...elbow, 0.092, 0.095, 0.094, teacher ? shirt : ink);
          link(
            limb,
            plus(hand, plus(elbow, hand, -1), 0.16),
            plus(hand, plus(elbow, hand, -1), 0.255),
            0.078,
            teacher ? white : shirt,
          );
          if (!teacher)
            link(
              limb,
              plus(elbow, [s * 0.094, 0, 0]),
              plus(shoulder, [s * 0.106, 0, 0.009]),
              0.016,
              "ccf2f4",
            );
        }
      }
      shape(orb, ...hand, 0.073, 0.078, teacher && s === 1 ? 0.114 : 0.092, skin);
      if (near)
        shape(small, hand[0] - s * 0.065, hand[1] + 0.025, hand[2] + 0.02, 0.036, 0.047, 0.059, skin);
      if (notes && s === 1 && near)
        link(limb, plus(hand, [0, -0.055, 0.138]), plus(hand, [0, 0.063, -0.054]), 0.012, "263d62");
      if (teacher && s === 1 && role === 0)
        link(limb, plus(hand, [-0.049, 0.02, 0]), plus(hand, [-0.107, 0.064, 0.177]), 0.022, "fff7e2");
      if (teacher && s === 1 && role === 6) {
        link(limb, hand, plus(hand, [0.02, 0.03, 0.313]), 0.011, "536630");
        for (const j of [-1, 1])
          link(
            ball,
            plus(hand, [0, 0.02, 0.152]),
            plus(hand, [j * 0.128, 0.047, 0.288 + 0.043 * j]),
            0.056,
            j > 0 ? "6e9d48" : "428045",
            0.32,
          );
      }
    }
    // A small independent head turn, blinking, and a forward tilt while writing.
    const relative =
      look && seat && !portrait ? atan2(state.eye[0] - p.pos[0], state.eye[1] - p.pos[1]) - p.dir : 0;
    const turn = atan2(sin(relative), cos(relative));
    const attentive = look && seat && !portrait && d < 7.6 && abs(turn) < 1.6;
    const weight = attentive ? clamp((7.6 - d) * 0.21, 0, 1) : 0;
    const rot = portrait
      ? look.turn || 0
      : look
        ? beat * 0.038 + clamp(turn, -0.74, 0.74) * weight
        : (teacher ? 0.137 : 0.099) * beat + (seat ? 0.074 * sin(t * 0.63 + seed) : 0);
    const tilt = look
      ? portrait
        ? look.dip || 0
        : (look.dip || 0) + 0.023 * bob - 0.18 * weight - (state.talking?.a === p ? 0.04 : 0)
      : (notes ? 0.388 : seat ? 0.075 : 0) + 0.045 * bob;
    const cs = cos(rot),
      sn = sin(rot),
      ct = cos(tilt),
      st = sin(tilt);

    function axis(x, y, z) {
      return [cs * x + sn * (ct * y + st * z), -sn * x + cs * (ct * y + st * z), -st * y + ct * z];
    }
    function headPart(m, x, y, z, w, d, h, c, k = 0) {
      const a = axis(x, y, z);
      put(m, a[0], a[1] + hy, a[2] + hz, axis(w, 0, 0), axis(0, d, 0), axis(0, 0, h), c, k);
    }
    if (look) {
      const { width: W, chin: C, frame, eye: openness, smile, grin, style } = look;
      const H = (m, x, y, z, w, d, h, c, k = 0) => headPart(m, x * W, y, z * C, w * W, d, h * C, c, k);
      const point = ([x, y, z]) => plus(axis(x * W, y, z * C), [0, hy, hz]);
      const draw = (a, b, r, c, depth = 1, m = block) => link(m, point(a), point(b), r, c, depth);
      const arc = (n, fn, r, c, depth = 1) => {
        let a = fn(0);
        for (let j = 1; j <= n; j++) {
          const b = fn(j / n);
          draw(plus(a, plus(a, b, -1), 0.07), plus(b, plus(b, a, -1), 0.07), r, c, depth);
          a = b;
        }
      };
      H(near ? fineFace : face, 0, 0.004, 0, 0.198, 0.186, 0.25, skin);
      if (mid) H(hairCaps.get(style), 0, 0, 0, 1, 1, 1, hair);
      else H(small, 0, -0.04, 0.11, 0.206, 0.198, 0.171, hair);
      for (const s of [-1, 1]) {
        H(orb, s * 0.191, 0.007, -0.035, 0.035, 0.031, 0.063, skin);
        if (near) H(orb, s * 0.199, 0.028, -0.038, 0.015, 0.012, 0.031, "bd795f");
        H(orb, s * 0.183, 0.017, 0.06, 0.023, 0.042, style === "crop" ? 0.05 : 0.078, hair);
      }
      if (!mid) return;
      if (style === "part" || style === "wave") {
        for (let s of [-1, 1]) {
          const dir = style === "part" ? 0.024 : -0.011;
          draw([s * 0.181, 0.116, 0.066], [s * 0.081 + dir, 0.148, 0.206], 0.054, hair, 0.67, tuft);
          draw([s * 0.205, 0.058, 0.031], [s * 0.114 + dir, 0.113, 0.215], 0.042, hair, 0.86, tuft);
        }
      }
      if (style === "messy" || style === "brushed") {
        for (let i = -6; i <= 6; i++) {
          const x = i * 0.027,
            side = x / 0.188,
            k = sin(3.41 * i + 0.8),
            loose = style === "messy";
          const start = [x * 0.81, 0.156 - 0.047 * abs(side), 0.182 - 0.024 * abs(side)];
          const end = [
            x + 0.026 * k,
            0.215 - 0.077 * side * side,
            (loose ? 0.081 : 0.129) + 0.016 * k - 0.034 * abs(side),
          ];
          draw(end, start, loose ? 0.023 : 0.014, i % 3 ? hair : "30292c", 0.71, tuft);
        }
        if (style === "messy")
          for (let i = -12; i <= 12; i++) {
            const s = i / 12,
              x = s * 0.194,
              z = 0.25 - 0.085 * s * s;
            const end = [
              x + 0.025 * sin(i * 1.739) + 0.022 * s,
              0.083 + 0.063 * cos(i * 5),
              z + 0.047 + 0.026 * cos(i * 7.3),
            ];
            draw(end, [x * 0.81, 0.102, z - 0.081], 0.028, i % 4 ? hair : "332d32", 0.82, tuft);
          }
      }
      if (!near) return;
      const wink = !portrait && sin(t * 1.91 + seed) > 0.998;
      const skinPoint = (x, z, off = 0.003) => [x, skinDepth(x, z / 0.25) + off, z];
      const brows = style === "crop" ? "533628" : "392c2b";
      for (const s of [-1, 1]) {
        const center = s * (look.stubble ? 0.074 : 0.077),
          z = look.stubble ? 0.001 : -0.003;
        const width = style === "crop" ? 0.044 : 0.041,
          h = 0.019 * openness;
        // Eyelids, iris and small glints.
        if (!wink) {
          H(smooth, center, 0.176, z, width, 0.012, h, "ffebd5");
          H(smooth, center, 0.184, z + 0.0005, 0.016, 0.008, h, "3b2822");
          H(ball, center, 0.191, z + 0.002, 0.0103, 0.005, h * 0.8, "1e1c22");
          H(small, center - 0.005, 0.196, z + 0.007, 0.0046, 0.0026, 0.0045, "fffdf1");
        }
        arc(
          8,
          (u) => {
            const x = center + (u - 0.5) * s * width * 2;
            return [
              x,
              0.192 - 0.018 * (u - 0.5) ** 2 - 0.004 * u,
              z + (wink ? 0.004 : h * 0.86) * sin(u * PI) + (u - 0.5) * 0.002,
            ];
          },
          0.0033,
          "4a2c28",
        );
        arc(
          6,
          (u) => {
            const x = center + s * (u - 0.48) * 0.103;
            return skinPoint(
              x,
              0.057 + sin(PI * u) * 0.009 + (u - 0.5) * (style === "part" ? -0.009 : 0.003),
              0.008,
            );
          },
          look.stubble ? 0.0052 : 0.0063,
          brows,
          0.85,
        );
        if (frame) {
          const metal = frame === "round" || frame === "wire",
            fine = metal || frame === "half";
          const rim = metal ? "796052" : frame === "half" ? "353035" : "1c1a21";
          const rx = frame === "black" ? 0.072 : frame === "round" ? 0.062 : 0.067;
          const rz =
            frame === "round" ? 0.057 : frame === "soft" ? 0.051 : frame === "black" ? 0.045 : 0.041;
          const e = frame === "round" ? 1 : frame === "soft" ? 0.74 : frame === "wire" ? 0.48 : 0.52;
          const thickness = metal
            ? 0.0028
            : frame === "half"
              ? 0.004
              : frame === "thick"
                ? 0.0076
                : 0.0057;
          const pow = (v) => Math.sign(v) * abs(v) ** e;
          function edge(u) {
            const a = PI * 2 * u,
              dx = pow(cos(a));
            return [
              s * (0.082 + dx * rx),
              0.211 - 0.012 * dx - 0.002 * dx * dx,
              -0.006 + rz * pow(sin(a)) + 0.006 * dx,
            ];
          }
          arc(14, (u) => edge(0.5 * u), thickness, rim);
          arc(
            14,
            (u) => edge(0.5 + u * 0.5),
            fine ? 0.0025 : thickness * 0.81,
            frame === "half" ? "887461" : rim,
          );
          draw([0, 0.223, 0.014], [s * 0.025, 0.222, 0.01], thickness, rim);
          draw([s * 0.147, 0.197, 0.016], [s * 0.198, 0.116, 0.021], thickness, rim);
          draw([s * 0.198, 0.121, 0.021], [s * 0.201, -0.001, 0.016], thickness, rim);
          H(small, s * 0.15, 0.2, 0.021, 0.004, 0.004, 0.0038, metal ? "f2d892" : "a7a3a0");
        }
      }
      // Low-relief bridge, tip and a curved smile following the cheeks.
      H(smooth, 0, 0.181, -0.028, 0.019, 0.023, 0.052, skin);
      H(smooth, 0, 0.195, -0.056, style === "crop" ? 0.032 : 0.025, 0.023, 0.02, skin);
      for (let s of [-1, 1]) H(ball, s * 0.019, 0.203, -0.067, 0.007, 0.005, 0.0036, "ae6e51");
      const speak = state.talking?.a === p && !portrait ? 0.004 * (1 + sin(t * 12)) : 0;
      const mw = 0.053 + smile * 0.02,
        depth = (grin ? 0.018 : 0.0038) + speak;
      for (let j = -22; j <= 22; j++) {
        const u = j / 22,
          x = mw * u,
          z = -0.126 + smile * 0.018 * u * u;
        const v = 1 - u * u;
        H(smooth, ...skinPoint(x, z, 0.003), 0.0065, 0.005, 0.0024 + depth * v, "854638");
        if (grin && v > 0.16)
          H(smooth, ...skinPoint(x, z + 0.004, 0.008), 0.0065, 0.0036, 0.0103 * v, "fff1d9");
      }
      if (look.stubble) {
        for (let i = 0; i < 68; i++) {
          const x = 0.095 * sin(i * 2.4),
            z = -0.166 - 0.046 * sin(i * 8.59) ** 2 + 0.045 * (x / 0.095) ** 2;
          H(small, ...skinPoint(x, z, 0.001), 0.002, 0.0018, 0.0022, "9f7660");
        }
        for (const s of [-1, 1])
          arc(7, (u) => skinPoint(s * (0.012 + 0.057 * u), -0.1 - 0.006 * u, 0.003), 0.0037, "925f47");
      }
      return;
    }
    headPart(near ? face : orb, 0, 0.004, 0, 0.197, 0.183, 0.249, skin, 1);
    headPart(orb, 0, -0.041, 0.092, 0.216, 0.193, 0.191, hair, 1);
    headPart(orb, 0, -0.133, 0.011, 0.194, 0.085, 0.192, hair);
    if (p.hair === 2 || p.hair === 4) {
      headPart(orb, 0, -0.222, 0.051, 0.11, 0.11, 0.124, hair);
      headPart(orb, 0, -0.284, -0.125, 0.094, 0.098, 0.243, hair, 1);
      headPart(orb, 0, -0.244, 0.044, 0.109, 0.043, 0.046, "874840");
    }
    if (female) for (let s of [-1, 1]) headPart(orb, s * 0.178, 0.019, 0.034, 0.048, 0.125, 0.169, hair);
    if (p.hair === 3 || p.hair === 4) {
      headPart(orb, 0, -0.142, -0.099, 0.215, 0.103, 0.225, hair);
      for (let j of [-1, 1]) headPart(orb, j * 0.183, -0.016, -0.065, 0.057, 0.132, 0.222, hair);
    }
    if (!mid) return;
    for (let j of [-1, 1]) {
      headPart(small, j * 0.188, 0.009, -0.027, 0.042, 0.036, 0.066, skin);
      headPart(orb, j * 0.173, 0.038, 0.111, 0.044, 0.095, 0.104, hair);
      headPart(orb, j * 0.119, 0.105, 0.169, 0.097, 0.068, 0.07, hair, 1);
    }
    if (p.hair !== 1) headPart(orb, -0.039, 0.128, 0.185, 0.136, 0.075, 0.071, hair, 1);
    if (p.hair === 1) headPart(orb, 0, 0.058, 0.206, 0.177, 0.119, 0.086, hair);
    if (!near) return;
    const blink = sin(t * 1.787 + seed) > 0.996;
    for (let k of [-1, 1]) {
      const x = k * 0.077;
      headPart(small, x, 0.174, 0.052, 0.053, 0.013, 0.012, hair);
      if (!blink) {
        headPart(small, x, 0.17, 0.004, 0.041, 0.013, 0.021, "f8e8d5");
        headPart(small, x, 0.181, 0.006, 0.017, 0.009, 0.02, "362824");
        if (hi) headPart(small, x - 0.005, 0.19, 0.014, 0.005, 0.003, 0.005, "fff9ec");
      } else headPart(small, x, 0.18, 0, 0.039, 0.009, 0.005, hair);
      if (p.glasses) {
        for (let j of [-1, 1]) {
          headPart(block, x, 0.201, 0.003 + j * 0.042, 0.064, 0.009, 0.006, "292d35");
          headPart(block, x + j * 0.062, 0.201, 0.003, 0.006, 0.008, 0.043, "292d35");
        }
        headPart(block, k * 0.012, 0.201, 0.017, 0.015, 0.01, 0.006, "303339");
        headPart(block, k * 0.161, 0.175, 0.026, 0.023, 0.029, 0.006, "333943");
        headPart(block, k * 0.184, 0.082, 0.026, 0.007, 0.082, 0.007, "292d35");
      }
    }
    headPart(small, 0, 0.183, -0.041, 0.023, 0.029, 0.036, skin);
    headPart(small, 0, 0.166, -0.113, 0.05, 0.009, 0.009, "984e44");
    for (let k of [-1, 1]) headPart(small, k * 0.044, 0.161, -0.107, 0.013, 0.008, 0.008, "8b493f");
  }
  // One continuous possession on the east half. Distances match the actual hoop mesh.
  function game(t) {
    const ease = (a, b) => {
      let u = clamp((t - a) / (b - a), 0, 1);
      return u * u * (3 - 2 * u);
    };
    const mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
    const drive = ease(0, 2.55) - ease(4.65, 7.7),
      release = ease(2.04, 2.74) - ease(3.02, 3.69);
    const jump = (t0, h) => h * max(0, 1 - ((t - t0) / 0.305) ** 2);
    const lift = jump(2.82, 0.68),
      blockJump = jump(2.96, 0.54);
    const kits = ["f3f4ee", "252947", "f2f0e9", "26272f", "dee5e6", "333740"];
    let bodies = [
      [9 + 6.75 * drive, 11.2 + 2.98 * drive, lift],
      [12.32 + 4.46 * drive, 12.12 + 2.72 * drive, blockJump],
      [19.26, 16.49, 0],
      [15.5, 18.32 + 0.49 * drive, 0],
      [12, 19.71, 0],
      [10.12 + 1.2 * drive, 16.48, 0],
    ];
    const charge = [15.75, 14.18],
      rim = [18.64, 15, 4.575];
    let ballAt;
    const arc = (a, b, start, duration, h) => {
      const u = clamp((t - start) / duration, 0, 1),
        q = mix(a, b, u);
      q[2] += 4 * h * u * (1 - u);
      return q;
    };
    const open = [9.48, 10.98, 1.37],
      catchPoint = [18.84, 16.02, 1.88],
      pass = [12.32, 19.25, 1.68];
    if (t < 2.77) {
      const [x, y] = bodies[0],
        b = Math.abs((t % 0.52) / 0.26 - 1);
      ballAt = mix(
        [x + 0.48, y - 0.22, 0.18 + 1.19 * b * (2 - b)],
        [x + 0.46, y + 0.1, 2.99 + lift],
        release,
      );
    } else if (t < 3.69) ballAt = arc([16.21, 14.28, 3.65], rim, 2.77, 0.92, 1.55);
    else if (t < 4.39) ballAt = arc(rim, catchPoint, 3.69, 0.7, 0.035);
    else if (t < 4.94) ballAt = catchPoint;
    else if (t < 5.91) ballAt = arc(catchPoint, pass, 4.94, 0.97, 0.74);
    else if (t < 6.9) ballAt = pass;
    else ballAt = arc(pass, open, 6.9, 1.1, 0.81);
    bodies.forEach(([x, y, z], i) => {
      const def = i === 1 ? ease(1.9, 2.72) - ease(3.13, 3.87) : 0;
      const angle =
        i === 0
          ? 1.295
          : i === 1
            ? -1.98
            : i === 2
              ? -2.37
              : i === 4
                ? 2.58
                : atan2(ballAt[0] - x, ballAt[1] - y);
      const step = (i < 2 || i === 5) && ((t > 0.1 && t < 2.45) || (t > 4.8 && t < 7.69));
      let arms = [
        [-0.4, 0.38, 1.34],
        [0.43, 0.36, 1.53],
      ];
      if (!i)
        arms = [
          mix([-0.56, 0.44, 1.6], [-0.14, 0.49, 2.86], release),
          mix([0.365, 0.44, clamp(ballAt[2] + 0.18, 1.11, 1.59)], [0.155, 0.48, 2.88], release),
        ];
      if (i === 1)
        arms = [
          [-0.53, 0.34, 2.12 + 0.65 * def],
          [0.63, 0.26, 2.27 + 0.54 * def],
        ];
      if (i === 2 || i === 4) {
        const q = i === 2 ? ease(3.64, 4.27) - ease(5, 5.47) : ease(5.26, 5.91) - ease(6.99, 7.29);
        arms = [-1, 1].map((s) => [
          s * (0.42 - 0.26 * q),
          0.28 + 0.38 * q,
          1.13 + q * (i === 2 ? 0.75 : 0.55),
        ]);
      }
      if (i === 5)
        arms = [
          [-0.9, 0.22, 2.1],
          [0.94, 0.26, 1.96],
        ];
      const p = {
        id: i,
        phase: i,
        kit: kits[i],
        skin: i % 4,
        hair: i % 2,
        walking: step,
        run: false,
        stride: t * 10 + i,
        height: 1,
        jump: z,
        crouch: i === 1 ? 0.21 * (1 - def) : i === 0 ? 0.14 * (1 - release) : 0,
        arms,
        dir: angle,
        pos: [219 + x, 33 + y, 5.74 + z],
      };
      drawPerson(p, false, hypot(state.eye[0] - 219 - x, state.eye[1] - 33 - y, state.eye[2] - 7));
    });
    home = [219 + ballAt[0], 33 + ballAt[1], 5.74 + ballAt[2]];
    sc = co = brightness = 1;
    si = daylight = 0;
    shape(ball, 0, 0, 0, 0.181, 0.181, 0.181, "bc5125", 1);
    shape(shadowShape, 0, 0, 0.021 - ballAt[2], 0.31, 0.27, 0.01, "000000", 2, 0.39);
    for (let j = 0; j < 3; j++) {
      const at = (k) => {
        let a = (2 * PI * k) / 24,
          b = t * 3 + (j * PI) / 3;
        return [0.181 * cos(a) * cos(b), 0.181 * cos(a) * sin(b), 0.181 * sin(a)];
      };
      for (let k = 0; k < 24; k++) link(limb, at(k), at(k + 1), 0.007, "321d17");
    }
  }

  function drawPerson(p, teacher, d) {
    const role = teacher ? staff.indexOf(p) : -1,
      t = state.timeNPC,
      seed = p.phase ?? (role + 1) * 0.92;
    const walking = !!p.walking,
      seat = p.seat,
      run = p.run,
      pose = p.pose,
      notes = pose === "notes",
      q = p.stride || 0;
    const bob = sin(1.9 * t + seed),
      beat = sin(t * 0.92 + seed * 2),
      sway = walking ? cos(q) : 0,
      front = teacher && d < 7;
    const up = walking ? (run ? 0.083 : 0.039) * abs(sin(q)) : 0.008 * bob;
    const mid = d < 18 || teacher,
      near = d < 10.75 || (teacher && d < 17),
      hi = d < 6.6;
    const orb = near ? ball : mid ? small : rough;
    const shirt = p.kit || (teacher ? p.hue : ["9ed6ec", "91cbe5", "b0dded", "9bd2e7"][p.id % 4]),
      ink = teacher ? "283544" : "192940",
      white = "eeeede";

    const skin = ["e3ac85", "d89f78", "efc29c", "e8b68c"][p.skin ?? (staff.indexOf(p) + 2) % 4],
      hair = ["201c20", "272325", "211e21", "302422", "242329"][p.hair];
    const female = p.hair === 2 || p.hair === 3 || p.hair === 4;
    const facing = front ? atan2(state.eye[0] - p.pos[0], state.eye[1] - p.pos[1]) : p.dir;
    if (p.angle === undefined) p.angle = p.dir;
    if (!p.lookUntil || p.lookUntil <= t)
      p.angle +=
        atan2(sin(facing - p.angle), cos(facing - p.angle)) *
        clamp((t - (p.lastPose ?? t)) * (front ? 5 : 8), 0, 1);
    p.lastPose = t;
    home = p.pos;
    co = cos(p.angle);
    si = sin(p.angle);
    sc = teacher ? (female ? 0.977 : 1.015) : seat ? 0.995 : p.height;
    daylight = !seat && !wingAt(home[0], home[1]) && !gymIn(home[0], home[1]) ? 1 : 0;
    brightness = 1;
    const hip = seat ? 0.858 : 1.211 + up - (p.crouch || 0);
    const lean = p.rail
      ? 0.375 + 0.018 * beat
      : notes
        ? 0.145
        : seat
          ? 0.065 + 0.016 * beat
          : walking
            ? run
              ? 0.142
              : 0.041
            : 0.011;
    const lift = p.rail ? -0.093 : seat ? (p.height - 1) * 0.93 - (notes ? 0.053 : 0) + 0.007 * bob : 0;
    const sh = hip + 0.758 + lift,
      neck = sh + 0.106,
      hy = lean * 1.39 + (notes ? 0.045 : 0.006),
      hz = sh + 0.331;
    const sx = female ? 0.244 : 0.266;
    const under = seat ? 0.012 : 0.029;
    shape(
      shadowShape,
      0,
      0.025,
      under - (p.jump || 0) / sc,
      0.805,
      seat ? 0.73 : 0.49,
      0.01,
      "000000",
      2,
      seat ? 0.255 : 0.32,
    );
    if (!seat)
      shape(
        shadowShape,
        0,
        0.012,
        under + 0.003 - (p.jump || 0) / sc,
        0.469,
        0.285,
        0.01,
        "000000",
        2,
        0.27,
      );
    brightness = 0.84;
    shape(orb, 0, 0, hip, 0.221, 0.142, 0.119, ink);
    for (const side of [-1, 1]) {
      const ph = sway * side,
        kick = walking ? max(0, sin(q) * side) : 0;
      const ankle = seat
        ? [side * 0.174, 0.535, 0.097]
        : [side * 0.159, (run ? 0.538 : 0.381) * ph, 0.104 + (run ? 0.376 : 0.171) * kick];
      const knee = seat
        ? [side * 0.167, 0.484, 0.758]
        : [
            side * 0.157,
            ph * (run ? 0.37 : 0.205) + (p.crouch || 0) + 0.058 + (run ? 0.317 : 0.19) * kick,
            0.645 - (p.crouch || 0) * 0.35 + up * 0.51 + 0.119 * kick,
          ];
      const base = [side * 0.132, 0.0, hip];
      link(
        limb,
        plus(knee, plus(knee, base, -1), 0.13),
        plus(base, plus(base, knee, -1), 0.086),
        seat ? 0.116 : 0.132,
        ink,
        0.97,
      );
      link(
        limb,
        plus(ankle, plus(ankle, knee, -1), 0.056),
        plus(knee, plus(knee, ankle, -1), 0.14),
        0.112,
        ink,
        0.96,
      );
      if (mid) {
        shape(orb, ...knee, 0.104, 0.103, 0.104, ink);
        const [x, y, z] = ankle;
        shape(orb, x, y + 0.065, z - 0.021, 0.121, 0.208, 0.086, teacher ? "302c2d" : white);
        shape(orb, x, y + 0.069, z - 0.067, 0.126, 0.213, 0.036, teacher ? "141823" : "a8b9c3");
        if (!teacher) {
          const a = plus(ankle, [side * 0.09, 0, 0.062]),
            b = plus(knee, [side * 0.111, 0, 0]);
          link(limb, a, b, 0.013, "60bbdb");
          link(limb, b, plus(base, [side * 0.126, 0, 0]), 0.015, "60bbdb");
        }
      }
    }
    brightness = 0.99;
    link(
      torso,
      [0, -0.009, hip - (seat ? 0.04 : 0.087)],
      [0, lean, sh + 0.088],
      sx + 0.018,
      teacher || p.kit ? shirt : ink,
      0.654,
    );
    if (!teacher && !p.kit) {
      link(torso, [0, lean * 0.14, hip + 0.065], [0, lean, sh + 0.099], sx + 0.036, shirt, 0.694);
      if (mid) {
        shape(orb, 0, lean - 0.125, sh + 0.049, 0.168, 0.048, 0.055, white);
        shape(block, 0, lean + 0.186, sh - 0.121, 0.024, 0.013, 0.148, ink);
        for (let i = 0; i < 3; i++)
          shape(small, 0, lean + 0.206, sh - 0.052 - i * 0.075, 0.011, 0.009, 0.011, white);
        shape(orb, -0.133, lean + 0.174, sh - 0.135, 0.048, 0.012, 0.05, white);
        shape(orb, -0.133, lean + 0.184, sh - 0.135, 0.035, 0.009, 0.031, "448ca2");
      }
    }
    shape(orb, 0, lean, neck - 0.018, 0.106, 0.104, 0.157, skin);
    shape(orb, 0, lean, sh + 0.057, 0.179, 0.144, 0.076, white);
    if (mid && !p.kit) {
      const shirtfront = teacher ? "f6f0df" : "e0f3ed";
      for (let k of [-1, 1]) {
        link(
          limb,
          [0, lean + 0.178, sh - 0.122],
          [k * 0.121, lean + 0.086, sh + 0.081],
          teacher ? 0.041 : 0.022,
          shirtfront,
          0.66,
        );
        if (teacher)
          link(
            limb,
            [k * 0.024, lean + 0.179, sh - 0.268],
            [k * 0.122, lean + 0.125, sh + 0.054],
            0.012,
            "ab483f",
          );
      }
      if (teacher) {
        shape(block, 0, lean + 0.189, sh - 0.348, 0.088, 0.012, 0.114, "ebeddf");
        shape(block, 0, lean + 0.204, sh - 0.28, 0.082, 0.007, 0.02, "237277");
        shape(block, 0, lean + 0.206, sh - 0.341, 0.043, 0.008, 0.027, "adbcba");
        shape(block, 0, lean + 0.207, sh - 0.41, 0.068, 0.007, 0.009, "485d69");
        if (role === 1 || role === 3) {
          link(
            limb,
            [0, lean + 0.199, sh - 0.306],
            [0, lean + 0.175, sh + 0.009],
            0.035,
            role === 1 ? "832f38" : "3d6e97",
            0.5,
          );
          for (let j of [0, 1, 2])
            shape(small, 0, lean + 0.184, hip + 0.095 + 0.097 * j, 0.014, 0.013, 0.014, "c2b493");
        }
      }
    }
    if (p.bag && !seat) {
      shape(block, 0, lean - 0.246, sh - 0.288, 0.244, 0.136, 0.36, p.id % 2 ? "344560" : "655140");
      if (mid) {
        shape(block, 0, lean - 0.363, sh - 0.371, 0.194, 0.041, 0.149, "475667");
        for (let k of [-1, 1])
          link(
            limb,
            [k * 0.186, lean + 0.105, sh - 0.46],
            [k * 0.187, lean + 0.116, sh + 0.08],
            0.05,
            "2f4055",
          );
      }
    }
    const gesture = (0.5 + 0.5 * sin(t * 1.54 + seed)) ** 2;
    for (let side of [-1, 1]) {
      const s = side,
        shoulder = [s * sx, lean, sh - 0.007],
        swing = walking ? sway * s * (run ? 0.353 : 0.254) : 0;
      let elbow = [s * (sx + 0.038), lean - swing, sh - 0.416 + abs(swing) * 0.31],
        hand = [s * (sx + 0.043), lean + 0.077 - 1.6 * swing, sh - 0.813 + abs(swing) * 0.64];
      if (seat) {
        elbow = [s * 0.31, 0.237, 1.278 + lift * 0.3];
        hand = [s * 0.178, 0.552 + (s === 1 ? 0.043 * sin(t * 3.6 + seed) : 0), 1.212];
        if (s === 1 && pose === "ask") {
          elbow = [0.39, 0.21, 1.909 + 0.065 * beat];
          hand = [0.347 + 0.05 * bob, 0.201, 2.353 + 0.069 * beat];
        } else if (s === -1 && p.id % 7 === 3) {
          elbow = [-0.314, 0.38, 1.251];
          hand = [-0.172, hy + 0.09, hz - 0.127];
        }
      } else if (teacher) {
        if (s === -1) {
          if (role === 4) {
            elbow = [-0.477, 0.011, sh - 0.382];
            hand = [-0.479, 0.315, sh - 0.578];
            let center = [-0.41, 0.283, sh - 0.444];
            shape(ball, ...center, 0.194, 0.194, 0.194, "d67934");
            for (let axis = 0; axis < 3; axis++) {
              function arc(i) {
                let a = (i * PI) / 12,
                  x = cos(a) * 0.193,
                  y = sin(a) * 0.193;
                return plus(center, axis === 0 ? [x, y, 0] : axis === 1 ? [x, 0, y] : [0, x, y]);
              }
              for (let j = 0; j < 24; j++) link(limb, arc(j), arc(j + 1), 0.007, "542d1e");
            }
          } else if (role === 1 || role === 3) {
            elbow = [-0.351, 0.035, sh - 0.403];
            hand = [-0.337, 0.165, sh - 0.789];
            shape(
              block,
              -0.315,
              0.187,
              sh - 0.849,
              0.036,
              0.201,
              0.252,
              role === 1 ? "81333a" : "354758",
            );
            shape(block, -0.314, 0.193, sh - 0.849, 0.028, 0.199, 0.233, "e6e5d5");
          } else {
            elbow = [-0.341, 0.106, sh - 0.425];
            hand = [-0.182, 0.36, sh - 0.365];
            shape(block, -0.147, 0.304, sh - 0.248, 0.178, 0.043, 0.212, "814534");
            shape(
              block,
              -0.147,
              0.321,
              sh - 0.242,
              0.166,
              0.039,
              0.199,
              ["e5c485", "", "8e2e38", "", "", "264d6b", "275c50"][role] || "568790",
            );
            shape(block, -0.147, 0.361, sh - 0.196, 0.109, 0.005, 0.041, "fff0ce");
            for (let j of [-1, 1])
              shape(block, -0.147, 0.369, sh - 0.196 + j * 0.011, 0.062, 0.005, 0.004, "8e6849");
          }
        } else {
          const raise =
            (state.talking?.a === p ? 0.97 : pose === "teach" ? 0.76 : pose === "talk" ? 0.53 : 0.15) +
            gesture * 0.45;
          elbow = [0.353 + raise * 0.102, 0.105 + 0.102 * raise, sh - 0.431 + 0.191 * raise];
          hand = [
            0.364 + 0.166 * raise + 0.036 * beat,
            0.289 + 0.134 * raise,
            sh - 0.698 + 0.846 * raise,
          ];
        }
      } else if (walking && run) hand = [s * 0.274, elbow[1] + 0.288, elbow[2] + 0.275];
      else if (p.pose === "standing" && s > 0) hand = [0.27, 0.38, sh - 0.48 + 0.26 * beat];
      if (p.arms) {
        const target = p.arms[s > 0 ? 1 : 0],
          relative = plus(target, shoulder, -1),
          dist = hypot(...relative);
        const u = norm(relative),
          down = [s * 0.37, -0.14, -1],
          bend = norm(plus(down, u, -dot(down, u)));
        const reach = clamp(dist, 0.17, 0.978),
          ext = Math.sqrt(max(0, 0.49 * 0.49 - 0.25 * reach * reach));
        hand = plus(shoulder, u, reach);
        elbow = plus(plus(shoulder, u, reach * 0.5), bend, ext);
      }
      if (p.rail) {
        const h = 1.664 / sc,
          reach = (0.61 * state.campusScale) / sc;
        elbow = [s * 0.369, reach - 0.046, h + 0.015];
        hand = [s * 0.094, reach + 0.124, h + 0.021 + 0.025 * sin(t * 1.36 + seed)];
      }
      const split = plus(hand, plus(elbow, hand, -1), 0.167);
      link(
        limb,
        plus(elbow, plus(elbow, shoulder, -1), teacher ? 0.165 : -0.16),
        plus(shoulder, plus(shoulder, elbow, -1), 0.15),
        0.111,
        teacher ? shirt : p.kit || ink,
        1.02,
      );
      link(limb, split, plus(elbow, plus(elbow, hand, -1), 0.23), 0.095, teacher ? shirt : skin, 0.99);
      if (mid) {
        shape(orb, ...elbow, 0.092, 0.095, 0.094, teacher ? shirt : skin);
        if (teacher)
          link(
            limb,
            plus(hand, plus(elbow, hand, -1), 0.16),
            plus(hand, plus(elbow, hand, -1), 0.255),
            0.078,
            white,
          );
        else {
          link(limb, elbow, plus(elbow, plus(shoulder, elbow, -1), 0.21), 0.098, skin);
          link(
            limb,
            plus(elbow, plus(shoulder, elbow, -1), 0.19),
            plus(elbow, plus(shoulder, elbow, -1), 0.29),
            0.115,
            shirt,
          );
        }
      }
      shape(orb, ...hand, 0.073, 0.078, teacher && s === 1 ? 0.114 : 0.092, skin);
      if (near)
        shape(small, hand[0] - s * 0.065, hand[1] + 0.025, hand[2] + 0.02, 0.036, 0.047, 0.059, skin);
      if (notes && s === 1 && near)
        link(limb, plus(hand, [0, -0.055, 0.138]), plus(hand, [0, 0.063, -0.054]), 0.012, "263d62");
      if (teacher && s === 1 && role === 0)
        link(limb, plus(hand, [-0.049, 0.02, 0]), plus(hand, [-0.107, 0.064, 0.177]), 0.022, "fff7e2");
      if (teacher && s === 1 && role === 6) {
        link(limb, hand, plus(hand, [0.02, 0.03, 0.313]), 0.011, "536630");
        for (const j of [-1, 1])
          link(
            ball,
            plus(hand, [0, 0.02, 0.152]),
            plus(hand, [j * 0.128, 0.047, 0.288 + 0.043 * j]),
            0.056,
            j > 0 ? "6e9d48" : "428045",
            0.32,
          );
      }
    }
    // A small independent head turn, blinking, and a forward tilt while writing.
    const rot =
      (p.turn || 0) + (teacher ? 0.137 : 0.099) * beat + (seat ? 0.074 * sin(t * 0.63 + seed) : 0);
    const tilt = p.arms ? -0.21 : (notes ? 0.388 : seat ? 0.075 : 0) + 0.045 * bob,
      cs = cos(rot),
      sn = sin(rot),
      ct = cos(tilt),
      st = sin(tilt);
    if (p.portrait != null) {
      faces.push([
        p.portrait,
        home[0] + (si * hy * sc) / state.campusScale,
        home[1] + (co * hy * sc) / state.campusScale,
        home[2] + hz * sc,
        p.angle + rot,
        tilt,
        sc,
      ]);
      return;
    }
    function axis(x, y, z) {
      return [cs * x + sn * (ct * y + st * z), -sn * x + cs * (ct * y + st * z), -st * y + ct * z];
    }
    function headPart(m, x, y, z, w, d, h, c, k = 0) {
      const a = axis(x, y, z);
      put(m, a[0], a[1] + hy, a[2] + hz, axis(w, 0, 0), axis(0, d, 0), axis(0, 0, h), c, k);
    }
    headPart(near ? face : orb, 0, 0.004, 0, 0.197, 0.183, 0.249, skin, 1);
    headPart(orb, 0, -0.041, 0.092, 0.216, 0.193, 0.191, hair, 1);
    headPart(orb, 0, -0.133, 0.011, 0.194, 0.085, 0.192, hair);
    if (p.hair === 2 || p.hair === 4) {
      headPart(orb, 0, -0.222, 0.051, 0.11, 0.11, 0.124, hair);
      headPart(orb, 0, -0.284, -0.125, 0.094, 0.098, 0.243, hair, 1);
      headPart(orb, 0, -0.244, 0.044, 0.109, 0.043, 0.046, "874840");
    }
    if (female) for (let s of [-1, 1]) headPart(orb, s * 0.178, 0.019, 0.034, 0.048, 0.125, 0.169, hair);
    if (p.hair === 3 || p.hair === 4) {
      headPart(orb, 0, -0.142, -0.099, 0.215, 0.103, 0.225, hair);
      for (let j of [-1, 1]) headPart(orb, j * 0.183, -0.016, -0.065, 0.057, 0.132, 0.222, hair);
    }
    if (!mid) return;
    for (let j of [-1, 1]) {
      headPart(small, j * 0.188, 0.009, -0.027, 0.042, 0.036, 0.066, skin);
      headPart(orb, j * 0.173, 0.038, 0.111, 0.044, 0.095, 0.104, hair);
      headPart(orb, j * 0.119, 0.105, 0.169, 0.097, 0.068, 0.07, hair, 1);
    }
    if (p.hair !== 1) headPart(orb, -0.039, 0.128, 0.185, 0.136, 0.075, 0.071, hair, 1);
    if (p.hair === 1) headPart(orb, 0, 0.058, 0.206, 0.177, 0.119, 0.086, hair);
    if (!near) return;
    const blink = sin(t * 1.787 + seed) > 0.996;
    for (let k of [-1, 1]) {
      const x = k * 0.077;
      headPart(small, x, 0.174, 0.052, 0.053, 0.013, 0.012, hair);
      if (!blink) {
        headPart(small, x, 0.17, 0.004, 0.041, 0.013, 0.021, "f8e8d5");
        headPart(small, x, 0.181, 0.006, 0.017, 0.009, 0.02, "362824");
        if (hi) headPart(small, x - 0.005, 0.19, 0.014, 0.005, 0.003, 0.005, "fff9ec");
      } else headPart(small, x, 0.18, 0, 0.039, 0.009, 0.005, hair);
      if (p.glasses) {
        for (let j of [-1, 1]) {
          headPart(block, x, 0.201, 0.003 + j * 0.042, 0.064, 0.009, 0.006, "292d35");
          headPart(block, x + j * 0.062, 0.201, 0.003, 0.006, 0.008, 0.043, "292d35");
        }
        headPart(block, k * 0.012, 0.201, 0.017, 0.015, 0.01, 0.006, "303339");
        headPart(block, k * 0.161, 0.175, 0.026, 0.023, 0.029, 0.006, "333943");
        headPart(block, k * 0.184, 0.082, 0.026, 0.007, 0.082, 0.007, "292d35");
      }
    }
    headPart(small, 0, 0.183, -0.041, 0.023, 0.029, 0.036, skin);
    headPart(small, 0, 0.166, -0.113, 0.05, 0.009, 0.009, "984e44");
    for (let k of [-1, 1]) headPart(small, k * 0.044, 0.161, -0.107, 0.013, 0.008, 0.008, "8b493f");
  }
  const locals = {};
  for (const k of ["E", "F", "R", "U", "zoom", "nearZ", "metricScale", "twilight"])
    locals[k] = gl.getUniformLocation(actorProgram, k);
  function batch(m) {
    if (!m.count) return;
    gl.bindVertexArray(m.va);
    gl.bindBuffer(B, m.buffer);
    gl.bufferSubData(B, 0, m.data, 0, m.count * stride);
    gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, m.count);
  }
  return function renderActors(cast = null) {
    for (let m of meshes) m.count = 0;
    const f = F(),
      r = R(),
      u = U(),
      k = halfHeight(state.fov),
      aspect = cv.width / cv.height;
    const wing = wingAt(state.eye[0], state.eye[1]);
    const enclosed = wing && abs(state.eye[1] - wing.y) < 6.7 && state.eye[2] < 26.7;
    function visible(p, teacher) {
      if (p.disabled) return;
      const [x, y, z] = p.pos,
        dx = x - state.eye[0],
        dy = y - state.eye[1],
        dz = z + 1.36 - state.eye[2];
      const d = hypot(dx, dy, dz);
      if (d > (p.seat ? 25 : teacher ? 80 : 54) || d < 0.45) return;
      if (p.seat && (abs(dz) > 4.9 || (abs(dx) > 12.4 && abs(dy) < 6.25))) return;
      if (enclosed && abs(dz) > 4.6 && abs(dy) < 9) return;
      const a = metric([dx, dy, dz]),
        v = dot(a, f);
      if (
        v < -1.43 ||
        abs(dot(a, r)) > max(0, v) * k * aspect + 2.44 ||
        abs(dot(a, u)) > max(0, v) * k + 2.22
      )
        return;
      if (p.look && (cast || p.portrait == null)) drawClassmate(p, teacher, d);
      else drawPerson(p, teacher, d);
    }
    for (let a of cast || staff) visible(a.actor || a, !a.seat && (!a.look || a.mentor));
    if (!cast && state.showPupils) {
      for (let a of pupils) if (!a.entry) visible(a, false);
      if (hypot(state.eye[0] - 235, state.eye[1] - 48, state.eye[2] - 8) < 76) game(state.timeNPC % 8);
    }
    if (!shadowShape.count) return 0;
    gl.useProgram(actorProgram);
    for (let [name, vec] of [
      ["E", state.eye],
      ["F", f],
      ["R", r],
      ["U", u],
    ])
      gl.uniform3fv(locals[name], vec);
    gl.uniform2f(locals.zoom, k * aspect, k);
    gl.uniform1f(locals.nearZ, nearPlane());
    gl.uniform1f(locals.metricScale, state.campusScale);
    gl.uniform1f(locals.twilight, +state.evening);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    batch(shadowShape);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    for (let m of meshes) if (m !== shadowShape) batch(m);
    gl.bindVertexArray(null);
    return shadowShape.count;
  };
}

export { makeActors };
