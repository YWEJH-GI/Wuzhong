import { book, $, bubble, sceneTalk, cv } from "../core/dom.js";
import { state } from "../core/state";
import { friends, sameSpace } from "./crowd.js";
import { jump, setMode, release, resetInput, start } from "../controls/navigation.js";
import { balconyView } from "../world/views.js";
import { light, metric, F, R, U } from "../core/camera";
import { PI, sin, cos, atan2, plus, hypot, abs, dot, max, clamp } from "../core/math";
import { floorAt, gymIn } from "../physics/floors";
import { head, ourRoom, mainRoom } from "../world/layout";
import { staff } from "./roster.js";
import { halfHeight } from "../core/projection";

const visited = new Set();

function visitFriend(i) {
  closeInteraction();
  if (book.open) book.close();
  if (!state.showPupils && !friends[i].entry) {
    state.showPupils = true;
    $("extras").checked = true;
    saveSession();
  }

  const p = friends[i],
    [x, y, z] = p.pos;
  jump(balconyView);
  setMode("fly");
  if (p.seat) light(0);
  p.lookUntil = state.timeNPC + 8;
  if (p.seat) state.eye = [x + 1.68, y + (y > 107 ? -1.05 : 1.05), z + 2.61];
  else if (x < -132 && y > 104 && !p.walking) {
    p.dir = p.angle = -1.56;
    p.turn = 0.18;
    state.eye = [x - 2.62, y + 0.64, z + 2.51];
  } else {
    const candidates = [0, 0.6, -0.6, 1.57, -1.57, PI];
    for (const offset of candidates) {
      const angle = p.dir + offset;
      state.eye = [x + 1.92 * sin(angle), y + 1.92 * cos(angle), z + 2.42];
      if (sameSpace(p) && floorAt(state.eye[0], state.eye[1], z) !== null) break;
    }
    p.angle = atan2(state.eye[0] - x, state.eye[1] - y);
  }
  const delta = metric(plus([x, y, z + (p.seat ? 1.68 : 1.87)], state.eye, -1));
  state.yaw = atan2(delta[0], delta[1]);
  state.pitch = atan2(-delta[2], hypot(delta[0], delta[1]));
  state.fov = innerWidth < innerHeight ? 56 : 39;
  state.feet = state.eye[2] - head;
  state.focus = [x, y, z + (p.seat ? 1.68 : 1.87)];
  state.dist = hypot(...delta);
  $("loc").value = p.entry ? "staff" + staff.indexOf(p.entry) : "pal" + i;
  state.dirty = true;
}

function lineToTeacher(a) {
  const [x, y, z] = a.pos;
  if (abs(state.eye[2] - head - z) > 1.67) return false;
  if (a.actor) return sameSpace(a.actor);
  if (a.memory || a.look)
    return abs(state.eye[0] - ourRoom.x) < 8.25 && abs(state.eye[1] - ourRoom.y) < 6.71;
  if (a === staff[0])
    return abs(state.eye[0] - mainRoom.x) < 8.25 && abs(state.eye[1] - mainRoom.y) < 6.71;
  if (a.tag === 37 || a.tag === 40) return abs(state.eye[1] - y) < 1.92;
  if (a.tag === 43) return gymIn(state.eye[0], state.eye[1]);
  const len = hypot(state.eye[0] - x, state.eye[1] - y);
  for (let j = 0.25; j < len - 0.1; j += 0.23)
    if (floorAt(x + ((state.eye[0] - x) * j) / len, y + ((state.eye[1] - y) * j) / len, z) === null)
      return false;
  return true;
}
function updateTeacherLabel() {
  state.nearTeacher = null;
  if (!state.talking && !book.open && state.mode !== "orbit" && !$("gallery").open) {
    let score = Infinity;
    for (let i = 0; i < staff.length; i++) {
      const a = staff[i],
        p = metric(plus(a.pos, state.eye, -1)),
        d = hypot(p[0], p[1]);
      if (d > 18 || d < 0.44 || !lineToTeacher(a)) continue;
      const seated = a.actor ? a.actor.seat : a.seat;
      if (a.actor && d >= 6) continue;
      if (seated && state.eye[0] < a.pos[0] - 0.17 && d > 3.15) continue;
      const h = seated ? 2 + (a.height - 1) : 2.37,
        aim = plus(p, [0, 0, h - 0.09]),
        front = dot(aim, F());
      if (front < 0.13) continue;
      const zoom = halfHeight(state.fov),
        side = dot(aim, R()) / front / zoom,
        up = dot(aim, U()) / front / zoom;
      const x = innerWidth * 0.5 + innerHeight * 0.5 * side;
      const top = plus(p, [0, 0, h + 0.41]),
        y = innerHeight * 0.5 * (1 - dot(top, U()) / (zoom * max(0.08, dot(top, F())))) - 17;
      const s =
        hypot(side, 0.58 * up) + d * 0.019 - ($("loc").value === "staff" + i && !state.active ? 1 : 0);
      if (x < 0.045 * innerWidth || x > innerWidth * 0.955 || abs(up) > 0.91 || s >= score) continue;
      if (a.look && state.active && hypot(side, up * 0.68) > 0.46) continue;
      score = s;
      state.nearTeacher = { a, i, d, x, y };
    }
  }
  bubble.hidden = !state.nearTeacher;
  if (!state.nearTeacher) return;
  const { a, i, d, x, y } = state.nearTeacher;
  const mark = i + "-" + (d < 6) + "-" + state.active;
  if (bubble.dataset.mark !== mark) {
    bubble.dataset.mark = mark;
    bubble.innerHTML =
      "<b>" +
      a.name +
      "</b>" +
      a.role.split(" · ").pop() +
      '<span class="action">' +
      (d < 6 ? (state.touchLook ? "交谈" : "T 交谈") : state.active ? "走近交谈" : "前往") +
      "</span>";
  }
  const limit = bubble.offsetWidth * 0.5 + 9;
  bubble.style.left = clamp(x, limit, innerWidth - limit) + "px";
  bubble.style.top = clamp(y, state.active ? 37 : innerWidth < 821 ? 120 : 101, innerHeight - 92) + "px";
}
function visit(i) {
  closeInteraction();
  if (book.open) book.close();
  const a = staff[i];
  if (a.actor) return visitFriend(friends.indexOf(a.actor));
  if (a.portrait != null) a.angle = atan2(a.view[0] - a.pos[0], a.view[1] - a.pos[1]);
  jump(a.tag);
  setMode("walk");
  state.eye = a.view.slice();
  state.feet = state.eye[2];
  state.eye[2] += head;
  const [x, y, z] = metric(plus(a.pos, state.eye, -1));
  const height = a.look ? (a.seat ? 1.895 + (a.height - 1) : 2.22) : 1.86;
  state.yaw = atan2(x, y);
  state.pitch = atan2(-z - height, hypot(x, y));
  state.fov = a.look
    ? innerWidth < innerHeight
      ? 62
      : a.seat
        ? 51
        : 47
    : innerWidth < innerHeight
      ? 63
      : 48;
  state.focus = plus(a.pos, [0, 0, height]);
  state.dist = hypot(x, y, z + height);

  $("loc").value = "staff" + i;
  state.dirty = true;
}
function updateJournal() {
  $("bookProgress").textContent = "已交流 " + visited.size + " / " + staff.length;
  for (const b of book.querySelectorAll("button[data-index]")) {
    const met = visited.has(+b.dataset.index);
    b.classList.toggle("met", met);
    b.querySelector(".arr").textContent = met ? "✓" : b.closest("#people") ? "›" : "";
  }
  $("myClass").setAttribute("aria-pressed", String(!$("portraits").hidden));
  $("myGrade").setAttribute("aria-pressed", String($("portraits").hidden));

  $("scale1").setAttribute("aria-pressed", String(state.campusScale === 1));
  $("scale2").setAttribute("aria-pressed", String(state.campusScale !== 1));
}
function openJournal() {
  if (state.talking) closeInteraction();
  release();
  updateJournal();
  if (!book.open) book.showModal();
}
function restoreSession() {
  try {
    const save = JSON.parse(localStorage.getItem("xy5z-class21") || "{}");
    for (let i of save.met || []) if (staff[i]) visited.add(i);
    if (save.scale === 1) state.campusScale = 1;
    state.showPupils = save.pupils !== false;
  } catch {}
}
function saveSession() {
  try {
    localStorage.setItem(
      "xy5z-class21",
      JSON.stringify({ met: [...visited], scale: state.campusScale, pupils: state.showPupils }),
    );
  } catch {}
}
restoreSession();
$("extras").checked = state.showPupils;
$("extras").onchange = (e) => {
  state.showPupils = e.target.checked;
  state.dirty = true;
  saveSession();
};
for (const [id, m] of [
  ["scale1", 1],
  ["scale2", 1.12],
])
  $(id).onclick = () => {
    if (state.mode === "orbit") {
      state.campusScale = m;
      const [x, y, z] = metric(plus(state.focus, state.eye, -1));
      state.dist = hypot(x, y, z);
      state.pitch = atan2(-z, hypot(x, y));
    } else state.campusScale = m;
    state.dirty = state.needShadow = true;
    saveSession();
    updateJournal();
  };
$("cohort").onclick = openJournal;
$("closeBook").onclick = () => book.close();
book.onclose = () => {
  resetInput();
  state.dirty = true;
  document.activeElement?.blur();
};
book.onclick = (e) => {
  if (e.target !== book) return;
  const b = book.getBoundingClientRect();
  if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
    book.close();
};
function bookTab(grade) {
  $("portraits").hidden = grade;
  $("grade").hidden = !grade;
  updateJournal();
}
$("myClass").onclick = () => bookTab(false);
$("myGrade").onclick = () => bookTab(true);
$("toClass").onclick = () => {
  book.close();
  jump(46);
};
const groupTeachers = document.createElement("optgroup"),
  groupClass = document.createElement("optgroup");
groupTeachers.label = "2021 级 · 年级组";
groupClass.label = "一班 · 找人";
staff.forEach((a, i) => {
  const btn = document.createElement("button");
  btn.dataset.index = i;
  if (a.look) {
    btn.innerHTML =
      '<canvas width="312" height="260" aria-hidden="true"></canvas><strong>' +
      a.name +
      '</strong><span class="arr"></span><span class="place">' +
      (a.mentor ? a.role + " · " : "") +
      a.site +
      "</span>";
    $("cards").append(btn);
  } else {
    btn.innerHTML =
      '<span class="badge" style="background:#' +
      a.hue +
      '">' +
      a.name[0] +
      "</span><strong>" +
      a.name +
      "</strong><em>" +
      a.role +
      '</em><span class="place">' +
      a.site +
      '</span><span class="arr">›</span>';
    $("people").append(btn);
  }
  btn.onclick = () => visit(i);
  (a.look ? groupClass : groupTeachers).append(
    new Option(a.name + " · " + a.role.split(" · ").pop(), "staff" + i),
  );
});
for (const [i, p] of friends.entries()) {
  if (!p.name || p.entry) continue;
  groupClass.append(new Option(p.name + " · 课间", "pal" + i));
  const btn = document.createElement("button");
  btn.textContent = p.name;
  btn.onclick = () => visitFriend(i);
  $("breakTime").append(btn);
}
$("toSunset").onclick = () => {
  book.close();
  jump(balconyView);
};

$("loc").firstElementChild.after(groupClass, groupTeachers);
$("cards").insertAdjacentHTML(
  "beforeend",
  '<button id="takePhoto" disabled><svg viewBox="0 0 42 36" width="38" height="34" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 8h9l3-5h10l3 5h8q3 0 3 3v18q0 3-3 3H5q-3 0-3-3V11q0-3 2-3Z"/><circle cx="21" cy="20" r="8"/><path d="M32 13h4"/></svg><strong>一班合影</strong><span>预览与保存</span></button>',
);
$("backBook").onclick = () => $("album").close();
$("album").onclose = () => {
  state.dirty = true;
  resetInput();
};
$("loc").onchange = (e) => {
  const v = e.target.value;
  if (v.startsWith("pal")) visitFriend(+v.slice(3));
  else if (v.startsWith("staff")) visit(+v.slice(5));
  else jump(+v);
  e.target.blur();
};
function closeInteraction() {
  state.talking = null;
  document.body.classList.remove("chat");
  sceneTalk.hidden = true;
  resetInput();
  state.dirty = true;
}
function startTalk() {
  if (!state.nearTeacher || state.talking) return;
  const { a, i, d } = state.nearTeacher;
  if (d >= 6) {
    if (!state.active) visit(i);
    return;
  }
  release();
  state.talking = { a, i, answered: false };
  document.body.classList.add("chat");
  sceneTalk.hidden = false;
  bubble.hidden = true;
  $("who").textContent = a.name;
  $("what").textContent = a.role;
  $("prompt").textContent = a.intro;
  $("answers").replaceChildren();
  if (a.memory) {
    visited.add(i);
    saveSession();
    state.talking.answered = true;
    const b = document.createElement("button");
    b.textContent = "继续漫游";
    b.onclick = closeInteraction;
    $("answers").append(b);
    return;
  }
  a.answers.forEach((s, k) => {
    let b = document.createElement("button");
    b.textContent = k + 1 + "　" + s;
    b.onclick = () => answer(k);
    $("answers").append(b);
  });
}
function answer(k) {
  if (!state.talking || state.talking.answered) return;
  const { a, i } = state.talking;
  visited.add(i);
  saveSession();
  state.talking.answered = true;
  $("prompt").textContent = a.replies ? a.replies[k] : (k === a.ok ? "答对了！" : "再想一步。") + a.why;
  const resume = document.createElement("button"),
    next = document.createElement("button");
  resume.textContent = "继续漫游";
  resume.onclick = () => {
    closeInteraction();
    start();
  };
  next.textContent = "师友录　" + visited.size + "/" + staff.length;
  next.onclick = openJournal;
  $("answers").replaceChildren(resume, next);
}
bubble.onclick = startTalk;
$("endTalk").onclick = closeInteraction;
document.addEventListener(
  "keydown",
  (e) => {
    if ($("album").open || $("gallery").open || e.altKey || e.ctrlKey || e.metaKey) return;
    if (book.open) {
      e.stopPropagation();
      if (e.code === "KeyN") book.close();
      return;
    }
    if (!state.talking && e.target.tagName === "SELECT") return;
    if (state.talking) {
      e.stopPropagation();
      if (e.code === "Tab" || (e.target.matches("button") && ["Enter", "Space"].includes(e.code)))
        return;
      e.preventDefault();
      if (e.repeat) return;
      if (e.code === "Escape") closeInteraction();
      else if (e.code === "KeyN") openJournal();
      else if (!state.talking.answered && ["Digit1", "Digit2"].includes(e.code))
        answer(+e.code.slice(-1) - 1);
      else if (state.talking.answered && ["Enter", "Space", "KeyT"].includes(e.code))
        $("answers").firstChild.click();
      return;
    }
    if (e.code === "KeyT" || e.code === "KeyN") {
      e.stopPropagation();
      e.preventDefault();
      if (e.repeat) return;
      if (e.code === "KeyN") openJournal();
      else startTalk();
    }
  },
  true,
);
cv.addEventListener(
  "pointerdown",
  (e) => {
    if (state.active && e.button === 0 && state.nearTeacher?.d < 6) {
      e.stopImmediatePropagation();
      startTalk();
    }
    if (state.talking || book.open) e.stopImmediatePropagation();
  },
  true,
);

export { updateTeacherLabel };
