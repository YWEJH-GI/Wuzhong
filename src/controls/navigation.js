import { schoolAt, floorAt, crossStair, hallLayout } from "../physics/floors";
import { state } from "../core/state";
import {
  head,
  wingAt,
  schools,
  base,
  floorH,
  span,
  bays,
  rooms,
  wings,
  classAt,
  endRooms, sharesXinminPlan,
} from "../world/layout";
import { sin, PI, cos, abs, clamp, min, plus, atan2, hypot, max } from "../core/math";
import { $, cv, book } from "../core/dom.js";
import { shelfView, hallView, classList, views, aerial, flyViews, smallViews } from "../world/views.js";
import { unscale, F, metric, light, R, U } from "../core/camera";
import { bump } from "../npc/crowd.js";

function land() {
  let z0 = schoolAt(state.eye[0], state.eye[1]) ? state.eye[2] - head : 0;
  for (let r = 0; r <= 68; r++) {
    for (let j = 0, n = r ? Math.ceil(6.29 * r) : 1; j < n; j++) {
      const x = state.eye[0] + 0.55 * r * sin((j * 2 * PI) / n),
        y = state.eye[1] + 0.55 * r * cos((j * 2 * PI) / n);
      let z = floorAt(x, y, z0);
      if (z === null) continue;
      state.feet = z;
      state.eye = [x, y, z + head];
      return;
    }
  }
  state.eye = [0, 26, head + 0.14];
  state.feet = 0.14;
}
function jumpFloor(n) {
  if (state.mode !== "walk") return;
  const w = wingAt(state.eye[0], state.eye[1]),
    school = schoolAt(state.eye[0], state.eye[1]);
  if (
    school &&
    (abs(state.eye[0]) < 73.21 ||
      (abs(state.eye[0]) >= 126.05 &&
        (abs(state.eye[1] - school[2]) < 16.6 ||
          (sharesXinminPlan(school) && abs(state.eye[0]) > 128.7 && state.eye[1] > school[2]+16))))
  ) {
    const [, side, cy] = school;
    state.feet = base + floorH * n;
    if (abs(state.eye[0]) < 73.21) {
      const s = state.eye[1] >= cy ? 1 : -1;
      if (sharesXinminPlan(school) && abs(state.eye[1]-cy)>19.57) {
        const index = endRooms.findIndex(r => r.w.name===school[0] && r.w.dir===-s && r.f===n);
        if (index >= 0) return jump(smallViews[index]);
        state.eye = [side * 66.4, cy + s * 17.9, state.feet + head];
        state.yaw = -side * PI / 2;
        state.pitch = 0.06;
        $("loc").value = "";
      } else if (abs(state.eye[0]) < 66-hallLayout.wallX && abs(state.eye[1] - cy) < crossStair.end) {
        state.eye = [side * (66 - hallLayout.aisleX), cy + s * 6.08, state.feet + head];
        state.yaw = (s > 0 ? PI : 0) - side * s * 0.32;
        state.pitch = 0.11;
        if (school === schools[0]) $("loc").value = [58, 60, shelfView, hallView, 57][n];
      } else {
        state.eye = [
          side * (n === 4 ? crossStair.upper : crossStair.lower),
          cy + s * 11.97,
          state.feet + head,
        ];
        state.yaw = s > 0 ? PI : 0;
        state.pitch = n === 4 ? 0.421 : -0.12;
      }
    } else {
      state.feet -= sharesXinminPlan(school) ? 0 : 0.07;
      state.eye = [side * 129.97, cy, state.feet + head];
      state.yaw = 0;
      state.pitch = 0.025;
    }
    state.dirty = true;
    return;
  }
  if (!w) return;
  const c = clamp(Math.floor((state.eye[0] * w.side - 72.8) / span(n)), 0, bays(n) - 1);
  const room = rooms.find((r) => r.w === w && r.f === n && r.c === c);
  const current = floorAt(state.eye[0], state.eye[1], room.z);
  if (
    (state.eye[1] - w.y) * w.dir > 10.2 ||
    abs(state.eye[0]) > 123.2 ||
    current === null ||
    abs(current - room.z) > 0.3
  ) {
    state.eye = [w.side * 119.8, w.y + w.dir * 8.97, room.z + head];
    state.yaw = -w.side * 1.57;
    state.pitch = 0.04;
  }
  state.feet = floorAt(state.eye[0], state.eye[1], room.z) ?? room.z;
  state.eye[2] = state.feet + head;
  state.dirty = true;
  const desk = (state.eye[1] - w.y) * w.dir < 7;
  $("loc").value = desk
    ? n === 0 && w === wings[0] && c === 1
      ? "51"
      : (classList[classAt(w, c, n) - 1] ?? "")
    : "";
}
function hint() {
  document.body.dataset.mode = state.mode;
  $("note").innerHTML =
    state.mode === "orbit"
      ? "<span>拖动环视　右键平移　滚轮缩放</span>"
      : state.touchLook
        ? "<span>左侧摇杆移动　右侧滑动转向</span>"
        : "<b>点击画面" +
          (state.mode === "fly" ? "自由飞行" : "开始漫游") +
          "</b><span><kbd>WASD</kbd> 移动　<kbd>N</kbd> 师友录　" +
          (state.mode === "fly" ? "<kbd>Q E</kbd> 升降" : "<kbd>鼠标</kbd> 转向") +
          "　<kbd>Esc</kbd> 退出</span>";
}

function updateMotion() {
  const now = performance.now();
  let dt = clamp((now - state.lastInput) / 1000, 0, 0.24);
  state.lastInput = now;
  if (dt) move(dt);
}
function resetInput() {
  state.lastInput = performance.now();
  state.keys = {};
  state.ptr = {};
  state.edgeTurn = [0, 0];
  state.touchStick = [0, 0];
  $("knob").style.transform = "";
}
function play(enabled, fallback = false) {
  resetInput();
  state.active = enabled;
  state.soft = enabled && fallback;
  document.body.classList.toggle("playing", enabled);
  document.body.classList.toggle("soft", state.soft);
  state.dirty = true;
}
function release() {
  state.locking = false;
  if (document.pointerLockElement === cv) document.exitPointerLock();
  play(false);
}
function start() {
  if (
    state.talking ||
    book.open ||
    state.mode === "orbit" ||
    state.active ||
    state.locking ||
    document.body.classList.contains("offline") ||
    $("gallery").open
  )
    return;
  document.activeElement?.blur();
  if (state.touchLook) return;
  state.locking = true;
  const fallback = () => {
    if (state.locking && document.hasFocus() && state.mode !== "orbit") {
      state.locking = false;
      play(true, true);
    }
  };
  try {
    if (!cv.requestPointerLock) {
      fallback();
      return;
    }
    const task = cv.requestPointerLock();
    if (task?.catch) task.catch(fallback);
  } catch (e) {
    fallback();
  }
}
document.addEventListener("pointerlockchange", () => {
  const owned = document.pointerLockElement === cv;
  if (owned && (!state.locking || state.mode === "orbit" || $("gallery").open)) {
    release();
    return;
  }
  state.locking = false;
  play(owned);
});
document.addEventListener("pointerlockerror", () => {
  if (state.locking) {
    state.locking = false;
    play(true, true);
  }
});
function rotate(dx, dy) {
  if (!Number.isFinite(dx + dy) || abs(dx) > 1800 || abs(dy) > 1450) return;
  const speed = 0.00242 * clamp(state.fov / 67, 0.32, 1.45);
  state.yaw += dx * speed;
  state.pitch = clamp(state.pitch + dy * speed, -1.515, 1.515);
  state.dirty = true;
}
document.addEventListener("mousemove", (e) => {
  if (!state.active) return;
  rotate(e.movementX, e.movementY);
  if (state.soft)
    state.edgeTurn = [
      e.clientX < 5 ? -1 : e.clientX > innerWidth - 6 ? 1 : 0,
      e.clientY < 5 ? -1 : e.clientY > innerHeight - 6 ? 1 : 0,
    ];
});
function setMode(m) {
  if (m === "orbit" && state.active) release();
  state.mode = m;
  state.dirty = true;
  for (let t of ["walk", "fly", "orbit"]) {
    $(t).classList.toggle("on", m === t);
    $(t).setAttribute("aria-pressed", String(t === m));
  }
  if (m === "orbit") {
    state.dist = min(state.dist, state.eye[2] > 36 ? 1450 : 35);
    state.focus = plus(state.eye, unscale(F()), state.dist);
  }
  hint();
}
function jump(i) {
  if (state.active || state.locking) release();
  resetInput();
  let v = views[i];
  $("loc").value = i;
  state.eye = v.slice(1, 4);
  state.focus = v.slice(4, 7);
  let [x, y, z] = metric(plus(state.focus, state.eye, -1));
  state.yaw = atan2(x, y);
  state.pitch = atan2(-z, hypot(x, y));
  state.dist = hypot(x, y, z);
  state.fov = v[8];
  if (innerWidth < innerHeight) state.fov = min(94, state.fov * 1.36);
  state.feet = state.eye[2] - head;
  light(v[7]);
  setMode(aerial.has(i) ? "orbit" : i >= 35 && !flyViews.has(i) ? "walk" : "fly");
}
for (let t of ["walk", "fly", "orbit"])
  $(t).onclick = (e) => {
    const prev = state.mode;
    if (t === "walk" && prev !== "walk") {
      if (prev === "orbit" && state.eye[2] > 60) state.eye = [state.focus[0], state.focus[1], 2.8];
      land();
      state.pitch = clamp(state.pitch, -0.35, 0.3);
      state.fov = innerWidth < innerHeight ? 85 : 67;
    }
    if (t === "orbit" && prev !== "orbit" && state.eye[2] < 32) state.dist = 6;
    setMode(t);
    e.currentTarget.blur();
    if (t !== "orbit") start();
  };
$("home").onclick = () => jump(0);
$("sun").onclick = () => light(!state.evening);
$("classroom").onclick = () => jump(46);
$("show").onclick = $("hide").onclick = () => document.body.classList.toggle("clean");
$("note").onclick = start;
window.onkeydown = (e) => {
  if (
    $("album").open ||
    state.talking ||
    book.open ||
    $("gallery").open ||
    e.target.tagName === "SELECT" ||
    e.metaKey ||
    e.altKey ||
    e.ctrlKey
  )
    return;
  if (e.code === "Escape") {
    release();
    return;
  }
  if (/^(Arrow|Space)/.test(e.code) && !e.target.matches("button")) e.preventDefault();
  if (e.repeat) return;
  updateMotion();
  state.keys[e.code] = 1;
  if (e.code === "KeyH") $("hide").click();
  if (e.code === "KeyF") {
    if (state.mode === "walk") setMode("fly");
    else {
      land();
      state.pitch = clamp(state.pitch, -0.55, 0.55);
      setMode("walk");
    }
  }
  if (/^Digit[1-5]$/.test(e.code)) jumpFloor(+e.code.slice(-1) - 1);
};
window.onkeyup = (e) => {
  if (state.keys[e.code]) updateMotion();
  state.keys[e.code] = 0;
};
window.onblur = () => {
  if (state.active || state.locking) release();
  resetInput();
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    release();
    resetInput();
  }
});
window.onresize = () => (state.dirty = true);
cv.oncontextmenu = (e) => e.preventDefault();
function changeZoom(s) {
  if (state.mode !== "orbit") {
    state.fov = clamp(state.fov * s, 18, 98);
  } else state.dist = clamp(state.dist * s, 1.5, 1450);
  state.dirty = true;
}
cv.onwheel = (e) => {
  e.preventDefault();
  if (state.talking || book.open) return;
  changeZoom(Math.exp(Math.sign(e.deltaY) * 0.095));
};
cv.onpointerdown = (e) => {
  if (state.active || state.locking) return;
  if (e.pointerType === "mouse" && state.mode !== "orbit") {
    if (state.touchLook) {
      state.touchLook = false;
      document.body.classList.add("mouse");
      hint();
    }
    if (e.button === 0) start();
    return;
  }
  cv.setPointerCapture(e.pointerId);
  state.ptr[e.pointerId] = [e.clientX, e.clientY];
  document.activeElement?.blur();
};
cv.onpointerup = cv.onpointercancel = cv.onlostpointercapture = (e) => delete state.ptr[e.pointerId];
cv.onpointermove = (e) => {
  let p = state.ptr[e.pointerId];
  if (!p || state.active) return;
  let x = e.clientX,
    y = e.clientY,
    dx = x - p[0],
    dy = y - p[1],
    q = Object.values(state.ptr).find((v) => v !== p);
  state.dirty = true;
  if (q) changeZoom((0.1 + hypot(p[0] - q[0], p[1] - q[1])) / (0.1 + hypot(x - q[0], y - q[1])));
  else if (state.mode === "orbit" && (e.buttons === 2 || e.shiftKey)) {
    let k = state.dist / innerHeight;
    state.focus = plus(plus(state.focus, R(), -dx * k), U(), dy * k);
  } else {
    state.yaw -= dx * state.fov * 0.000066;
    state.pitch = clamp(state.pitch - dy * state.fov * 0.000066, -1.53, 1.564);
  }
  state.ptr[e.pointerId] = [x, y];
};
$("note").onkeydown = (e) => {
  if (e.code === "Space" || e.code === "Enter") {
    e.stopPropagation();
    e.preventDefault();
    start();
  }
};
const pad = $("pad");
function joystick(e) {
  const b = pad.getBoundingClientRect(),
    x = e.clientX - b.x - b.width / 2,
    y = e.clientY - b.y - b.height / 2;
  const q = max(32, hypot(x, y));
  state.touchStick = [x / q, -y / q];
  $("knob").style.transform = "translate(" + (32 * x) / q + "px," + (32 * y) / q + "px)";
}
pad.onpointerdown = (e) => {
  pad.setPointerCapture(e.pointerId);
  joystick(e);
};
pad.onpointermove = (e) => {
  if (pad.hasPointerCapture(e.pointerId)) joystick(e);
};
pad.onpointerup =
  pad.onpointercancel =
  pad.onlostpointercapture =
    () => {
      state.touchStick = [0, 0];
      $("knob").style.transform = "";
    };
function move(dt) {
  if (state.soft && (state.edgeTurn[0] || state.edgeTurn[1]))
    rotate(state.edgeTurn[0] * dt * 770, state.edgeTurn[1] * dt * 490);
  const up =
      (state.keys.KeyW || state.keys.ArrowUp || 0) -
      (state.keys.KeyS || state.keys.ArrowDown || 0) +
      state.touchStick[1],
    side =
      (state.keys.KeyD || state.keys.ArrowRight || 0) -
      (state.keys.KeyA || state.keys.ArrowLeft || 0) +
      state.touchStick[0],
    dz = (state.keys.KeyE || state.keys.Space || 0) - (state.keys.KeyQ || 0),
    boost = state.keys.ShiftLeft || state.keys.ShiftRight;
  if (up || side || (dz && state.mode !== "walk")) {
    state.dirty = true;
    if (state.mode === "orbit") setMode("fly");
    if (state.mode === "fly") {
      let step =
        (dt *
          (boost ? max(29, clamp(state.eye[2] * 1.52, 0, 255)) : clamp(state.eye[2] * 0.85, 7, 185))) /
        max(1, hypot(up, side, dz));
      state.eye = plus(plus(state.eye, unscale(F()), step * up), unscale(R()), step * side);
      state.eye[2] = clamp(state.eye[2] + step * dz, 0.68, 1300);
    } else {
      const step = (dt * (boost ? 10.45 : 4.22)) / state.campusScale / max(1, hypot(up, side)),
        n = max(1, Math.ceil(step / 0.115));
      const vel = [
        ((sin(state.yaw) * up + cos(state.yaw) * side) * step) / n,
        ((cos(state.yaw) * up - sin(state.yaw) * side) * step) / n,
      ];
      for (let i = 0; i < n; i++)
        for (const a of [0, 1]) {
          if (!vel[a]) continue;
          const v = state.eye[a] + vel[a],
            z = floorAt(a ? state.eye[0] : v, a ? v : state.eye[1], state.feet);
          if (
            z !== null &&
            abs(z - state.feet) < 0.69 &&
            !bump(a ? state.eye[0] : v, a ? v : state.eye[1], z)
          ) {
            state.eye[a] = v;
            state.feet = z;
          }
        }
    }
  }
  if (state.mode === "walk" && abs(state.eye[2] - head - state.feet) > 0.001) {
    state.eye[2] += (state.feet + head - state.eye[2]) * (1 - Math.exp(-dt * 19));
    state.dirty = true;
  }
  if (state.mode === "orbit") state.eye = plus(state.focus, unscale(F()), -state.dist);
}

export { jump, setMode, release, resetInput, start, updateMotion };
