import M from "../assets/scene/campus.json";
import { abs, clamp, min, PI, plus } from "../core/math";
import { state } from "../core/state";
import { head, base, floorH, schools, wings, bays, span, numberAt, ourRoom } from "../world/layout";
import { crossStair, hallLayout, schoolAt } from "../physics/floors";
import { endRoom, sharesXinminPlan } from "../world/layout";
import { $ } from "../core/dom.js";
import { staff } from "../npc/roster.js";
import { unscale, F } from "../core/camera";
import { setMode } from "../controls/navigation.js";

function campusPlan(ctx, school) {
  const [name, side, cy] = school,
    ax = abs(state.eye[0]),
    dy = state.eye[1] - cy,
    d = abs(dy);
  const level = clamp(
      ((state.mode === "walk" ? state.feet : state.eye[2] - head) - base) / floorH,
      0,
      4,
    ),
    f = Math.round(level);
  const east = ax < 73.21,
    west = ax > 123.16,
    bridge = west && d < 16.65;
  const height =
    abs(f - level) > 0.105 ? Math.floor(level) + 1 + "–" + (Math.floor(level) + 2) + "F" : f + 1 + "F";
  const wallX = 66 - hallLayout.wallX;
  const inHall = east && ax < wallX && d < crossStair.end;
  const small = sharesXinminPlan(school) && f < endRoom.floors;
  const inSmall = small && ax < 72.8 && d > 19.57;
  const where =
    inSmall ? (dy>0?"北翼":"南翼")+"小教室" :
    sharesXinminPlan(school) && f === 4 && ax > 128.7 && dy > 20
      ? dy > 24.8
        ? "阳台"
        : "洗手池"
      : inHall
        ? f
          ? "楼梯旁连廊"
          : "一楼门厅"
        : east && d > 16 && sharesXinminPlan(school)
          ? (side<0 ? "东端走廊" : "西端走廊")
        : east
          ? d <= crossStair.half && abs(f - level) > 0.4
            ? "半层平台"
            : "X 形楼梯"
          : bridge
            ? "连廊"
            : west
              ? dy > 0
                ? "北翼楼梯"
                : "南翼楼梯"
              : dy > 0
                ? "北翼"
                : "南翼";
  const X = (x) => 297 + side * (x - 99) * 6.65,
    Y = (y) => 180 - y * 3.45;
  const rect = (a, b, c, d, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(min(X(a), X(c)), min(Y(b), Y(d)), abs(c - a) * 6.65, abs(d - b) * 3.45);
  };
  const path = (c, width, ...pts) => {
    ctx.beginPath();
    for (const p of pts) ctx.lineTo(...p);
    ctx.lineWidth = width;
    ctx.strokeStyle = c;
    ctx.stroke();
  };
  const label = (t, x, y, r, c) => {
    ctx.fillStyle = c;
    ctx.font = "600 " + r + 'px "Microsoft YaHei",sans-serif';
    ctx.fillText(t, x, y);
  };
  ctx.save();
  ctx.clearRect(0, 0, 594, 357);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  label(name + "   ·   " + where + "    " + height, 297, 30, 33, "#fff5d4");
  const pale = "#a4bdb7",
    lime = "#ffda88",
    ink = "#133639",
    green = "#659087";
  rect(127, -17, 133, 17, bridge ? lime : green);
  rect(60, -20, 72.8, 20, east ? lime : green);

  if (sharesXinminPlan(school) && f === 4) {
    rect(129, 16, 140, 34, ax > 128.7 && dy > 20 ? lime : green);
    rect(131, 20.7, 138.5, 24.6, ink);
    label("台", X(134.5), Y(29), 20, ink);
  }
  for (const s of [-1, 1]) {
    rect(60, 16 * s, 130, 20 * s, green);
    if (sharesXinminPlan(school)) {
      path(ink, 5, [X(endRoom.railX),Y(16*s)], [X(endRoom.railX),Y(20*s)]);
      if (small) {
        rect(60.1, 20.6*s, 72.48, 34*s, inSmall && dy*s>0 ? lime : pale);
        label("小教室",X(endRoom.center),Y(27*s),22,ink);
        for (const sign of [-1,1]) {
          const door=endRoom.center + sign*endRoom.scale*endRoom.door;
          rect(door-0.62, 19*s, door+0.62, 21.7*s, green);
        }
      }
    }

    const wing = wings.find((w) => w.name === name && w.dir === -s);
    for (let c = 0; c < bays(f); c++) {
      const width = span(f),
        a = 72.8 + width * (c + 0.5);
      rect(
        a - width / 2 + 0.28,
        20.6 * s,
        a + width / 2 - 0.28,
        34 * s,
        abs(ax - a) < width / 2 && dy * s > 20 ? lime : pale,
      );
      const roomName = numberAt(wing, c, f);
      label(roomName, X(a), Y(27.1 * s), roomName.length > 3 ? 22 : width < 15 ? 23 : 27, ink);
      for (let v of [-6.84, 6.84])
        rect(a + (v * width) / 16.8 - 0.78, 19 * s, a + (v * width) / 16.8 + 0.78, 21.7 * s, green);
    }
    rect(123.4, 20.4 * s, 129.4, 34 * s, west && dy * s > 16 ? lime : "#efc484");
    for (let j = 0; j < 5; j++) rect(124.3, (22.2 + j * 2.28) * s, 128.5, (23.1 + j * 2.28) * s, ink);
  }
  rect(60, -crossStair.end, wallX, crossStair.end, inHall ? lime : "#bed4cb");
  for (const sign of [-1, 1]) {
    path(ink, 4, [X(wallX), Y(sign * crossStair.end)],
      [X(wallX), Y(sign * (f ? 0 : hallLayout.entranceHalfWidth))]);
    const y = sign * hallLayout.shelfY,
      t = sign * hallLayout.tableY(f);
    rect(62.65, y - 0.57, 64.93, y + 0.57, ink);
    rect(62, t - 1.11, 63.52, t + 1.11, "#80593b");
  }
  for (let s of [-1, 1]) path(ink, 6, [X(65.7), Y(9 * s)], [X(71.7), Y(-9 * s)]);
  label("中  庭", X(99), 180, 27, "#aac8c0");
  label("北 ↑", X(65), 86, 22, "#f7eedb");
  label(
    inSmall ? "前后门通往走廊   ·   1–4 换层" : inHall
      ? "南北两侧有书架   ·   1–5 换层"
      : east && d > 16 && sharesXinminPlan(school)
        ? (f < 4 ? "小教室   ·   走廊尽头可远眺" : "走廊尽头可远眺")
      : east
        ? "两侧上楼   ·   半层换向"
        : bridge
          ? "连廊两端接南北楼梯"
          : side < 0
            ? "西侧双梯     ·     东侧 X 梯"
            : "西侧 X 梯     ·     东侧双梯",
    297,
    330,
    26,
    "#f7e6bf",
  );
  ctx.translate(X(ax), Y(dy));
  ctx.rotate(state.yaw);
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(14, 14);
  ctx.lineTo(0, 9);
  ctx.lineTo(-14, 14);
  ctx.closePath();
  ctx.fillStyle = "#ffda72";
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fill();
  ctx.restore();
  return true;
}
function indoorMap() {
  const school = schoolAt(state.eye[0], state.eye[1]),
    isLocal =
      !!school &&
      state.mode !== "orbit" &&
      state.eye[2] < 27.45 &&
      (abs(state.eye[1] - school[2]) > 15.4 || abs(state.eye[0]) < 73.24 || abs(state.eye[0]) > 126.05);
  const map = $("map"),
    ctx = map.getContext("2d");
  if (isLocal !== map.classList.contains("local")) {
    map.classList.toggle("local", isLocal);
    map.width = isLocal ? 594 : 316;
    map.height = isLocal ? 357 : 362;
    map.title = isLocal ? "金色为楼梯位置，点击查看教学楼俯视" : "点击地图切换到校园俯视";
  }
  const atDesk =
    state.mode === "walk" &&
    state.eye[0] > ourRoom.x + 6.9 &&
    state.eye[0] < ourRoom.x + 7.6 &&
    abs(state.eye[1] - ourRoom.y) < 1.74 &&
    abs(state.feet - ourRoom.z) < 0.4;
  let tip = state.mode === "walk" ? "F 飞行" : "Q / E 升降　F 步行";
  if (isLocal && state.mode === "walk") {
    const X = abs(state.eye[0]),
      d = abs(state.eye[1] - school[2]),
      s = (state.feet - base) / floorH;
    if (X < 72.8 && d > 19.57 && sharesXinminPlan(school) && s<3.5) tip="小教室　前后门均可通行";
    else if (X < 66-hallLayout.wallX && d < crossStair.end) tip = s > 0.5 ? "沿窗可通往南北两翼" : "穿过门厅可到中庭";
    else if (X < 73.21 && d <= crossStair.half && s > 0.28) tip = "半层平台　换到旁边的梯段继续";
    else if (X < 73.21 && d > crossStair.end)
      tip =
        s > 3.9
          ? "靠天井下楼　沿窗可通往另一翼"
          : s < 0.1
            ? "靠中轴路上楼　中间通往门厅"
            : "X 形楼梯　靠中轴路上楼，靠天井下楼";
    else if (school === schools[0] && X > 128.7 && s > 3.9 && state.eye[1] > 96)
      tip = "五楼西北角　沿连廊回一班";
    else if (X > 123.25 && d > 29.74) tip = "半层平台　转身走另一段楼梯";
    else if (X > 123.25 && d > 16.55) tip = "靠教室上楼，靠外侧下楼";
    else if (atDesk) tip = "A / D 绕开讲桌";
    else tip = "1–5 换层　F 飞行";
  }
  const msg = state.active ? tip + "　N 师友录　Esc 释放鼠标" : "";
  if ($("escape").textContent !== msg) $("escape").textContent = msg;
  if (!isLocal) return false;
  return campusPlan(ctx, school);
}

function radar() {
  if (indoorMap()) return;
  let g = $("map").getContext("2d");
  g.clearRect(0, 0, 316, 362);
  g.save();
  g.translate(171, 180);
  g.scale(0.43, -0.43);
  function box(x, y, w, d, c) {
    g.fillStyle = c;
    g.fillRect(x - w / 2, y - d / 2, w, d);
  }
  box(-30, -5, 628, 770, "#3b5750");
  box(0, 130, 11, 437, "#b2b09c");
  box(-28, -114, 602, 12, "#d8d0b6");
  box(0, -18, 166, 64, "#899188");
  for (let j of [-1, 1]) {
    box(j * 47, 146, 11.6, 252, "#dbd1bf");
    for (let y of [80, 137, 195]) box(j * 29, y, 56, 6, "#bbb9a5");
    box(j * 168, 45, 9, 319, "#97a397");
    for (let y of [80, 195]) {
      box(j * 98, y, 91, 68, "#dacbab");
      box(j * 98, y, 59, 31, "#3b5750");
    }
  }
  for (let x of [-274, -155]) for (let y of [-163, -249, -337]) box(x, y, 94, 60, "#a89b84");
  for (let [x, y] of [
    [-259, 207],
    [204, -250],
  ]) {
    g.fillStyle = "#52866c";
    g.strokeStyle = "#c27d61";
    g.lineWidth = 10;
    g.beginPath();
    g.roundRect(x - 60, y - 118, 120, 236, 56);
    g.fill();
    g.stroke();
  }
  for (let [x, y, w, d] of [
    [0, -67, 241, 32],
    [216, 34, 65, 82],
    [215, 152, 49, 62],
    [-250, -32, 85, 114],
    [-91, 315, 74, 42],
  ])
    box(x, y, w, d, "#c9bd9f");
  box(-51, -245, 78, 243, "#b67b65");
  box(55, -245, 82, 243, "#628b98");
  g.fillStyle = "#72c7d7";
  g.beginPath();
  for (let p of M.shore) g.lineTo(...p);
  g.closePath();
  g.fill();
  g.strokeStyle = "#97a397";
  g.lineWidth = 9;
  g.beginPath();
  g.ellipse(0, 199, 168, 77, 0, 0, PI);
  g.stroke();
  box(0, 350, 72, 8, "#d2c6af");
  box(0, 251, 76, 15, "#72c7d7");
  box(0, 251, 10, 20, "#d2c6af");
  for (let a of staff) {
    if (a.seat) continue;
    g.beginPath();
    g.arc(a.pos[0], a.pos[1], 8.8, 0, 2 * PI);
    g.fillStyle = "#ad3a2b";
    g.fill();
    g.strokeStyle = "#fff4ce";
    g.lineWidth = 3.8;
    g.stroke();
  }
  g.restore();
  g.fillStyle = "white";
  g.font = "bold 20px sans-serif";
  g.fillText("N ↑", 18, 29);
  let p = state.mode === "orbit" ? state.focus : state.eye;
  g.translate(clamp(171 + p[0] * 0.43, 17, 299), clamp(180 - p[1] * 0.43, 17, 345));
  g.rotate(state.yaw);
  g.beginPath();
  g.moveTo(0, -20);
  g.lineTo(11, 11);
  g.lineTo(0, 6);
  g.lineTo(-11, 11);
  g.closePath();
  g.fillStyle = "#ffd269";
  g.strokeStyle = "#172b34";
  g.lineWidth = 3;
  g.stroke();
  g.fill();
  g.resetTransform();
}
$("map").onclick = (e) => {
  if (e.target.classList.contains("local")) {
    const a = schoolAt(state.eye[0], state.eye[1]);
    if (a) {
      state.focus = [98 * a[1], a[2], 2];
      state.yaw = 0;
      state.pitch = 1.05;
      state.dist = 108;
      state.fov = 52;
      state.eye = plus(state.focus, unscale(F()), -state.dist);
      setMode("orbit");
      return;
    }
  }
  let x = ((316 * e.offsetX) / e.target.clientWidth - 171) / 0.43,
    y = (180 - (362 * e.offsetY) / e.target.clientHeight) / 0.43;
  state.focus = [x, y, 2];
  state.yaw = 0;
  state.pitch = 0.86;
  state.dist = 119;
  state.fov = 54;
  state.eye = plus(state.focus, unscale(F()), -state.dist);
  setMode("orbit");
};

export { radar };
