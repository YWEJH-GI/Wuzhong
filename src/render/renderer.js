import { decodeCampus } from "../world/geometry";
import commonSource from "./shaders/common.glsl?raw";
import worldVertSource from "./shaders/worldVert.glsl?raw";
import worldFragSource from "./shaders/worldFrag.glsl?raw";
import skyVertSource from "./shaders/skyVert.glsl?raw";
import skyFragSource from "./shaders/skyFrag.glsl?raw";
import M from "../assets/scene/campus.json";
import blitVertSource from "./shaders/blitVert.glsl?raw";
import blitFragSource from "./shaders/blitFrag.glsl?raw";
import { gl, cv, $, book } from "../core/dom.js";
import { loadScene } from "../core/assets";
import { state } from "../core/state";
import { clamp, norm, hypot, abs, min, max, PI, atan2, plus, dot } from "../core/math";
import { makeInteriors } from "../buildings/interiors.js";
import { F, U, R, metric } from "../core/camera";
import { halfHeight } from "../core/projection";
import { gymIn } from "../physics/floors";
import { makeActors } from "../npc/models.js";
import { classOne } from "../npc/roster.js";
import { here, wingAt } from "../world/layout";
import { initCrowd, updatePeople, faces, deckZ, nameTags } from "../npc/crowd.js";
import { gallery } from "../ui/gallery.js";
import { updateMotion } from "../controls/navigation.js";
import { radar } from "../ui/map.js";
import { updateTeacherLabel } from "../npc/journal.js";

async function boot() {
  if (!gl) throw Error("请使用开启硬件加速的 Edge 或 Chrome 浏览器");
  const { terrain, mesh, grid } = await loadScene();
  state.ground = terrain;
  function program(v, f) {
    let p = gl.createProgram();
    for (let [src, type] of [
      [v, gl.VERTEX_SHADER],
      [f, gl.FRAGMENT_SHADER],
    ]) {
      let sh = gl.createShader(type);
      gl.shaderSource(sh, "#version 300 es\nprecision highp float;\n" + src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    return p;
  }

  const field = gl.createTexture(),
    volume = gl.TEXTURE_3D;
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(volume, field);
  gl.texImage3D(volume, 0, gl.R8, 384, 480, 32, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(grid));
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(volume, k, gl.LINEAR);
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R])
    gl.texParameteri(volume, k, gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE0);
  let waterZ = 0.105;
  let common = commonSource;
  let world = program(common + worldVertSource, common + worldFragSource);
  let sky = program(skyVertSource, common + skyFragSource);
  const B = gl.ARRAY_BUFFER,
    I = gl.ELEMENT_ARRAY_BUFFER,
    T = gl.TEXTURE_2D,
    FB = gl.FRAMEBUFFER;
  function buf(a, target = B) {
    let b = gl.createBuffer();
    gl.bindBuffer(target, b);
    gl.bufferData(target, a, gl.STATIC_DRAW);
    return b;
  }
  function attr(i, n, s = 0, o = 0) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, n, gl.FLOAT, false, s, o);
  }
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  {
    const model = decodeCampus(mesh, M);
    buf(model.getAttribute("position").array);
    attr(0, 4);
    buf(model.index.array, I);
    buf(model.getAttribute("normal").array);
    attr(3, 3);
  }
  const inst = buf(new Float32Array(60000));
  attr(1, 4, 24);
  attr(2, 2, 24, 16);
  for (let i of [1, 2]) gl.vertexAttribDivisor(i, 1);
  gl.bindVertexArray(null);
  const ids = M.names;
  let palette = M.palette
    .map(([r, g, b, a], i) => {
      let n = ids[i];
      return [
        r,
        g,
        b,
        /花岗岩|铭牌|门额|stone|basalt|plinth|charcoal|拱石|青灰|路边石/.test(n)
          ? 12
          : /^(gold|goldtrim|copper)$/.test(n)
            ? 14
            : /^(iron|rail|frame|edge|bronze|nickel|slate|银灰|ridge)$/.test(n)
              ? 13
              : /^(tile|light|path|园路|terrace)$/.test(n)
                ? 15
                : n === "blueRoof"
                  ? 16
                  : /greyrock|岩层|塘岸/.test(n)
                    ? 8
                    : n === "汉白玉"
                      ? 9
                      : /lawn|turf/.test(n)
                        ? 10
                        : n === "桥池"
                          ? 11
                          : n === "lake"
                            ? 3
                            : n === "flame"
                              ? 4
                              : /^g[13]$/.test(n)
                                ? 5
                                : /^g\d|幕墙|侧窗/.test(n)
                                  ? 1
                                  : /叶/.test(n)
                                    ? 2
                                    : /wall|ivory/.test(n)
                                      ? 6
                                      : /泉水/.test(n)
                                        ? 7
                                        : 0,
      ];
    })
    .flat();
  function target(w, h, shadow) {
    let fb = gl.createFramebuffer();
    gl.bindFramebuffer(FB, fb);
    let tex = gl.createTexture();
    gl.bindTexture(T, tex);
    gl.texStorage2D(T, 1, shadow ? gl.DEPTH_COMPONENT24 : gl.RGBA8, w, h);
    for (let k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(T, k, gl.LINEAR);
    for (let k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(T, k, gl.CLAMP_TO_EDGE);
    gl.framebufferTexture2D(FB, shadow ? gl.DEPTH_ATTACHMENT : gl.COLOR_ATTACHMENT0, T, tex, 0);
    if (shadow) {
      gl.drawBuffers([gl.NONE]);
      gl.readBuffer(gl.NONE);
      gl.texParameteri(T, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    } else {
      let rb = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(FB, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    }
    if (gl.checkFramebufferStatus(FB) !== gl.FRAMEBUFFER_COMPLETE) throw Error("显存不足");
    gl.bindTexture(T, null);
    return { fb, tex, w, h };
  }
  let compact = innerWidth < 820;
  let shadow = target(compact ? 2048 : 4096, compact ? 2048 : 4096, true),
    ref = target(compact ? 832 : 1408, compact ? 468 : 792, false);

  const nearPlane = () => clamp((state.eye[2] - 38) * 0.081, 0.065, 68);

  const { drawRooms, paintFaces } = makeInteriors({ T, I, program, common, buf, attr, nearPlane });

  let P;
  function u(n) {
    return gl.getUniformLocation(P, n);
  }
  function use(p, mirror, sh, time) {
    gl.useProgram((P = p));
    for (let [n, v] of Object.entries({
      E: state.eye,
      F: F(),
      U: U(),
      R: R(),
      L: norm(state.evening ? [-1, 0.212, 0.132] : [-0.61, -0.41, 0.9]),
    }))
      gl.uniform3fv(u(n), v);
    let k = halfHeight(state.fov);
    gl.uniform2f(u("zoom"), (k * cv.width) / cv.height, k);
    gl.uniform1f(u("metricScale"), state.campusScale);
    gl.uniform1f(u("plane"), waterZ);
    gl.uniform1f(u("twilight"), +state.evening);
    gl.uniform1f(u("mirror"), mirror);
    gl.uniform1i(u("shadowPass"), +sh);
    if (p === world) {
      gl.uniform4fv(u("palette[0]"), palette);
      gl.uniform1f(u("nearZ"), nearPlane());
      gl.uniform1f(u("t"), time);
      gl.uniform2f(u("size"), cv.width, cv.height);
      gl.uniform1i(u("occlusion"), 2);
      gl.uniform1i(u("depthTex"), 0);
      gl.uniform1i(u("reflection"), 1);
    }
  }
  function draw(target, mir, sh, time) {
    gl.bindFramebuffer(FB, target?.fb || null);
    gl.viewport(0, 0, target?.w || cv.width, target?.h || cv.height);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(T, sh ? null : shadow.tex);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(T, mir || sh ? null : ref.tex);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (!sh) {
      gl.disable(gl.DEPTH_TEST);
      use(sky, mir ? 1 : -1, sh, time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.enable(gl.DEPTH_TEST);
    use(world, mir ? 1 : -1, sh, time);
    gl.bindVertexArray(vao);
    gl.uniform1i(u("tree"), 0);
    const f = F(),
      wide = Math.cos(Math.atan(halfHeight(state.fov) * hypot(cv.width / cv.height, 1)) + 0.08);
    function seen(x, y, z, r, detail) {
      if (sh) return !detail;
      let X = x - state.eye[0],
        Y = y - state.eye[1],
        Z = (mir ? 2 * waterZ - z : z) - state.eye[2],
        d = hypot(X, Y, Z);
      if (detail && d > r + 142) return false;
      return f[0] * X + f[1] * Y + f[2] * Z + 1.55 * r > d * wide;
    }

    const main = !sh && !mir,
      nearWing =
        main &&
        state.eye[2] < 27.65 &&
        abs(state.eye[0]) > 54 &&
        abs(state.eye[0]) < 141 &&
        min(abs(state.eye[1] - 80), abs(state.eye[1] - 195)) < 38,
      insideGym =
        main &&
        state.eye[2] > 5.74 &&
        state.eye[2] < 32.4 - 0.16 * (state.eye[1] - 33) &&
        gymIn(state.eye[0], state.eye[1]);
    if (main) {
      drawRooms(seen, time);
      gl.useProgram(world);
      gl.bindVertexArray(vao);
    }
    for (let i = 0; i < M.ordinary; i++) {
      let [o, n, x, y, z, X, Y, Z, name] = M.parts[i];
      if ([219, 267, 268, 283].includes(i)) continue;

      if (insideGym && state.eye[1] > -9.65 && (i === 157 || i === 158)) continue;
      if (insideGym && i !== 157 && i !== 158 && i !== 191 && (y > 0 || Y < -115 || X < 144 || x > 284))
        continue;
      if (
        nearWing &&
        max(x - state.eye[0], state.eye[0] - X, y - state.eye[1], state.eye[1] - Y) >
          (name.startsWith("~") ? 39 : 97)
      )
        continue;
      if (
        !sh &&
        state.eye[2] < 35 &&
        name.startsWith("~") &&
        max(x - state.eye[0], state.eye[0] - X, y - state.eye[1], state.eye[1] - Y) > 80
      )
        continue;
      if (
        !seen(
          (x + X) / 2,
          (y + Y) / 2,
          (z + Z) / 2,
          hypot(X - x, Y - y, Z - z) / 2,
          name.startsWith("~"),
        )
      )
        continue;
      gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, o * 4);
    }
    gl.uniform1i(u("tree"), 1);
    gl.bindBuffer(B, inst);
    M.trees.forEach((list, i) => {
      let [o, n] = M.parts[i + M.ordinary],
        a = [];
      for (let t of list)
        if (
          (!main ||
            hypot(state.eye[0] - t[0], state.eye[1] - t[1]) <
              (nearWing ? 77 : insideGym ? 96 : max(155, state.eye[2] * 2.5))) &&
          seen(t[0], t[1], t[2] + 7, 13, n > 10000 && !sh)
        )
          a.push(...t);
      if (!a.length) return;
      gl.bufferSubData(B, 0, new Float32Array(a));
      gl.drawElementsInstanced(gl.TRIANGLES, n, gl.UNSIGNED_INT, o * 4, a.length / 6);
    });
    gl.bindVertexArray(null);
    if (main) drawRooms(seen, time, true);
  }
  const drawActors = makeActors({ B, I, program, common, buf, attr, nearPlane });
  // Photograph the actual models. No external image files or embedded source portraits.

  function snapshot(w, h, fn) {
    const before = [cv.width, cv.height, state.eye, state.yaw, state.pitch, state.fov, state.evening];
    try {
      cv.width = w;
      cv.height = h;
      gl.bindFramebuffer(FB, null);
      gl.viewport(0, 0, w, h);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.depthFunc(gl.LESS);
      state.evening = false;
      state.pitch = 0;
      fn();
    } finally {
      [cv.width, cv.height, state.eye, state.yaw, state.pitch, state.fov, state.evening] = before;
      gl.clearColor(0, 0, 0, 0);
      state.groupShot = false;
      state.dirty = true;
    }
  }
  function stand(p, pos, dir, height) {
    return {
      ...p,
      actor: null,
      seat: false,
      portrait: true,
      pose: "photo",
      dir,
      angle: dir,
      pos,
      height,
    };
  }
  snapshot(312, 260, () => {
    const cards = $("cards").querySelectorAll("canvas");
    classOne.forEach((p, i) => {
      const a = stand(p, here(0, 0), 1.57, 1);
      state.eye = here(-2.19 / state.campusScale, 0, 2.29);
      state.yaw = -PI / 2;
      state.fov = 24.6;
      const color = parseInt(p.look.paper, 16);
      gl.clearColor((color >> 16) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      drawActors([a]);
      cards[i].getContext("2d").drawImage(cv, 0, 0);
    });
  });
  $("takePhoto").disabled = false;
  $("takePhoto").onclick = () => {
    const print = $("print"),
      g = print.getContext("2d");
    const width = 1920,
      height = 900;
    print.width = width;
    print.height = height + 174;
    snapshot(width, height, () => {
      state.groupShot = true;
      state.eye = here(4.2, 0, 2.527);
      state.yaw = PI / 2;
      state.fov = (360 / PI) * Math.atan((3.68 * height) / width / 9.2);
      const order = classOne.filter((a) => a.seat);
      order.splice(Math.floor(order.length / 2), 0, classOne[0]);
      const group = order.map((p, i) => {
        const offset = i - (order.length - 1) / 2,
          y = ((offset * 0.902) / state.campusScale) * 1.12,
          x = -5.01 + 0.036 * offset ** 2;
        const pos = here(x, y);
        return {
          ...stand(p, pos, atan2(state.eye[0] - pos[0], state.eye[1] - pos[1]), p.height),
          group: true,
        };
      });
      draw(null, false, false, 0);
      drawActors(group);
      g.drawImage(cv, 0, 0);
      g.fillStyle = "#fbf6e9";
      g.fillRect(0, height, width, 174);
      g.textAlign = "center";
      g.fillStyle = "#164844";
      g.font = '600 36px "KaiTi","Microsoft YaHei"';
      group.forEach((p) => {
        const d = metric(plus(p.pos, state.eye, -1)),
          x = width / 2 + (height * 0.5 * dot(d, R())) / (dot(d, F()) * halfHeight(state.fov));
        g.fillText(p.name, x, height + 61);
      });
      g.fillStyle = "#b39865";
      g.fillRect(75, height + 91, width - 150, 2);
      g.fillStyle = "#5f634e";
      g.font = '30px "Microsoft YaHei"';
      g.fillText(
        "襄 阳 五 中     ·     2 0 2 1  级 一 班        /        新 民 楼 五 楼     ·     校 园 漫 游 纪 念",
        width / 2,
        height + 146,
      );
    });
    $("savePrint").href = print.toDataURL("image/png");
    $("album").showModal();
  };
  // Cache the campus in color and depth, so a blink or a step doesn't redraw two million static vertices.
  const display = program(blitVertSource, blitFragSource);
  const cLoc = gl.getUniformLocation(display, "groundColor"),
    dLoc = gl.getUniformLocation(display, "groundDepth");
  const cached = gl.createFramebuffer(),
    colorTexture = gl.createTexture(),
    depthTexture = gl.createTexture();
  const formats = [gl.RGBA8, gl.DEPTH_COMPONENT24],
    targets = [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT];
  let saved = null;
  function prepareCache(w, h) {
    if (saved && saved.w === w && saved.h === h) return;
    gl.bindFramebuffer(FB, cached);
    for (let i = 0; i <= 1; i++) {
      const tex = i ? depthTexture : colorTexture;
      gl.activeTexture(gl.TEXTURE4 + i);
      gl.bindTexture(T, tex);
      gl.texImage2D(
        T,
        0,
        formats[i],
        w,
        h,
        0,
        i ? gl.DEPTH_COMPONENT : gl.RGBA,
        i ? gl.UNSIGNED_INT : gl.UNSIGNED_BYTE,
        null,
      );
      gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.framebufferTexture2D(FB, targets[i], T, tex, 0);
    }
    const valid = gl.checkFramebufferStatus(FB) === gl.FRAMEBUFFER_COMPLETE;
    saved = { w, h, fb: cached, valid };
    gl.bindFramebuffer(FB, null);
    gl.activeTexture(gl.TEXTURE0);
  }
  function showCache() {
    gl.bindFramebuffer(FB, null);
    gl.viewport(0, 0, cv.width, cv.height);
    gl.useProgram(display);
    gl.uniform1i(cLoc, 4);
    gl.uniform1i(dLoc, 5);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.ALWAYS);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthFunc(gl.LESS);
  }
  initCrowd();
  let last = 0,
    lastPaint = -1e4,
    lastWorld = -1e4,
    animated = true;
  function tick(t) {
    requestAnimationFrame(tick);
    const dt = clamp((t - last) * 0.001, 0, 0.11);
    last = t;
    if ($("album").open || gallery.open || document.hidden || book.open) {
      state.lastInput = performance.now();
      return;
    }
    if (!state.talking) updateMotion();
    if (!state.talking) updatePeople(dt);
    else state.timeNPC += dt;
    let pool = abs(state.eye[0]) < 77 && abs(state.eye[1] - 251) < 120;
    waterZ = pool ? 0.21 : 0.105;
    let local =
      (wingAt(state.eye[0], state.eye[1]) && state.eye[2] < 27.6) ||
      (gymIn(state.eye[0], state.eye[1]) && state.eye[2] < 32.4 - 0.16 * (state.eye[1] - 33));
    const court =
      state.eye[2] < 25 &&
      abs(state.eye[0]) > 56 &&
      abs(state.eye[0]) < 140 &&
      min(abs(state.eye[1] - 80), abs(state.eye[1] - 195)) < 35;
    const inSight = (x, y, r) => {
      const a = metric([x - state.eye[0], y - state.eye[1], waterZ - state.eye[2]]);
      return (
        dot(a, F()) + r * state.campusScale >
        hypot(...a) *
          Math.cos(Math.atan(halfHeight(state.fov) * hypot(innerWidth / innerHeight, 1)) + 0.05)
      );
    };
    let lake =
      !court &&
      !local &&
      state.eye[2] < 70 &&
      ((pool && inSight(0, 251, 40)) ||
        (!pool &&
          state.eye[0] > 49 &&
          state.eye[0] < 258 &&
          state.eye[1] > 226 &&
          inSight(158, 301, 98)));
    const repaint = state.dirty || !saved || (lake && t - lastWorld > 165);
    if (!repaint && (!animated || t - lastPaint < (compact ? 61 : 39))) return;
    if (repaint) {
      const ratio = min(compact ? 1.12 : 1.5, devicePixelRatio, 1920 / innerWidth);
      if (cv.width !== Math.round(innerWidth * ratio) || cv.height !== Math.round(innerHeight * ratio)) {
        cv.width = Math.round(innerWidth * ratio);
        cv.height = Math.round(innerHeight * ratio);
      }
      prepareCache(cv.width, cv.height);
      if (state.needShadow) {
        draw(shadow, false, true, 0);
        state.needShadow = false;
      }
      if (lake || (state.dirty && !local && state.eye[2] > 33)) draw(ref, true, false, t * 0.001);
      if (saved.valid) draw(saved, false, false, t * 0.001);
      lastWorld = t;
      state.dirty = false;
      radar();
    }
    if (saved.valid) showCache();
    else draw(null, false, false, t * 0.001);
    faces.length = 0;
    const count = drawActors();
    paintFaces();
    if (repaint || abs(state.eye[2] - deckZ - 2) < 2.35) updateTeacherLabel();
    nameTags();
    animated = count > 0 || (state.mode !== "orbit" && state.showPupils && state.eye[2] < 35);
    lastPaint = t;
    $("loading").hidden = true;
  }
  tick(performance.now());
}

export { boot };
