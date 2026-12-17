import type { School, Wing } from "../world/layout";
import { state } from "../core/state";
import { outdoorBlocked } from "../world/paths";
import { abs, clamp, min } from "../core/math";
import { schools, base, floorH, span, bays, columns, rows, wingAt, endRoom, sharesXinminPlan } from "../world/layout";

// X = distance from the avenue, D = distance north/south of the middle of this courtyard.
// Both halves share the same dimensions with the stair mesh below.
const crossStair = { lower: 66.88, upper: 69.84, half: 2.64, end: 8.28, width: 2.81, steps: 14 };
// Hall coordinates are relative to the stair centre. Use the same dimensions for walking and rendering.
const hallLayout = {
  wallX: 0.79,
  wallThickness: 0.26,
  trimDepth: 0.03,
  entranceHalfWidth: 2.54,
  shelfX: 2.1,
  shelfY: 6.96,
  shelfWidth: 2.26,
  shelfDepth: 0.61,
  tableX: 3.18,
  tableY: (f: number) => (f ? 1.57 : 3.95),
  tableWidth: 1.42,
  tableLength: 2.58,
  chairX: 0.85,
  chairY: 0.635,
  aisleX: 4.99,
};
function hallBlocked(X: number, D: number, f: number) {
  const h = hallLayout,
    x = 66 - X,
    pad = 0.29 / state.campusScale;
  if (abs(x - h.shelfX) < h.shelfWidth / 2 + pad && abs(D - h.shelfY) < h.shelfDepth / 2 + pad)
    return true;
  const u = abs(x - h.tableX),
    v = abs(D - h.tableY(f));
  if (u < h.tableWidth / 2 + pad && v < h.tableLength / 2 + pad) return true;
  return abs(u - h.chairX) < 0.34 + pad && abs(v - h.chairY) < 0.34 + pad;
}
function schoolAt(x: number, y: number) {
  const X = abs(x);
  if (X < 59.9 || X > 140.6) return null;
  return schools.find(school => {
    const [, side, cy] = school;
    return side*x > 0 && abs(cy-y) <= 34.4 &&
      (X <= 132.96 || (sharesXinminPlan(school) && y > cy + 16));
  });
}
function stairFloor(from: number, fraction: number) {
  const story = clamp(Math.round((from - base) / floorH - fraction), 0, 3);
  return base + (story + fraction) * floorH;
}
const storey = (z: number) => clamp(Math.round((z - base) / floorH), 0, 4);
function crossingFloor(X: number, D: number, from: number) {
  const k = storey(from),
    z = base + k * floorH,
    { lower, upper, half, end, width } = crossStair;
  // Door on the avenue and clear ground-floor passage underneath the shared landing.
  if (X < 60.42) return !k && D < 2.42 ? 0.64 : null;
  if (D > 19.57) return null;
  // Apply the wall footprint from either side, including the two end corners.
  const { wallX, wallThickness, trimDepth, entranceHalfWidth } = hallLayout;
  const pad = 0.29 / state.campusScale;
  const passage = !k && from < base + 1.16 && D < entranceHalfWidth - pad;
  if (!passage && D < end + pad && abs(66 - X - wallX) < wallThickness / 2 + trimDepth + pad)
    return null;
  if (D >= end) {
    if (X > 71.42 && D < 16.8) return null;
    return z;
  }
  if (X < 66 - wallX) return hallBlocked(X, D, k) ? null : z;
  if (passage && D < half - 0.4) return base;
  if (D <= half) {
    if (X < lower - width / 2 + 0.298 || X > upper + width / 2 - 0.298) return null;
    return stairFloor(from, 0.5);
  }
  const t = clamp((end - D) / (end - half), 0, 1) * 0.5;
  if (abs(X - lower) < width / 2 - 0.26) return stairFloor(from, t);
  if (abs(X - upper) < width / 2 - 0.26) return stairFloor(from, 1 - t);
  return null;
}
function smallClassFloor(X: number, D: number, f: number, dir: number) {
  const z = base + floorH*f;
  const x = dir * (endRoom.center-X)/endRoom.scale, y = 27-D;
  if (Math.abs(x) > 7.86 || y < -6.02) return null;
  if (y > 6.27) return abs(abs(x)-endRoom.door) <= 0.41 ? z : null;
  if (abs(x)>7.13 && y>4.96) return null;
  if (x < -7.45 || x > 7.45 || (x < -5.23 && abs(y)<1.83)) return null;
  const pad = 0.29 / state.campusScale;
  if (endRoom.rows.some(r => x > r-0.36-pad/endRoom.scale && x < r+1.15+pad/endRoom.scale)
      && endRoom.columns.some(c => abs(c-y) < 0.50+pad)) return null;
  return z + (x < -5.23 && abs(y)<4.69 ? 0.18 : 0);
}
function connectorFloor(X: number, dy: number, from: number, school: School) {
  const D = abs(dy);
  if (sharesXinminPlan(school) && X < 73.21 && D >= endRoom.railStart - 0.22) {
    const f = storey(from);
    if (X < endRoom.railX + 0.18 + 0.29/state.campusScale) return null;
    if (D > 19.57) return f < endRoom.floors ? smallClassFloor(X,D,f,dy<0 ? 1 : -1) : null;
  }
  if (X < 73.21 && D <= 20) return crossingFloor(X, D, from);
  if (!sharesXinminPlan(school) && X >= 126.05 && D < 16.6) {
    // Both corner stairwells lead to the covered outside gallery.
    if (D > 15.5) {
      if (X < 126.31 || X > 128.46) return null;
    } else if (X < 127.75 || X > 132.14) return null;
    return base + storey(from) * floorH - 0.07;
  }
  return undefined;
}
const stairsX = 125.995,
  gymIn = (x: number, y: number) => abs(x - 219) < 31.5 && y > -10.98 && y < 76.6;
function schoolFloor(w: Wing, X: number, y: number, from: number) {
  const k = clamp(Math.round((from - base) / floorH), 0, 4),
    z = base + floorH * k;
  if (y < -6.36) return null;
  if (y > 10.4) {
    if (k > 0 || !(abs(X - 75.45) < 1.31 || abs(X - 120.55) < 1.31 || abs(X - 127.32) < 1.1))
      return null;
    return y > 11.04 ? 0.23 : base;
  }
  if (X < 73.21 || X > 128.45) return null;
  if (y > 7.39) {
    if (y > 10.08 && abs((X - 72.8) / (span(k) / 2) - Math.round((X - 72.8) / (span(k) / 2))) < 0.09)
      return null;
    return z;
  }
  if (X > 123.2) {
    if (X < 123.68) return null;
    if (y > 3.39) return z;
    if (y < -5.83) return null;
    if (y < -3.13) return base + floorH * (clamp(Math.round((from - base) / floorH - 0.5), 0, 3) + 0.5);
    if (abs(X - stairsX) < 0.46) return null;
    const t = clamp((2.96 - y) / 5.8, 0, 1) * 0.5;
    let level = X < stairsX ? t : 1 - t;
    let floor = clamp(Math.round((from - base) / floorH - level), 0, 3);
    if (y > 2.65 && ((k === 4 && X < stairsX) || (k === 0 && X > stairsX))) return null;
    return base + floorH * (floor + level);
  }
  let c = clamp(Math.floor((X - 72.8) / span(k)), 0, bays(k) - 1),
    x = ((X - 72.8) / span(k) - c - 0.5) * 16.8 * w.side * w.dir;
  if (abs(x) > 7.93) return null;
  if (y > 6.29) {
    if (min(abs(x + w.flip * 6.84), abs(x - w.flip * 6.84)) > 0.797 - 0.218 / state.campusScale)
      return null;
    return z;
  }
  if (y > 5.05 && min(abs(x + w.flip * 7.64), abs(x - w.flip * 7.64)) < 0.31) return null;
  if (k === 0) {
    if (abs(x) > 6.96 && abs(y) < 4.88) return null;
    const work = abs(abs(x) - 3.54),
      row = abs(abs(y) - 2.071);
    if (
      (work < 1.53 && row < 2.36) ||
      (work < 2.52 && min(abs(abs(y) - 1.031), abs(abs(y) - 3.111)) < 0.75) ||
      (abs(x) < 2.74 && y > 5.54)
    )
      return null;
    if ((x < -6.2 && y < -4.93) || (x > 6.55 && y < -5.1)) return null;
    return z;
  }
  if (k === 4 && c === 1) return z;
  if ((x < -7.45 && abs(y) < 4.55) || (x > 7.53 && abs(y) < 5.5)) return null;
  if (x > -6.98 && x < -5.34 && abs(y) < 1.67) return null;

  if (
    x > -5.1 &&
    x < 6.49 &&
    columns.some((q) => abs(y - q) < 0.48 + 0.24 / state.campusScale) &&
    rows.some((q) => abs(x - q - 0.16) < 0.56 + 0.24 / state.campusScale)
  )
    return null;
  return z + (x < -5.23 && abs(y) < 4.69 ? 0.18 : 0);
}
function floorAt(x: number, y: number, from: number) {
  if (!state.ground) return from;
  if (x < -350 || x > 340 || y < -395 || y > 414) return null;
  if (from < 2 && outdoorBlocked(x,y)) return null;
  if (gymIn(x, y)) {
    const X = abs(x - 219),
      Y = y - 33,
      level = from - 5.74;
    if (X > 29.7 || Y > 42.1 || (Y < -42.02 && X > 1.65)) return null;
    const stair = abs(X - 10.5) < 1.27;
    if (Y < -19) {
      if (X < 2.75 && level < 1.12) return 5.74; // entry under the stands
      if (Y > -24.98 && !stair) return Y > -23.42 && level < 0.66 ? 5.74 : null;
      if (Y < -41.65 || X > 28.55) return null;
      if (!stair && Y > -25.37) return null;
      if (Y > -25) return 5.74 + 0.28 * Math.ceil((-19 - Y) / 0.4);
      let h = clamp((-27 - Y) / 1.17, 0, 12);
      return 9.94 + 0.675 * (stair ? Math.ceil(h * 3) / 3 : Math.ceil(h));
    }
    if (Y > 32.1) {
      if (abs(X - 13.6) < 1.14 && Y < 35.6) return 5.74 + 0.2 * clamp(Math.ceil((Y - 32.1) / 0.5), 0, 7);
      if (Y > 33.22 && Y < 35.5) return null;
      if (Y >= 35.5) return X < 14.31 && Y < 41.3 && (Y > 36.4 || X > 13.08 || X < 10.06) ? 7.14 : null;
    }
    if ((abs(Y - 15) < 1.71 && X > 23.65 && X < 27.75) || (X > 28.04 && Y > -18 && Y < 31)) return null;
    if (abs(X - 11.28) < 0.42 && abs(Y + 8.5) < 5.12) return null;
    return 5.74;
  }
  if (abs(x - 219) < 15.4 && y <= -10.98 && y >= -29.1) {
    if (abs(x - 219) > 14.56) return null;
    return 0.21 + 5.53 * clamp((y + 29.06) / 13.06, 0, 1);
  }
  if (y > 238 && y < 264 && abs(x) < 4.1) {
    const h = [4.01, 3.96, 3.81, 3.58, 3.28, 2.93, 2.54, 2.12, 1.69, 1.27, 0.86, 0.48, 0.15, 0.15];
    const a = abs(y - 251),
      b = Math.floor(a);
    return h[b] + (h[b + 1] - h[b]) * (a - b);
  }

  const school = schoolAt(x, y);
  if (school) {
    const h = connectorFloor(abs(x), y - school[2], from, school);
    if (h !== undefined) return h;
  }
  if (school && sharesXinminPlan(school) && abs(x) > 127.47) {
    // Work in the original west-link coordinates, including the fifth-floor washbasins.
    const link = xinminLink(-abs(x), y - school[2] + 80, from);
    if (link !== undefined) return link;
  }
  const w = wingAt(x, y);
  if (w) {
    const X = w.side * x,
      Y = (y - w.y) * w.dir;
    if ((Y > 10.4 && Y < 11.43) || (Y >= -7.4 && Y <= 10.4)) return schoolFloor(w, X, Y, from);
  }
  const n = state.ground[Math.round((y + 410) * 4) * 3000 + Math.round((x + 390) * 4)];
  return n === 255 ? null : n / 32;
}
function xinminLink(x:number, y:number, from:number) {
  if (x < -127.47 && x > -141 && y > 59.7 && y < 114.35) {
    const level = clamp(Math.round((from - base) / floorH), 0, 4),
      z = base + level * floorH;
    if (abs(from - z) < 1.38) {
      if (y <= 96.75 && x >= -132.06 && y > 60.02) return z;
      if (y > 96 && y < 100.18 && x >= -132.05 && level !== 4) return z;
      if (level === 4) {
        if (x < -140.01 || y > 113.51) return null;
        if (y > 96.6 && y < 100.38) {
          if (x > -136.6 && x < -130.8 && y > 99.31) return null;
          return z;
        }
        if (y >= 100.38 && x > -140.01 && x < -138.76) return z;
        if (y >= 104.99 && x <= -129.09) return z;
        if (y >= 100.38 && y < 102.17 && min(abs(x + 137.29), abs(x + 130.11)) < 0.64) return z;
        if (y > 96.28 && x < -128.63) return null;
      }
    }
  }
}

export { schoolAt, floorAt, crossStair, hallLayout, gymIn };
