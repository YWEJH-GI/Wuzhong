import { abs, plus } from "../core/math";
import { floorH, endRoom } from "../world/layout";
import { crossStair, hallLayout } from "../physics/floors";
function createStairs({ box, panel, rod, quad, metal, white, frame }) {
  // Concrete flights share the walking model's run and rise. Rails stop at the flat turns.
  function stairSign(id, x, y, z, w, h, side) {
    const a = abs(side) === 1 ? Math.sign(side) : 0,
      b = abs(side) === 2 ? Math.sign(side) : 0;
    box(x, y, z, a ? 0.076 : w + 0.08, b ? 0.076 : w + 0.08, h + 0.08, "c7c8b8", 6);
    panel(id, x + a * 0.043, y + b * 0.043, z, w, h, side, 5);
  }
  function stairLight(x, y, z) {
    box(x, y, z, 1.66, 0.49, 0.103, "758182", 6);
    box(x, y, z - 0.067, 1.56, 0.405, 0.044, "fffbe2", 4);
  }
  function balustrade(x, y, z, X, Y, Z, parts) {
    for (let i = 0; i <= parts; i++) {
      const t = i / parts,
        thick = i === 0 || i === parts || i % 4 === 0;
      box(
        x + (X - x) * t,
        y + (Y - y) * t,
        z + (Z - z) * t + 0.64,
        thick ? 0.071 : 0.034,
        thick ? 0.071 : 0.034,
        1.31,
        "3d5858",
        6,
      );
    }
    for (let h of [0.21, 1.18, 1.315])
      rod(
        [x, y, z + h],
        [X, Y, Z + h],
        h > 1.2 ? 0.064 : 0.029,
        h > 1.2 ? "894732" : "50676a",
        h > 1.2 ? 1 : 6,
      );
  }
  function stairFlight(x, y, Y, z, w, count) {
    const rise = floorH * 0.5,
      step = (Y - y) / count,
      dh = rise / count,
      sign = Math.sign(step);
    const a = [x - w / 2, y, z - 0.106],
      b = [x + w / 2, y, z - 0.106],
      c = [x + w / 2, Y, z + rise - 0.106],
      e = [x - w / 2, Y, z + rise - 0.106];
    const low = (p) => plus(p, [0, 0, -0.176]);
    quad(low(a), low(e), low(c), low(b), "d2d3c9");
    for (let s of [-1, 1]) {
      const l = s < 0 ? a : b,
        r = s < 0 ? e : c;
      quad(l, r, low(r), low(l), "959f9d");
      balustrade(
        x + s * (w * 0.5 - 0.079),
        y,
        z + 0.082,
        x + s * (w * 0.5 - 0.079),
        Y,
        z + rise + 0.082,
        count * 2,
      );
    }
    for (let j = 0; j < count; j++) {
      const h = z + dh * (j + 1),
        yy = y + step * (j + 0.5);
      box(x, yy, h - 0.147, w, abs(step) + 0.001, 0.286, "b3b8b2", 2);
      box(x, yy, h - 0.02, w + 0.018, abs(step) + 0.025, 0.041, "dfdbcc", 2);
      box(x, y + step * j + 0.067 * sign, h + 0.004, w - 0.093, 0.045, 0.01, "4a5a56");
      if (j === 0 || j === count - 1)
        box(x, y + step * j + 0.142 * sign, h + 0.006, w - 0.1, 0.061, 0.012, "d39a43");
    }
  }
  // The long wall separates the tables from the flights. Both corridor ends stay open.
  function stairPartition(f) {
    const { wallX: x, wallThickness: w, trimDepth, entranceHalfWidth } = hallLayout;
    const z = f * floorH, end = crossStair.end;
    const height = f === 4 ? 25.894 - z : floorH;
    const opening = f === 0 ? entranceHalfWidth : 0;
    const spans = opening ? [[-end, -opening], [opening, end]] : [[-end, end]];
    for (const [a, b] of spans) {
      const y = (a + b) / 2, length = b - a;
      box(x, y, z + height / 2, w, length, height, "e8e5da");
      for (const side of [-1, 1]) {
        const face = x + side * (w + trimDepth) / 2;
        box(face, y, z + 0.1, trimDepth, length, 0.2, "586e68");
        box(face, y, z + 0.84, trimDepth, length, 1.28, "bdcec3", 7);
        box(face, y, z + 1.515, trimDepth, length, 0.07, "728c86");
      }
    }
    // The ground-floor entrance lines up with the underside of the half landing.
    if (opening) {
      const clear = floorH / 2 - 0.202;
      box(x, 0, (clear + height) / 2, w, opening * 2, height - clear, "e8e5da");
    }
  }
  function hallPerimeter(f) {
    const z = f * floorH,
      L = crossStair.end;
    stairPartition(f);
    const trim = "45595c",
      sand = "d9d5c9";
    for (const side of [-1, 1]) {
      // Court-side brick piers and a three-bay bank of windows.
      box(-6.012, side * 9.235, z + 2.63, 0.47, 2.11, 5.28, sand, 7);
      box(-6.04, side * 2.758, z + 2.63, 0.425, 0.408, 5.28, sand, 7);
    }
    for (let j = -1; j <= 1; j++) {
      const y = j * 5.53;
      if (f || j) {
        box(-6.023, y, z + 0.175, 0.39, 5.24, 0.39, sand, 7);
        box(-6.023, y, z + 5.003, 0.39, 5.24, 0.56, sand, 7);
        for (let i = -2; i <= 2; i++) box(-6.009, y + i * 1.292, z + 2.54, 0.109, 0.062, 4.411, trim, 6);
        for (let h of [0.38, 1.421, 3.782, 4.715]) box(-6.009, y, z + h, 0.119, 5.224, 0.063, trim, 6);
        box(-5.9, y, z + 0.389, 0.405, 5.2, 0.083, "c1c6be", 2);
      } else {
        box(-6.005, 0, 4.617, 0.46, 5.25, 1.32, sand, 7);
        stairSign("crossTitle", -6.29, 0, 4.58, 2.98, 0.951, -1);
      }
    }
    if (!f) {
      // The main entrance passes under the half landing.
      for (const y of [-5.4, 0, 5.4]) stairLight(3.36, y, 4.832);
      return;
    }
    box(3.279, 0, z - 0.166, 5.44, L * 2, 0.332, "d9d5c6", 2);
    box(5.836, 0, z + 0.508, 0.254, 2 * L, 1.016, "cbd5cc", 7);
    box(5.859, 0, z + 4.624, 0.248, 2 * L, 0.741, "eae4d7");
    box(5.719, 0, z + 1.001, 0.448, 2 * L, 0.093, "dad8cc", 2);
    for (let i = -6; i <= 6; i++) {
      box(5.827, (i * L) / 6, z + 2.635, 0.148, i % 2 ? 0.067 : 0.1, 3.356, trim, 6);
    }
    for (const h of [1.056, 3.243, 4.234]) box(5.819, 0, z + h, 0.15, L * 2, 0.078, trim, 6);
    for (let k of [-1, 0, 1]) {
      const y = 5.48 * k;
      for (let q of [-1, 1]) box(3.18, y + q * 0.885, z + 4.657, 0.031, 0.031, 0.511, metal);
      box(3.18, y, z + 4.412, 0.527, 2.48, 0.104, "9daba9", 6);
      for (let q of [-1, 1]) box(3.18 + q * 0.123, y, z + 4.343, 0.106, 2.393, 0.059, "fffbe3", 4);
    }
  }
  function hallGlass() {
    const pane = (x, a, b, z, Z) => quad([x, a, z], [x, b, z], [x, b, Z], [x, a, Z], "b9dfe6", 11);
    for (let f = 0; f < 5; f++) {
      const z = f * floorH;
      for (let j = -1; j <= 1; j++)
        if (f || j) pane(-6.015, j * 5.53 - 2.59, j * 5.53 + 2.59, z + 0.389, z + 4.718);
      if (f) pane(5.835, -crossStair.end, crossStair.end, z + 1.042, z + 4.267);
    }
  }
  function hallFurniture(f) {
    const h = hallLayout,
      oak = "c49761",
      edge = "925e39",
      steel = "45595d";
    const covers = ["386165", "964c3e", "dfbb80", "c8d2c1", "334b65", "e1d9bf", "648573", "b97943"];
    let seed = 2021;
    const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    for (const side of [-1, 1]) {
      // One freestanding, open-backed bookcase at each end, clear of the window-side path.
      const x = h.shelfX,
        y = side * h.shelfY,
        w = h.shelfWidth,
        d = h.shelfDepth;
      box(x, y, 0.066, w - 0.12, d - 0.08, 0.132, edge, 1);
      box(x, y, 0.349, w - 0.05, d - 0.053, 0.448, "ac7446", 1);
      for (const sign of [-1, 1]) {
        box(x + sign * (w / 2 - 0.035), y, 1.14, 0.07, d, 2.08, oak, 1);
        box(x + sign * 0.514, y - side * (d / 2 - 0.013), 0.34, 1.012, 0.037, 0.397, oak, 1);
        box(x + sign * 0.109, y - side * (d / 2 + 0.011), 0.389, 0.106, 0.032, 0.029, steel, 6);
      }
      for (let r = 0; r <= 3; r++) {
        const z = 0.585 + r * 0.523;
        box(x, y, z, w, d, 0.065, oak, 1);
        if (r === 3) break;
        box(x, y, z + 0.26, 0.045, d - 0.024, 0.48, edge, 1);
        for (const sign of [-1, 1]) {
          let offset = 0.048;
          while (offset < 0.91) {
            const bw = 0.068 + 0.058 * rnd(),
              bh = 0.302 + 0.137 * rnd(),
              bd = 0.339 + 0.056 * rnd();
            const bx = x + sign * (offset + bw / 2),
              by = y - side * 0.034;
            box(
              bx,
              by,
              z + 0.033 + bh / 2,
              bw - 0.006,
              bd,
              bh,
              covers[Math.floor(rnd() * covers.length)],
            );
            for (const face of [-1, 1]) {
              box(bx, by + face * (bd / 2 + 0.003), z + 0.11, bw * 0.82, 0.008, 0.042, "f0e2c6");
              if (rnd() > 0.58)
                box(bx, by + face * (bd / 2 + 0.003), z + bh - 0.026, bw * 0.77, 0.008, 0.012, "dfbe80");
            }
            offset += bw;
          }
        }
      }
      const tx = h.tableX,
        ty = side * h.tableY(f);
      box(tx, ty, 1.104, h.tableWidth, h.tableLength, 0.104, "d9ad76", 1);
      box(tx, ty, 1.018, h.tableWidth - 0.102, h.tableLength - 0.104, 0.079, edge, 1);
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          box(tx + a * 0.575, ty + b * 1.14, 0.5, 0.067, 0.067, 1, steel, 6);
          const cx = tx + a * h.chairX,
            cy = ty + b * h.chairY;
          box(cx, cy, 0.656, 0.625, 0.651, 0.081, oak, 1);
          box(cx + a * 0.282, cy, 1.136, 0.069, 0.657, 0.374, oak, 1);
          for (const j of [-1, 1]) {
            box(cx + a * 0.268, cy + j * 0.261, 0.546, 0.048, 0.045, 1.093, steel, 6);
            box(cx - a * 0.257, cy + j * 0.261, 0.318, 0.049, 0.048, 0.637, steel, 6);
          }
        }
      const bx = tx - 0.274,
        by = ty + 0.613 * side;
      box(bx, by, 1.179, 0.483, 0.701, 0.045, "fff8e4");
      box(bx, by, 1.204, 0.477, 0.012, 0.008, "9e947a");
      for (let j = 0; j < 8; j++)
        for (const a of [-1, 1])
          box(bx + 0.17 - j * 0.048, by + a * 0.18, 1.204, 0.006, 0.243, 0.005, "999b98");
      box(bx, by - side * 0.419, 1.17, 0.302, 0.021, 0.022, "344c63", 0, 0.154);
      for (let j = 0; j < 3; j++) {
        box(tx + 0.21, ty - side * 0.781, 1.188 + 0.07 * j, 0.423, 0.329, 0.059, "f4ead7");
        box(tx + 0.21, ty - side * 0.781, 1.221 + 0.07 * j, 0.438, 0.34, 0.012, covers[3 + side + j]);
      }
    }
  }
  function corridorEnd(s, z, f) {
    const { railStart: a, railEnd: b, railX } = endRoom;
    const x = 66 - railX, y = s * (a + b) / 2;
    box(x, y, z + 0.59, 0.33, b - a, 1.18, "eeeae1", 18);
    box(x, y, z + 1.19, 0.425, b - a, 0.092, "bdc1bd", 2);
    box(x - 0.176, y, z + 0.09, 0.035, b - a, 0.18, "566663");
    for (let j = 0; j < 6; j++) {
      const v = s * (a + (b - a) * j / 5);
      rod([x,v,z+1.2], [x,v,z+1.76], 0.047, "51616b", 6);
    }
    rod([x,s*a,z+1.76], [x,s*b,z+1.76], 0.075, "697e88", 6, 12);
    box(x, y, z+4.81, 0.38, b-a, 0.64, "ede9dd");
    if (f >= endRoom.floors) return;
    // Short returns beside the classroom doors. Leave the entire approach open.
    const cx = 66 - endRoom.center, hw = 8.4 * endRoom.scale;
    for (const [u, v] of [[-7.04, cx-hw], [cx+hw,6.08]]) {
      box((u+v)/2, s*20.12, z+2.5, v-u, 0.32, 5, "eae7dc");
      box((u+v)/2, s*19.94, z+0.74, v-u, 0.045, 1.48, "bdcec3", 7);
    }
    box(-0.49, s*19.83, z+4.757, 13.19, 0.42, 0.56, "e7e5dc");
    stairSign("floor"+f, cx, 19.59*s, z+4.35, 1.23, 0.66, -2*s);
    stairLight(-0.05, 17.88*s, z+4.75);
  }
  function crossingHall(mirror, withRooms = false) {
    const { lower, upper, half, end, width, steps } = crossStair;
    const up = 66 - lower,
      down = 66 - upper,
      mid = (up + down) / 2,
      span = upper - lower + width;
    // The two returning flights meet on a single, full-width landing.
    box(0.018, 0, 26.074, 12.41, 39.44, 0.36, "e1e1d8");
    box(0, 0, -0.148, 12.38, 39.42, 0.294, "c8c7ba", 2);
    box(-3.6, 0, -0.147, 7.42, 20.56, 0.296, "d8d3c3", 2);
    for (const s of [-1, 1]) {
      if (withRooms) {
        box(-0.48, 19.766*s, 23.53, 13.12, 0.19, 4.82, "ebe9dc");
        box(5.88, s * (8.88+endRoom.railStart)/2, 13.04, 0.14, endRoom.railStart-8.88, 26.3, "f1efe5");
      } else {
        box(-0.48, 19.766 * s, 12.97, 13.12, 0.19, 26.15, "ebe9dc");
        box(5.88, s * 14.3, 13.04, 0.14, 10.84, 26.3, "f1efe5");
      }
      box(-5.8, s * 13.04, 13, 0.164, 5.71, 26.11, "ecebe2");
      for (let x of [-5.87, 5.42])
        for (let y of [10.29, 15.8]) {
          box(x, s * y, 13.06, 0.52, 0.52, 26.22, "e4e1d7", 7);
        }
    }
    for (let f = 0; f < 5; f++) {
      const z = f * floorH;
      hallPerimeter(f);
      for (let s of [-1, 1]) {
        const face = -s * 2;
        const n = s * (mirror ? -1 : 1) > 0;
        if (f) {
          box(-0.015, (end + 19.7) * 0.5 * s, z - 0.169, 12.09, 19.7 - end, 0.338, "d9d5c6", 2);
          box(-6.62, 17.89 * s, z - 0.17, 1.3, 3.64, 0.34, "d9d5c6", 2);
          balustrade(-5.77, s * end, z, -5.192, s * end, z, 3);
        }
        if (withRooms) corridorEnd(s, z, f);
        if (!withRooms || f >= endRoom.floors) {
        box(-0.49, s * 19.633, z + 0.74, 13.19, 0.102, 1.48, "bdcec3", 7);
        box(-0.49, s * 19.552, z + 1.51, 13.19, 0.09, 0.074, "728c86");
        box(-0.49, s * 19.554, z + 0.103, 13.19, 0.091, 0.205, "586e68");
        stairSign(n ? "northEnd" : "southEnd", -0.95, 19.495 * s, z + 2.61, 3.87, 1.18, face);
        stairSign("floor" + f, 2.07, 19.495 * s, z + 2.61, 1.49, 1.02, face);
        for (let a of [-1, 1]) {
          box(4.97 * a, s * 19.55, z + 2.89, 0.136, 0.19, 2.81, "987248", 1);
          box(4.97 * a, s * 19.398, z + 2.89, 0.086, 0.066, 2.3, "fff3c8", 4);
        }
        }
        box(-2.618, s * (end + 0.183), z + 4.54, 6.93, 0.379, 0.88, "e1dfd7");
        stairSign(f === 4 ? "floor4" : "higher", up, (end + 0.422) * s, z + 4.52, 2.124, 0.686, s * 2);
        stairSign(f ? "lower" : "floor0", down, (end + 0.422) * s, z + 4.52, 2.124, 0.686, s * 2);
        stairLight(-1.28, 14.72 * s, z + 4.723);
        stairLight(-0.48, 10.896 * s, z + 4.728);
        // On the top and bottom floors there is no flight in the opposite direction.
        if (!f || f === 4) {
          const x = f ? up : down;
          balustrade(x - width / 2, end * s, z, x + width / 2, end * s, z, 11);
        }
        if (f < 4) {
          stairFlight(up, end * s, half * s, z, width, steps);
          stairFlight(down, half * s, end * s, z + floorH / 2, width, steps);
        }
      }
      // A single landing joins all four flights, with rails only on its open sides.
      if (f < 4) {
        const h = z + floorH / 2;
        box(mid, 0, h - 0.101, span, half * 2, 0.202, "d7d3c3", 2);
        for (let s of [-1, 1]) {
          const x = mid + s * (span / 2 - 0.065);
          balustrade(x, -half, h, x, half, h, 21);
          box(x, 0, h - 0.064, 0.098, half * 2, 0.22, "929e98");
          stairSign("mid" + f, x - 0.096 * s, 0, h + 0.811, 1.76, 0.84, -s);
          stairSign("mid" + f, x + 0.096 * s, 0, h + 0.811, 1.76, 0.84, s);
        }
        for (let x of [up, down])
          for (let s of [-1, 1]) {
            box(x, s * (half - 0.258), h + 0.003, 2.55, 0.048, 0.01, "657d76");
          }
      }
      if (f === 4) {
        box(mid, 0, z + 4.69, 6.39, 0.39, 0.71, "d2d7ca");
        stairLight(mid, 0, z + 4.25);
      }
    }
    for (let x of [0.417, -5.183]) {
      const s = x > 0 ? 1 : -1;
      for (let j of [-1, 1]) {
        box(x, j * 2.527, 1.21, 0.262, 0.29, 2.42, "9caea3", 7);
        box(x, j * 2.527, 0.14, 0.312, 0.324, 0.28, "566364");
      }
    }
    for (let s of [-1, 1]) {
      box(5.805, s * 5.396, 2.328, 0.126, 5.2, 4.656, "ebebdf");
      box(5.693, s * 5.396, 0.74, 0.168, 5.2, 1.48, "b7cfc6", 7);
      box(5.785, s * 8.468, 13.1, 0.18, 0.62, 26.32, "d7d8cd", 7);
      box(5.868, s * 8.99, 2.4, 0.205, 2.31, 4.8, "ebe8dc");
      stairSign("crossTitle", -5.94, s * 13.262, 2.79, 3.88, 1.25, -1);
    }
    // Edge of the courtyard opening and landing fascia.
    for (let j of [-1, 1]) {
      box(-6.167, 10.14 * j, 13.11, 0.634, 0.456, 26.22, "e3dfd5", 7);
      box(-6.506, 10.14 * j, 13.11, 0.052, 0.509, 26.22, "8c9c90");
    }
    box(-6.163, 0, 25.53, 0.616, 20.45, 1.03, "e6e2d8", 7);
    stairSign("crossTitle", -6.515, 0, 25.489, 3.5, 1.05, -1);
  }
  function stairs(mir = 1) {
    for (let h of [-1, 1]) {
      box(h * 2.733, 0.594, 12.95, 0.19, 13.12, 26.1, white);
      for (let j = 0; j < 5; j++) {
        const z = j * floorH;
        box(h * 2.617, 4.893, z + 0.783, 0.072, 4.33, 1.56, "bfcdc3", 7);
        box(h * 2.61, 4.893, z + 1.57, 0.076, 4.33, 0.054, "668479");
        stairSign("floor" + j, h * 2.53, 4.875, z + 2.61, 1.39, 0.961, -h * mir);
      }
    }
    box(0, -6.137, 12.85, 5.56, 0.22, 26.3, "e8e4db");
    box(0, -1.5, 25.93, 5.57, 11.01, 0.34, "eeece6");
    for (let f = 0; f < 5; f++) {
      const z = f * floorH;
      box(0, 5.227, z - 0.15, 5.661, 4.542, 0.301, "c6c7c1", 2);
      box(0, 6.83, z + 4.275, 5.594, 0.344, 1.205, white);
      box(0, 6.87, z + 3.67, 5.52, 0.48, 0.099, "77918d");
      stairLight(0, 5.299, z + 4.76);
      if (!f) box(1.422, -1.525, -0.133, 2.732, 8.987, 0.255, "babcb2");
      if (f === 4 || f === 0) {
        let x = f === 4 ? -1.34 : 1.34;
        balustrade(x - 1.284, 3.001, z, x + 1.284, 3.001, z, 10);
      }
      if (f === 4) continue;
      const h = z + 2.64;
      box(0, -4.523, h - 0.158, 5.56, 3.37, 0.316, "c4c6bc", 2);
      box(0, -5.926, h + 2.76, 3.611, 0.182, 1.98, "bcdcdc", 4);
      for (let j = -2; j <= 2; j++) box(j * 0.905, -5.803, h + 2.76, 0.068, 0.085, 2.084, frame);
      for (let j of [-1, 0, 1]) box(0, -5.8, h + 2.76 + j * 0.985, 3.683, 0.085, 0.068, frame);
      box(0, -5.877, h + 0.881, 5.3, 0.206, 1.76, "bfcdc3", 7);
      stairLight(0, -4.58, h + 4.768);
      stairFlight(-1.363, 2.96, -2.84, z, 2.54, 12);
      stairFlight(1.363, -2.84, 2.96, h, 2.54, 12);
    }
  }

  return { crossingHall, hallFurniture, hallGlass, stairs, stairSign };
}
export { createStairs };
