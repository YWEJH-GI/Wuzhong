import { sin, cos, PI, abs, hypot } from "../core/math";
function createGym({ rod, quad, box, metal, panel }) {
  function gym() {
    const wall = "e7e3d5",
      rail = "492422",
      strut = "afb0a4",
      black = "202630",
      cream = "d8c495",
      red = "791323";
    const roof = (y) => 26.17 - 0.16 * y;
    const both = [-1, 1];
    function pipe(a, b, r = 0.048, c = strut, k = 6) {
      rod(a, b, r, c, k, 5);
    }
    function drape(x, y, b, h, width, count, color, side = false, depth = 0.15) {
      const pt = (i, t) => {
        const a = i / (count * 5),
          s = a * width - width * 0.5,
          q = 0.11 * sin(a * 18.7) + depth * cos(a * count * PI * 2 + 0.25 * t);
        return [x + (side ? q : s), y + (side ? s : q), b + t * h + 0.05 * cos(a * 19)];
      };
      for (let i = 0; i < count * 5; i++)
        quad(pt(i, 0), pt(i + 1, 0), pt(i + 1, 1), pt(i, 1), color, 11);
    }
    box(0, 0, -0.156, 61.86, 86, 0.309, "9d4638", 9);
    // A continuous ascending ceiling inside the south-high standing seam roof.
    function ceiling(x, X, y, Y, d, c, k = 0) {
      quad([x, y, roof(y) - d], [X, y, roof(y) - d], [X, Y, roof(Y) - d], [x, Y, roof(Y) - d], c, k);
    }
    ceiling(-31, 31, -43, 43, 0, "606467", 14);
    for (let x = -30; x <= 30; x += 3)
      pipe([x, -42.8, roof(-42.8) - 0.13], [x, 42.8, roof(42.8) - 0.13], 0.094, "788184");
    for (let j of both) {
      for (let q = -6; q <= 6; q++) {
        let y = 6 * q;
        if (abs(q) % 3 === 0) continue;
        ceiling(12 * j - 2.87, 12 * j + 2.87, y - 2.4, y + 2.4, 0.18, "edf6fc", 4);
        for (let k = -2; k < 3; k++)
          pipe(
            [12 * j - 2.94, y + k, roof(y + k) - 0.22],
            [12 * j + 2.94, y + k, roof(y + k) - 0.22],
            0.043,
            metal,
          );
      }
    }
    // Three-dimensional Warren space frame: two upper chords around a lower chord.
    for (let i = -7; i <= 7; i++) {
      const y = i * 5.83,
        z = roof(y) - 0.41;
      for (let s of both)
        pipe([-30.5, y + s * 0.8, z - s * 0.128], [30.5, y + s * 0.8, z - s * 0.128], 0.102);
      pipe([-30.5, y, z - 2.28], [30.5, y, z - 2.28], 0.128);
      for (let m = 0; m < 16; m++) {
        const x = -28.125 + m * 3.75;
        for (let s of both)
          for (let q of both) pipe([x, y, z - 2.28], [x + q * 1.875, y + s * 0.8, z - s * 0.128], 0.056);
        if (i < 7 && m % 2 === 0) {
          pipe([x, y, z - 2.28], [x, y + 5.83, z - 3.213], 0.073);
          pipe([x, y, z - 2.28], [x + 1.875, y + 5.03, z - 0.805], 0.044);
        }
      }
      if (i % 2 === 0) {
        for (let x of [-24, -15, -6, 6, 15, 24]) {
          pipe([x, y, z - 2.25], [x, y, z - 3.11], 0.037, black);
          rod([x, y, z - 3.49], [x, y, z - 3.05], 0.445, "b3b5ae", 6, 12, 0.169);
          rod([x, y, z - 3.54], [x, y, z - 3.48], 0.434, "fff7db", 4, 12);
        }
      } else if (i % 3 === 0)
        for (let x of [-19, -7, 7, 19]) {
          pipe([x, y, z - 2.25], [x, y, z - 2.94], 0.046, black);
          box(x, y, z - 3.4, 0.91, 0.73, 1.29, "191b21");
        }
    }
    for (let j of both) {
      let x = j * 30.73;
      quad([x, -43, 0], [x, 43, 0], [x, 43, roof(43)], [x, -43, roof(-43)], wall);
      for (let i = -7; i <= 7; i++) {
        const y = i * 6,
          z = roof(y);
        box(j * 30.18, y, z / 2, 1.05, 0.77, z, wall);
        if (i === 7) continue;
        const a = y + 3,
          b = i < -4 ? 10.55 : 4.1,
          h = roof(a) - b - 3.63;
        box(j * 30.57, a, b + h * 0.5, 0.13, 4.66, h, "cfe5ec", 12);
        for (let u of [-2.36, -0.786, 0.786, 2.36])
          box(j * 30.4, a + u, b + h * 0.5, 0.236, 0.088, h + 0.1, "253138");
        for (let t of [0, 0.27, 0.43, 0.73, 1])
          box(j * 30.38, a, b + t * h, 0.24, 4.76, 0.109, "2d393b");
        for (let t of [0, 0.43, 1]) box(j * 30.19, a, b + t * h, 0.88, 5.31, t ? 0.61 : 0.28, wall);
        pipe([j * 29.82, a - 2.68, b + h + 0.47], [j * 29.82, a + 2.68, b + h + 0.47], 0.056, metal);
        for (let k of both)
          drape(j * 29.77, a + 2.18 * k, b - 0.17, h + 0.61, 0.84, 4, cream, true, 0.084);
        if (i >= -3 && i < 5) {
          box(j * 30.37, a, 1.8, 0.15, 5.157, 3.58, i % 4 === 0 ? "343537" : "716e62");
          box(j * 30.36, a, 0.183, 0.57, 5.16, 0.367, "cfcbc0");
          for (let m = -2; m <= 2; m++) {
            if (i % 4 === 0) {
              box(j * 30.1, a + m, 0.38 + 1.48, 0.15, 0.054, 3.42, metal);
              continue;
            }
            box(j * 29.81, a + m, 0.413, 0.511, 0.691, 0.788, "33373b");
            box(j * 29.53, a + m, 0.751, 0.781, 0.826, 0.153, "46759b");
            box(j * 29.896, a + m, 1.054, 0.141, 0.818, 0.595, "436a8a");
          }
        }
      }
      // Stage wings, doors and battens
      box(j * 23.26, 35.24, 9.97, 14.91, 0.608, 19.94, wall);
      box(j * 26.72, 34.881, 1.86, 2.56, 0.266, 3.72, "b9b6a7");
      box(j * 26.72, 34.72, 1.777, 2.28, 0.183, 3.55, "8e907f");
      box(j * 17.39, 34.91, 1.57, 0.96, 0.075, 1.31, metal);
      for (let i = 0; i < 6; i++) box(j * 17.39, 34.85, 1.076 + i * 0.187, 0.96, 0.084, 0.088, "cdcbbf");
      box(j * 14.939, 35.07, 9.43, 0.857, 1.13, 18.86, "fff9e9");
      box(j * 13.55, 35.07, 12.23, 1.94, 1.13, 15.26, "e6e1cf");
      box(j * 15.55, 35.36, 9.99, 0.63, 1.68, 19.98, "e6e1cf");
      drape(11.65 * j, 35.82, 1.425, 12.76, 2.52, 8, red, false, 0.194);
      for (let k = 0; k < 7; k++)
        box(j * 13.6, 32.35 + 0.5 * k, 0.1 * (k + 1), 2.53, 0.504, 0.2 * (k + 1), "c5b69e");
      box(j * 15.36, 34.65, 0.62, 1.01, 1.476, 1.24, "e1ddcd");
    }
    box(0, 42.71, 9.79, 61.52, 0.3, 19.58, "564943");
    box(0, 39.07, 0.651, 31.2, 7.29, 1.303, "eae3d1");
    box(0, 39.03, 1.35, 31.26, 7.39, 0.1, "784a31", 1);
    drape(0, 41.81, 1.56, 12.94, 28.95, 42, "b1aa98", false, 0.196);
    box(0, 35.03, 17.25, 26.91, 1.65, 5.78, "fbf7e9");
    box(0, 35.243, 14.204, 25.41, 0.78, 0.676, "421f23");
    drape(0, 35.306, 12.19, 2.01, 25.28, 76, "751a25", false, 0.11);
    for (let h of [13.62, 14.04]) pipe([-14.66, 33.65, h], [14.66, 33.65, h], 0.058, black);
    for (let i = -7; i <= 7; i++) {
      pipe([2 * i, 33.65, 13.21], [2 * i, 33.65, 14.06], 0.049, black);
      rod([2 * i, 33.79, 12.93], [2 * i, 33.52, 13.49], 0.223, black, 0, 8, 0.176);
      rod([2 * i, 33.81, 12.89], [2 * i, 33.79, 12.94], 0.174, "fbde9f", 4);
    }
    // Far court across the hall, glass boards with painted perimeters and hanging nets.
    for (let j of both) {
      let x = j * 25.76;
      box(x, 15, 0.422, 3.38, 2.21, 0.844, "115443");
      for (let s of both) {
        box(x + s * 1.176, 15, 0.143, 0.365, 2.34, 0.285, "171f21");
        pipe([x, 15 + s * 0.43, 0.73], [x, 15 + s * 0.43, 4.56], 0.122, "1f704f");
        pipe([x + 1.13 * j, 15 + s * 0.68, 0.77], [x, 15 + s * 0.43, 3.25], 0.103, "19583f");
        pipe([x, 15 + s * 0.43, 4.53], [19.24 * j, 15 + s * 0.71, 5.34], 0.113, "237a57");
        pipe([x, 15 + s * 0.43, 3.63], [19.24 * j, 15 + s * 0.71, 4.79], 0.113, "19684e");
        pipe([x, 15 + s * 0.43, 4.55], [19.27 * j, 15 + s * 1.16, 5.93], 0.043, "598f7a");
        box(j * 19.2, 15 + 1.334 * s, 5.21, 0.09, 0.062, 1.67, "e4e8e5");
        box(j * 19.2, 15, 5.21 + s * 0.806, 0.09, 2.71, 0.066, "e4e8e5");
        box(j * 19.18, 15 + 0.44 * s, 4.963, 0.054, 0.044, 0.716, "f9fbf6");
        box(j * 19.18, 15, 4.963 + s * 0.347, 0.056, 0.909, 0.045, "f9fbf6");
      }
      box(j * 19.24, 15, 5.21, 0.024, 2.63, 1.58, "b8e3e0", 15);
      box(j * 19, 15, 4.575, 0.49, 0.19, 0.062, "c04924");
      function hoop(i, h = 0) {
        let a = (i * 2 * PI) / 16;
        return [j * 18.64 + (0.357 - h * 0.203) * cos(a), 15 + (0.357 - h * 0.203) * sin(a), 4.575 - h];
      }
      for (let i = 0; i < 16; i++) {
        pipe(hoop(i), hoop(i + 1), 0.029, "d74625", 0);
        for (let q of [-2, 2]) pipe(hoop(i), hoop(i + q, 0.605), 0.008, "f7f5e2", 0);
      }
      x = j * 11.28;
      for (let s of both) {
        let y = -8.5 + s * 4.79;
        box(x, y, 0.114, 0.645, 0.364, 0.228, "224741");
        pipe([x, y, 0], [x, y, 2.32], 0.051, "19433d");
      }
      pipe([x, -13.31, 2.31], [x, -3.69, 2.31], 0.034, "fffce6", 0);
      quad([x, -13.29, 1.164], [x, -3.71, 1.164], [x, -3.71, 2.31], [x, -13.29, 2.31], "342c2a", 16);
    }

    // South stand: portal through the plinth, two ascending stairs and a cross aisle.
    box(0, -42.64, 18.5, 61.57, 0.54, 30.41, wall);
    box(0, -42.28, 21.54, 61.21, 0.24, 4.33, "dbd6c9");
    box(0, -42.04, 21.54, 21.54, 0.24, 2.548, "673e29");
    panel("gym", 0, -41.88, 21.54, 21.31, 2.39, 2);
    box(0, -33.23, 3.927, 58.8, 19.03, 0.546, "d0cbc1");
    for (let j of both) {
      box(j * 16.82, -33.26, 1.82, 27.15, 18.98, 3.64, "dfdfd6");
      box(j * 16.41, -42.56, 1.73, 28.86, 0.43, 3.46, wall);
      box(j * 2.065, -43.18, 1.63, 0.182, 1.67, 3.29, metal);
      box(j * 3.16, -33.2, 1.836, 0.143, 19.16, 3.672, wall);
      for (let i = 0; i < 5; i++) box(j * 2.88, -25.2 - i * 3.84, 3.46, 0.34, 1.67, 0.073, "ffffea", 4);
      box(j * 17.86, -23.71, 2.29, 6, 0.18, 2.784, black);
      panel("score", j * 17.86, -23.593, 2.29, 5.95, 2.621, 2, 5);
    }
    box(0, -43.09, 3.342, 4.22, 1.69, 0.182, metal);
    function railing(x, X, y, Y, z, Z) {
      const count = Math.ceil(hypot(X - x, Y - y) / 0.48);
      for (let i = 0; i <= count; i++) {
        let u = i / count;
        box(x + (X - x) * u, y + (Y - y) * u, z + (Z - z) * u + 0.498, 0.084, 0.084, 1.96, rail);
      }
      pipe([x, y, z + 1.472], [X, Y, Z + 1.472], 0.092, rail, 0);
      pipe([x, y, z + 0.491], [X, Y, Z + 0.491], 0.063, rail, 0);
    }
    for (let [lo, hi] of [
      [-29.44, -12.04],
      [-8.96, 8.96],
      [12.04, 29.44],
    ]) {
      const x = (lo + hi) / 2,
        w = hi - lo;
      box(x, -24.246, 4.403, w, 0.966, 0.67, "ece8da");
      railing(lo, hi, -24.34, -24.34, 4.62, 4.62);
      for (let i = 0; i < 12; i++) {
        const y = -27.585 - i * 1.17,
          z = 4.2 + (i + 1) * 0.675;
        box(x, y, (z + 4.17) * 0.5, w, 1.17, z - 4.17, "c6c7c0");
        box(x, y, z + 0.021, w, 1.17, 0.043, "216e99", 13);
        box(x, y + 0.567, z - 0.026, w, 0.066, 0.071, "a3aaa6");
      }
    }
    for (let j of both) {
      let x = j * 10.5;
      for (let k = 0; k < 15; k++)
        box(x, -19.2 - 0.4 * k, 0.14 * (k + 1), 3.081, 0.402, 0.28 * (k + 1), "c6c5bd");
      for (let k = 0; k < 36; k++)
        box(x, -27.195 - 0.39 * k, 4.19 + 0.1125 * (k + 1), 3.079, 0.391, 0.225 * (k + 1), "c3c2b6");
      for (let s of both) {
        let a = x + 1.492 * s;
        railing(a, a, -19, -25, 0.16, 4.36);
        railing(a, a, -27, -41.04, 4.52, 12.62);
      }
      box(j * 29.87, -32.96, 8.26, 0.88, 18.24, 8.28, "d4d1c4");
    }
    box(0, -41.71, 8.19, 58.92, 1.34, 8.22, "848e94");
  }

  return { gym };
}
export { createGym };
