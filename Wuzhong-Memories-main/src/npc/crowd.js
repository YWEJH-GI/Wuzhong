import { ourRoom, rows, columns, span, mainRoom, studentsByClass, rooms } from "../world/layout";
import { halfHeight } from "../core/projection";
import { state } from "../core/state";
import { book, bubble } from "../core/dom.js";
import { abs, plus, dot, sin, cos, PI, hypot, clamp, atan2, min } from "../core/math";
import { metric, F, R, U } from "../core/camera";
import { names, roster, balconyY, classOne, classDesks, staff } from "./roster.js";
import { floorAt } from "../physics/floors";

const pupils = [],
  routes = [];
let randomState = 20210429;
function lottery() {
  randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0;
  return randomState / 4294967296;
}
function pupil(props) {
  const id = pupils.length;
  const p = {
    id,
    phase: lottery() * 6.28,
    hair: [0, 1, 2, 3, 0, 4, 1][Math.floor(lottery() * 7)],
    glasses: lottery() < 0.32,
    skin: Math.floor(lottery() * 4),
    height: 0.93 + 0.075 * lottery(),
    ...props,
  };
  pupils.push(p);
  return p;
}
const one = ourRoom,
  faces = [],
  friends = [],
  deckZ = one.z;

const cap = document.createElement("div");
cap.style.cssText = "pointer-events:none;position:fixed;inset:0;z-index:2;overflow:hidden";
document.body.append(cap);
function tagFriend(p) {
  const el = document.createElement("span");
  el.textContent = p.name;
  el.hidden = true;
  el.style.cssText =
    "position:absolute;transform:translate(-50%,-100%);background:rgba(19,39,48,.77);border:1px solid #ffffff40;color:#fff;border-radius:12px;padding:3px 9px;font:500 12px system-ui;white-space:nowrap";
  cap.append(el);
  p.label = el;
}

function nameTags() {
  const k = (innerHeight * 0.5) / halfHeight(state.fov),
    taken = [];
  const hide =
    document.body.classList.contains("clean") ||
    state.talking ||
    book.open ||
    abs(state.eye[2] - deckZ - 2) > 2.35;
  if (state.nearTeacher && !bubble.hidden) {
    const rect = bubble.getBoundingClientRect();
    taken.push([rect.left + rect.width / 2, rect.bottom, rect.width / 2, rect.height]);
  }
  for (const p of friends) {
    const el = p.label;
    if (!el) continue;
    el.hidden = true;
    if (hide || (!state.showPupils && !p.entry) || (p.entry && state.nearTeacher?.a === p.entry))
      continue;
    const a = metric(plus(p.pos, state.eye, -1));
    a[2] += p.seat ? 2.28 : 2.74;
    const d = dot(a, F());
    if (d < 0.32 || d > 19 || !sameSpace(p)) continue;
    const x = innerWidth / 2 + (k * dot(a, R())) / d;
    let y = innerHeight / 2 - (k * dot(a, U())) / d;
    if (x < 28 || x > innerWidth - 28) continue;
    while (taken.some(([X, Y, w, h]) => abs(X - x) < w + 33 && y > Y - h - 3 && y - 25 < Y)) y -= 27;
    if (y < (state.active ? 30 : 100) || y > innerHeight) continue;
    taken.push([x, y, 31, 24]);
    el.style.left = x + "px";
    el.style.top = y + "px";
    el.hidden = false;
  }
}

for (let [i, name] of names.entries()) {
  const [row, col] = roster[i],
    girl = i >= 5 && i <= 8,
    chair = [one.x - rows[row] - 0.678, one.y - columns[col]],
    aisle = col === 3 || col === 4 ? 107 : col < 3 ? 109.935 : col === 7 ? 101.28 : 104.065;
  const dest = [i < 5 ? -139.77 + 0.026 * sin(i * 2.71) : -137.46 + 0.42 * sin(i * 1.93), balconyY[i]];
  const path = [
    chair,
    [chair[0], aisle],
    [-121.64, aisle],
    [-121.64, 98.25],
    [-139.37, 98.25],
    [-139.37, 105.27],
    [-138.55, 105.27],
    [-138.55, balconyY[i]],
    dest,
  ];
  const p = pupil({
    name,
    room: one,
    seat: i >= 5,
    pose: i >= 5 ? "notes" : "standing",
    portrait: i < 5 ? 40 + i : i === 5 ? 0 : null,
    hair: girl ? [2, 3, 4, 2][i - 5] : i % 2,
    glasses: girl ? i === 7 : true,
    height: 0.974 + 0.055 * cos(i * 4),
    dir: i < 5 ? -1.36 : PI / 2,
    kit: ["28574f", "263649", null, null, "bfd1bd"][i],
    pos: [...(i < 5 ? dest : chair), deckZ],
    stride: 0,
    path,
  });
  p.stops = [0];
  for (let j = 1; j < path.length; j++)
    p.stops.push(p.stops[j - 1] + hypot(...plus(path[j], path[j - 1], -1)));
  p.distance = p.stops.at(-1);
  p.at = i < 5 ? p.distance : 0;
  p.sign = i < 5 ? -1 : 1;
  p.pause = i < 5 ? 23 + 12 * i : 12 + (i - 5) * 10;

  const entry = classOne.find((q) => q.name === name);
  if (entry) {
    p.entry = entry;
    entry.actor = p;
    entry.pos = p.pos;
  }
  if (name) tagFriend(p);
  friends.push(p);
}

function movingFriends(dt) {
  for (const [i, p] of friends.entries()) {
    if (p.lookUntil > state.timeNPC || (!state.showPupils && !p.entry)) continue;
    p.pause -= dt;
    if (p.pause <= 0) {
      const prev = p.at;
      p.at = clamp(prev + dt * 3.29 * p.sign, 0, p.distance);
      p.walking = true;
      p.seat = false;
      p.pose = "walk";
      let j = 1;
      while (p.at > p.stops[j]) j++;
      const A = p.path[j - 1],
        B = p.path[j],
        u = (p.at - p.stops[j - 1]) / (p.stops[j] - p.stops[j - 1]);
      p.dir = atan2((B[0] - A[0]) * p.sign, (B[1] - A[1]) * p.sign);
      p.pos[0] = A[0] + (B[0] - A[0]) * u;
      p.pos[1] = A[1] + (B[1] - A[1]) * u;
      if (j === 5) p.pos[1] += 0.39 * p.sign * sin(PI * u);
      if (j === 6) p.pos[0] += 0.22 * p.sign * sin(PI * u);
      p.stride += abs(prev - p.at) * 4.46;
      if (p.at === 0 || p.at === p.distance) {
        p.sign = -p.sign;
        p.pause = 31 + lottery() * 47;
        p.walking = false;
        p.seat = p.at === 0;
        p.pose = p.seat ? "notes" : "standing";
      }
    }
    p.rail = i < 5 && !p.walking && !p.seat;
    if (!p.rail) p.turn = 0;
    if (p.seat) p.dir = PI / 2;
    else if (!p.walking) {
      const other = friends
        .filter((q) => q !== p && !q.walking && !q.seat)
        .sort((a, b) => abs(a.pos[1] - p.pos[1]) - abs(b.pos[1] - p.pos[1]))[0];
      if (p.rail) {
        const peer = [1, 0, 3, 2, 3][i],
          q = friends[peer],
          partner = !q.walking && !q.seat ? q : other;
        const phase = state.timeNPC * 0.94 + (i < 2 ? 1 : 2.7) + 0.2 * i;
        const turn = partner
          ? Math.sign(partner.pos[1] - p.pos[1]) * 1.23 * clamp(0.39 + 0.77 * sin(phase), 0, 1)
          : 0.13;
        p.turn = (p.turn ?? 0) + (turn - (p.turn ?? 0)) * min(1, dt * 4.3);
        p.dir = -PI / 2 + p.turn * 0.12;
        p.pose = "rail";
        continue;
      }
      const chat = (state.timeNPC + (i >> 1) * 3) % 16 < 9;
      p.dir =
        chat && other ? atan2(other.pos[0] - p.pos[0], other.pos[1] - p.pos[1]) : -1.37 + 0.09 * cos(i);
      p.pose = chat ? "standing" : "sunset";
    }
  }
}

function placeClass(room, total) {
  let order = Array.from({ length: 64 }, (_, i) => i);
  for (let i = 63; i > 0; i--) {
    const j = Math.floor(lottery() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  if (room === one)
    order = order.filter((i) => !classDesks.has(i) && !roster.some(([r, c]) => i === 8 * r + c));
  order = order.slice(0, total).sort((a, b) => a - b);
  order.forEach((i, j) => {
    const col = i % 8,
      row = Math.floor(i / 8),
      d = room.w.dir;
    pupil({
      seat: true,
      room,
      pose: total === 44 && j === 10 ? "ask" : lottery() < 0.55 ? "notes" : "listen",
      pos: [
        room.x + ((d * span(room.f)) / 16.8) * (rows[row] + 0.678),
        room.y + d * columns[col],
        room.z,
      ],
      dir: (-d * PI) / 2,
      variant: (row * 5 + col) % 3,
    });
  });
}
placeClass(mainRoom, 44);
for (const [n, count] of [
  [29, 37],
  [28, 12],
  [1, 39],
  [2, 38],
  [3, 13],
  [14, 22],
])
  placeClass(studentsByClass[n], count);
for (const r of rooms) if (r.f === 2 && r.c === 1 && r.w.building > 1) placeClass(r, 14);
function lane(x, y, X, Y, n, z = 0, options = {}) {
  for (let i = 0; i < n; i++) {
    const dist = hypot(X - x, Y - y);
    const p = pupil({
      seat: false,
      dir: atan2(X - x, Y - y),
      pos: [x, y, z],
      pose: "walk",
      stride: 0,
      bag: lottery() < 0.58,
      ...options,
    });
    p.route = {
      x,
      y,
      X,
      Y,
      z,
      dist,
      dx: (X - x) / dist,
      dy: (Y - y) / dist,
      speed: (options.run ? 3.63 : 1.54) * (0.94 + 0.09 * lottery()),
      u: ((i + 0.24) * dist) / n,
      dir: 1,
      hold: 0,
    };
    routes.push(p);
  }
}
for (let [y, h] of [
  [61.16, 0.47],
  [97.61, 0.47],
  [177.15, 0.47],
  [212.85, 0.47],
]) {
  lane(-119.5, y, -77.2, y, 3, h);
  lane(77.2, y, 119.5, y, 3, h);
}
lane(-119.5, 61.4, -79.2, 61.4, 3, 11.03);
lane(121, 213.45, 81, 213.45, 3, 21.59);
for (const side of [-1, 1]) {
  lane(46.15 * side, 45, 46.15 * side, 225, 7);
  lane(47.93 * side, 224, 47.93 * side, 36, 7);
  lane(76.32 * side, 67, 76.32 * side, 93, 2);
  lane(119.7 * side, 182, 119.7 * side, 208, 2);
  lane(2.48 * side, 170, 2.48 * side, 236, 4);
  lane(2.34 * side, 266, 2.34 * side, 335, 4);
  lane(1.6 * side, 33, 1.6 * side, 113, 5);
  lane(1.62 * side, 238, 1.62 * side, 264, 2);
  lane(168 * side, -84, 168 * side, 105, 6);
}
lane(-30, 12, 31, 12, 5);
lane(-30, -17, 31, -17, 5);
lane(-40, 80.54, -7, 80.54, 3);
lane(9, 80.37, 42, 80.37, 3);
lane(76.8, 192, 76.8, 206, 1);
lane(-86, 81.36, -63.7, 81.36, 2);
for (let [x, y, dir] of [
  [-101.86, 62.71, 1.56],
  [-86, 78.52, -1.56],
  [232.34, 32.18, -2.85],
  [67.8, 80, -0.6],
  [74.54, 197.37, 2.8],
  [-95.07, 175.97, -0.46],
]) {
  const z =
    y === 32.18 ? 5.74 : y === 175.97 ? 5.75 : y === 62.71 ? 0.47 : x > 60 && x < 69 ? 0.64 : 0.22;
  pupil({ pos: [x, y, z], dir, pose: "standing", bag: true });
}
function initCrowd() {
  for (const p of pupils) if (!p.route && !p.seat) p.pos[2] = floorAt(...p.pos) ?? p.pos[2];
  // Reject lanes that would walk through scenery. Keep only continuous stretches on the walk field.
  for (const p of routes) {
    const r = p.route,
      N = Math.ceil(r.dist / 0.21);
    let begin = 0,
      best = 0,
      lo = 0,
      prev = null;
    const point = (d) => floorAt(r.x + d * r.dx, r.y + d * r.dy, r.z);
    for (let j = 0; j <= N + 1; j++) {
      const z = j > N ? null : point((j * r.dist) / N);
      const blocked = z === null || (prev !== null && abs(prev - z) > 0.5);
      if (blocked) {
        if (j - begin > best) {
          best = j - begin;
          lo = begin;
        }
        begin = j + 1;
      }
      prev = z;
    }
    if (best < 15) {
      p.disabled = true;
      continue;
    }
    const dist = ((best - 1) * r.dist) / N,
      shift = (lo * r.dist) / N;
    r.x += r.dx * shift;
    r.y += r.dy * shift;
    r.u *= dist / r.dist;
    r.dist = dist;
    r.lateral = 0;
    // Give oncoming students separate sides of an aisle wherever the floor permits.
    r.width = 0.37;
    for (let j = 0; j <= Math.ceil(dist * 4); j++) {
      const d = min(j * 0.25, dist),
        a = point(d);
      for (let side of [-1, 1]) {
        const b = floorAt(r.x + r.dx * d + side * 0.37 * r.dy, r.y + r.dy * d - side * 0.37 * r.dx, r.z);
        if (b === null || a === null || abs(b - a) > 0.25) r.width = 0;
      }
    }
    p.pos = [r.x + r.u * r.dx, r.y + r.u * r.dy, floorAt(r.x + r.u * r.dx, r.y + r.u * r.dy, r.z)];
  }
}
function updatePeople(dt) {
  state.timeNPC += dt;
  movingFriends(dt);
  if (!state.showPupils) return;
  for (const p of routes) {
    if (p.disabled) continue;
    const r = p.route;
    const before = r.u;
    if (r.hold > 0) {
      r.hold -= dt;
      if (r.hold <= 0) r.dir *= -1;
    } else {
      let end = r.u + (dt * r.speed * r.dir) / state.campusScale;
      if (end < 0 || end > r.dist) {
        r.hold = 0.63;
        end = clamp(end, 0, r.dist);
      }
      const x = r.x + end * r.dx + r.lateral * r.dy,
        y = r.y + end * r.dy - r.lateral * r.dx;
      const blocked = ([X, Y, z]) =>
        abs(z - p.pos[2]) < 1 &&
        hypot(X - x, Y - y) < 0.84 / state.campusScale &&
        hypot(X - x, Y - y) < hypot(X - p.pos[0], Y - p.pos[1]);
      if (
        (state.mode === "walk" && blocked([state.eye[0], state.eye[1], state.feet])) ||
        staff.some((q) => blocked(q.pos))
      )
        r.hold = 0.4;
      else r.u = end;
    }
    const direction = atan2(r.dx * r.dir, r.dy * r.dir);
    p.dir += atan2(sin(direction - p.dir), cos(direction - p.dir)) * min(1, dt * 8);
    r.lateral += (r.width * r.dir - r.lateral) * min(1, dt * 5.5);
    p.pos[0] = r.x + r.u * r.dx + r.lateral * r.dy;
    p.pos[1] = r.y + r.u * r.dy - r.lateral * r.dx;
    const groundZ = floorAt(p.pos[0], p.pos[1], r.z);
    if (groundZ != null) p.pos[2] += (groundZ - p.pos[2]) * min(1, dt * 16);
    p.stride += abs(r.u - before) * state.campusScale * (p.run ? 3.36 : 4.45);
    p.walking = abs(r.u - before) > 0.00005;
  }
}
function bump(x, y, z) {
  for (const p of staff) {
    const [X, Y, Z] = p.pos;
    if (
      abs(z - Z) < 1 &&
      hypot(x - X, y - Y) < 0.697 / state.campusScale &&
      hypot(x - X, y - Y) < hypot(state.eye[0] - X, state.eye[1] - Y)
    )
      return true;
  }
  if (state.showPupils)
    for (let p of pupils) {
      if (
        p.entry ||
        p.seat ||
        p.disabled ||
        abs(p.pos[2] - z) > 1 ||
        abs(x - p.pos[0]) > 1 ||
        abs(y - p.pos[1]) > 1
      )
        continue;
      const [X, Y] = p.pos;
      if (
        hypot(x - X, y - Y) < 0.605 / state.campusScale &&
        hypot(x - X, y - Y) < hypot(state.eye[0] - X, state.eye[1] - Y)
      )
        return true;
    }
  return false;
}

function sameSpace(p) {
  const inside = ([x, y]) => abs(x - one.x) < 8.4 && abs(y - one.y) < 6.8;
  if (inside(state.eye) || inside(p.pos)) {
    const doorway = ([x, y]) => abs(x + 121.64) < 0.75 && abs(y - 100.2) < 2.5;
    return (inside(state.eye) && inside(p.pos)) || (doorway(state.eye) && doorway(p.pos));
  }
  if (p.pos[1] > 104 || state.eye[1] > 104) {
    if (p.pos[0] < -138.7 && state.eye[0] < -138.7 && min(state.eye[1], p.pos[1]) > 100) return true;
    return p.pos[0] < -128.7 && state.eye[0] < -128.7 && p.pos[1] > 104 && state.eye[1] > 104;
  }
  return abs(state.eye[1] - p.pos[1]) < 4.5;
}

export { bump, friends, sameSpace, faces, pupils, initCrowd, updatePeople, deckZ, nameTags };
