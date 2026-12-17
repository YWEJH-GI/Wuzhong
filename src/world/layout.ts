import { abs } from "../core/math";

export type School = [name: string, side: number, centerY: number];
const schools: School[] = [
  ["新民楼", -1, 80],
  ["至善楼", 1, 80],
  ["北侧教学楼", -1, 195],
  ["知行楼", 1, 195],
];
const wings = schools.flatMap(([name, side, cy], building) =>
  [1, -1].map((dir) => ({
    name,
    side,
    cy,
    building,
    dir,
    y: cy - 27 * dir,
    flip: -side * dir,
    wing: dir === 1 ? "南翼" : "北翼",
  })),
);
export type Wing = (typeof wings)[number];
// The first three buildings share a plan. The avenue is east of 新民楼 and west of 至善楼.
export const sharesXinminPlan = (school: School) =>
  school === schools[0] || school === schools[1] || school === schools[2];
export const endRoom = {
  center: 66.4, scale: 0.65, door: 6.84, floors: 4,
  rows: [-2.96, -0.36, 2.24, 4.84],
  columns: [-3.82, -2.75, -1.68, 1.68, 2.75, 3.82],
  railStart: 16.12, railEnd: 19.86, railX: 60.12,
};
const floorH = 5.28,
  base = 0.47,
  head = 2.29,
  columns = [-4.7, -3.69, -2.18, -1.17, 1.17, 2.18, 3.69, 4.7];
const rows = [-4.48, -3.05, -1.62, -0.19, 1.24, 2.67, 4.1, 5.53];
export const endRooms = wings.filter(w => sharesXinminPlan(schools[w.building])).flatMap(w =>
  Array.from({length: endRoom.floors}, (_, f) => ({
    w, f, x: w.side * endRoom.center, y: w.y, z: base + f * floorH,
    face: -w.side * w.dir, no: "小教室",
  }))
);
const wingAt = (x: number, y: number) =>
  wings.find((w) => x * w.side >= 72.38 && x * w.side <= 129.28 && abs(y - w.y) < 11.58);
const span = (f: number) => (f > 0 && f < 4 ? 12.6 : 16.8),
  bays = (f: number) => (f > 0 && f < 4 ? 4 : 3);
function classAt(w: Wing, c: number, f: number) {
  if (!f) return 0;
  if (w.building === 0) {
    if (f === 4) return (w.dir === 1 ? [29, 0, 30] : [2, 0, 1])[c];
    return (w.dir === 1 ? 17 + 4 * (f - 1) : 3 + 4 * (3 - f)) + c;
  }
  if (w.building === 1 && f === 1 && w.dir === -1 && c < 2) return 15 + c;
  return 0;
}
function numberAt(w: Wing, c: number, f: number) {
  const n = classAt(w, c, f);
  return !f
    ? "办公室"
    : f === 4 && c === 1
      ? "备用教室"
      : n
        ? n + "班"
        : String(100 * (f + 1) + (w.dir === 1 ? 1 : 1 + bays(f)) + c);
}
const rooms = wings.flatMap((w) =>
  Array.from({ length: 18 }, (_, i) => {
    const f = i < 3 ? 0 : i >= 15 ? 4 : 1 + Math.floor((i - 3) / 4),
      c = i < 3 ? i : i >= 15 ? i - 15 : (i - 3) % 4;
    return {
      w,
      c,
      f,
      x: w.side * (72.8 + (c + 0.5) * span(f)),
      y: w.y,
      z: base + f * floorH,
      no: numberAt(w, c, f),
    };
  }),
);
const studentsByClass: (typeof rooms)[number][] = Array(31);
for (const room of rooms) {
  const n = classAt(room.w, room.c, room.f);
  if (n) studentsByClass[n] = room;
}
const mainRoom = studentsByClass[30];

const ourRoom = studentsByClass[1];
const here = (x: number, y: number, z = 0) => [ourRoom.x - x, ourRoom.y - y, ourRoom.z + z];
const inOurWing = (w: Wing, c: number, f: number) =>
  w === ourRoom.w && c === ourRoom.c && f === ourRoom.f;

export {
  rooms,
  span,
  mainRoom,
  head,
  wings,
  here,
  studentsByClass,
  schools,
  base,
  floorH,
  bays,
  columns,
  rows,
  wingAt,
  classAt,
  ourRoom,
  numberAt,
  inOurWing,
};
