import portraitTexels from "../assets/scene/portraits.json";
import { max, sin, PI, cos, atan2 } from "../core/math";
import { rooms, schools } from "../world/layout";
import { classOne } from "../npc/roster.js";

function makeAtlas() {
  const size = 4096,
    canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d"),
    uv = {},
    font = '"Microsoft YaHei",sans-serif',
    kai = '"KaiTi","STKaiti",serif';
  let X = 4,
    Y = 4,
    H = 0;

  // Pack the combined room, sign and portrait textures into a single WebGL atlas.
  const tiles = [];
  function paint(...tile) {
    tiles.push(tile);
  }
  function drawTile(id, w, h, color, fn) {
    if (X + w + 5 > size) {
      X = 4;
      Y += H + 8;
      H = 0;
    }
    if (Y + h > size) throw Error("图集超过纹理上限");
    ctx.save();
    ctx.translate(X, Y);
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    fn(ctx, w, h);
    ctx.restore();
    uv[id] = [(X + 0.9) / size, (Y + 0.9) / size, (X + w - 0.9) / size, (Y + h - 0.9) / size];
    X += w + 8;
    H = max(H, h);
  }
  function txt(s, x, y, n, c, face = kai, align = "left") {
    ctx.fillStyle = c;
    ctx.font = n + "px " + face;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillText(s, x, y);
  }
  function line(c, width, ...pts) {
    ctx.beginPath();
    for (let p of pts) ctx.lineTo(...p);
    ctx.strokeStyle = c;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function rect(x, y, w, h, c) {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  }
  const chalk = "#f1efe0",
    lemon = "#ffe394",
    jade = "#8edbcb",
    red = "#ae3527";
  function powder(g, w, h) {
    let seed = 987;
    function r() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    for (let i = 0; i < 1900; i++) {
      g.fillStyle = "rgba(225,247,236," + (0.006 + 0.012 * r()) + ")";
      g.fillRect(w * r(), h * r(), 135 * r(), (r() - 0.5) * 27);
    }
    for (let i = 0; i < 30000; i++) {
      g.fillStyle = i % 2 ? "#f4fffe13" : "#020b1019";
      g.fillRect(w * r(), h * r(), r() * 3, 2);
    }
  }
  // The writing on the side panels remains visible when the display is on.
  for (let i = 0; i < 3; i++)
    paint("lesson" + i, 1696, 468, "#162324", (g, w, h) => {
      let wash = g.createLinearGradient(0, 0, w, 0);
      ["#324040", "#1c2929", "#131c1e", "#27342f"].forEach((c, j) => wash.addColorStop(j / 3, c));
      rect(0, 0, w, h, wash);
      powder(g, w, h);
      function hand(s, x, y, n, c = chalk) {
        for (const [j, ch] of Array.from(s).entries()) {
          g.save();
          g.translate(x, y + 3 * sin(j * 3.7 + y) - j * 0.58);
          g.rotate(0.08 * sin(j * 4.4 + x) - 0.045);
          txt(ch, 0, 0, n + sin(j) * 1.6, c);
          g.restore();
          x += n * (ch.charCodeAt(0) > 255 ? 0.99 : 0.55);
        }
      }
      if (i === 0) {
        hand("椭圆的标准方程", 32, 54, 38);
        hand("x² / 25 + y² / 9 = 1", 35, 129, 35, lemon);
        line("#e3e5d5be", 2, [38, 301], [414, 300], [403, 295]);
        line("#e3e5d5be", 2, [226, 424], [226, 183], [220, 192]);
        g.beginPath();
        g.ellipse(226, 301, 154, 92, 0, 0, 2 * PI);
        g.strokeStyle = jade;
        g.lineWidth = 3;
        g.stroke();
        line("#ffae85", 2, [103, 301], [306, 222], [349, 301]);
        hand("F₁", 85, 328, 23);
        hand("F₂", 335, 328, 23);
      } else {
        hand(i === 1 ? "整本书阅读" : "匀变速直线运动", 32, 64, 39, lemon);
        (i === 1
          ? ["《平凡的世界》", "  路遥", "孙少安  ·  孙少平", "选择与命运"]
          : ["v = v₀ + at", "x = v₀t + ½at²", "v² − v₀² = 2ax", "注意单位换算"]
        ).forEach((s, j) => hand(s, 32, 149 + 76 * j, 34, j === 2 ? jade : chalk));
      }
      hand("语文阅读", 1265, 62, 42);
      hand("1. 人物形象", 1260, 139, 35);
      hand("2.《大练习》", 1264, 205, 34);
      hand("英   限时训练", 1267, 284, 30, "#f4ac83");
      hand("生   订正错题", 1267, 341, 32, jade);
      hand("物   小本作业", 1263, 402, 31, lemon);
      powder(g, w, h);
    });
  function toolsBar(w, h) {
    rect(0, h - 41, w, 41, "#cddbe0");
    rect(w / 2 - 166, h - 40, 43, 40, "#37884f");
    ["➤", "✎", "◇", "T", "↶", "•••", "▣", "▤"].forEach((s, j) =>
      txt(s, w / 2 - 144 + j * 41, h - 25, 18, j ? "#354857" : "white", font, "center"),
    );
    ["选择", "笔", "橡皮", "文本", "撤销", "更多", "展台", "助手"].forEach((s, j) =>
      txt(s, w / 2 - 144 + j * 41, h - 8, 9, j ? "#354857" : "white", font, "center"),
    );
    txt("☰    ◩", 20, h - 18, 17, "#43596a", font);
    txt("‹     1/1     ›", w - 94, h - 18, 14, "#43596a", font);
  }
  paint("screen0", 1136, 630, "#dae6ee", (g, w, h) => {
    const l = g.createRadialGradient(624, 371, 12, 568, 310, 680);
    l.addColorStop(0, "#e6f0f4");
    l.addColorStop(1, "#9eb9ce");
    rect(0, 0, w, h, l);
    const copy = [
      "　　今天和大家分享的是路遥的长篇小说《平凡的世界》。故事从黄土",
      "高原上的双水村写起，讲述了孙少安、孙少平兄弟俩的生活。",
      "　　少安留在故乡，少平走向远方。面对生活中的困境和选择，他们",
      "走上了不同的路。读到这里，你更理解谁的选择？",
      "　　请从书中找一个细节，说说人物的语言和行动，怎样让我们看见",
      "一个平凡人的勇气和坚持。",
      "　　当你感到疲惫、迷茫的时候，也许可以再翻开这本书。希望这些",
      "普通人的故事，能给你带来光亮和希望。",
    ];
    copy.forEach((s, j) =>
      txt(s, 45, 64 + j * 58 + Math.floor(j / 2) * 22, 32, "#152739", '"SimSun","Songti SC",serif'),
    );
    toolsBar(w, h);
  });
  for (let i of [1, 2])
    paint("screen" + i, 800, 438, "#dceaf1", (g, w, h) => {
      txt(i === 1 ? "《平凡的世界》   路遥" : "速度与时间的关系", 52, 58, 33, "#1e3647");
      if (i === 1) {
        [
          "孙少安与孙少平的人生道路有哪些不同？",
          "找出两段描写他们劳动的文字，圈出其中的动词。",
          "结合小说的时代背景，谈谈你对书名的理解。",
        ].forEach((s, j) => txt(s, 54, 150 + j * 79, 27, "#19333e"));
      } else {
        for (let j = 0; j < 15; j++) line("#a6beca", 1, [97 + j * 41, 100], [97 + j * 41, 360]);
        for (let j = 0; j < 7; j++) line("#a6beca", 1, [96, 112 + j * 41], [690, 112 + j * 41]);
        line("#254452", 3, [97, 90], [97, 358], [714, 358]);
        line("#bf4222", 4, [98, 290], [625, 109]);
        txt("t", 705, 379, 25, "#203747");
        txt("v", 71, 109, 25, "#203747");
        txt("v = v₀ + at", 284, 133, 30, "#203747");
      }
      toolsBar(w, h);
    });
  paint("logo", 256, 44, "#252b2c", () => txt("seewo", 128, 21, 36, "#bdc6c5", font, "center"));
  paint("poster", 290, 412, "#f7ecd4", (g) => {
    rect(0, 0, 290, 75, "#a22923");
    txt("社会主义核心价值观", 145, 42, 27, "#fff9dd", kai, "center");
    ["富强   民主", "文明   和谐", "自由   平等", "公正   法治", "爱国   敬业", "诚信   友善"].forEach(
      (s, i) => txt(s, 145, 114 + i * 49, 32, "#ae382a", kai, "center"),
    );
    for (let i = 0; i < 3; i++)
      line(
        ["#efae38", "#d76728", "#a42728"][i],
        15,
        [0, 375 + i * 13],
        [170, 409 + i * 12],
        [300, 378 + i * 12],
      );
  });

  paint("rear", 1510, 400, "#16493e", (g, w, h) => {
    txt("五 中 · 校 园 剪 影", 755, 68, 52, lemon, kai, "center");
    const text = [
      ["大成广场", "清 晨  ·  朗 读", "书声与朝阳相伴"],
      ["宁静湖畔", "午 后  ·  漫 步", "柳影轻拂水面"],
      ["状元桥头", "傍 晚  ·  远 望", "晚霞映在桥边"],
    ];
    for (let j = 0; j < 3; j++) {
      let x = 245 + 510 * j;
      text[j].forEach((s, i) => txt(s, x, 145 + i * 52, i ? 29 : 36, i ? chalk : jade, kai, "center"));
      if (j < 2) line("#ffffff77", 2, [x + 255, 114], [x + 255, 300]);
    }
    for (let j = 0; j < 3; j++) {
      let pts = Array.from({ length: 310 }, (_, i) => [i * 5, 359 + j * 12 + 14 * sin(0.06 * i + j)]);
      line(jade, 3, ...pts);
    }
    for (let x of [90, 1390])
      for (let j = 0; j < 9; j++)
        line(
          lemon,
          4,
          [x, 330],
          [x + 38 * sin(j * 7.3), 296 - 10 * j],
          [x + 96 * cos(j * 6.67), 271 - j * 13],
        );
    powder(g, w, h);
  });
  paint("motto", 1504, 90, "#f8f4e9", (g, w, h) => {
    for (let i = 0; i < 8; i++)
      txt("文明振奋求实创新"[i], (w * (i + 0.5)) / 8, 47, 79, red, kai, "center");
  });
  paint("flag", 318, 212, "#dd261b", (g) => {
    for (let [x, y, r, a] of [
      [5, 5, 3, -PI / 2],
      [10, 2, 1, atan2(3, -5)],
      [12, 4, 1, atan2(1, -7)],
      [12, 7, 1, atan2(-2, -7)],
      [10, 9, 1, atan2(-4, -5)],
    ]) {
      g.beginPath();
      for (let j = 0; j < 10; j++) {
        let rad = (j % 2 ? 0.382 : 1) * r,
          b = a + (j * PI) / 5;
        g.lineTo((x + rad * cos(b)) * 10.6, (y + rad * sin(b)) * 10.6);
      }
      g.fillStyle = "#ffde36";
      g.fill();
    }
  });
  paint("clock", 300, 300, "#fcfbef", (g, w, h) => {
    for (let j = 0; j < 60; j++) {
      let a = (j * PI) / 30,
        x = sin(a),
        y = -cos(a),
        r = j % 5 ? 135 : 126;
      line("#212c2e", j % 5 ? 2 : 4, [150 + x * r, 150 + y * r], [150 + x * 142, 150 + y * 142]);
      if (j % 5 === 0) txt(j / 5 || 12, 150 + x * 104, 150 + y * 104, 26, "#20282b", font, "center");
    }
    line("#202b30", 10, [94, 102], [150, 150], [251, 91]);
    line("#bb4129", 3, [150, 150], [101, 262]);
  });
  paint("notice", 744, 534, "#115e68", (g, w, h) => {
    txt("班  务  栏", w / 2, 45, 43, "#fffae4", font, "center");
    for (let j = 0; j < 4; j++) {
      let x = 23 + (j % 2) * 357,
        y = 83 + Math.floor(j / 2) * 219;
      rect(x, y, 337, 201, j % 2 ? "#ffe8cc" : "#fdfcf7");
      txt(["课程表", "值日安排", "学习计划", "图书角"][j], x + 170, y + 27, 20, red, font, "center");
      for (let n = 0; n < 7; n++) {
        line("#8596a0", 1, [x + 11, y + 51 + n * 23], [x + 326, y + 51 + n * 23]);
        if (n < 6)
          for (let l = 0; l < 5; l++)
            txt(
              j === 0
                ? ["语文", "数学", "英语", "体育", "物理", "历史", "化学", "地理"][(l * 7 + n) % 8]
                : j === 1
                  ? ["地面", "黑板", "门窗", "讲台", "桌椅"][l]
                  : "────",
              x + 42 + l * 62,
              y + 63 + n * 23,
              13,
              "#374957",
              font,
              "center",
            );
      }
      if (j < 2)
        for (let n = 0; n < 6; n++)
          line("#8596a0", 1, [x + 11 + n * 63, y + 51], [x + 11 + n * 63, y + 189]);
    }
  });
  for (const label of new Set([...rooms.map((r) => r.no), "小教室"])) {
    paint("no" + label, 165, 74, label === "办公室" ? "#265667" : "#166369", (g, w, h) => {
      rect(0, 0, 8, h, "#dfbe7c");
      txt(label, 86, 36, label.length > 3 ? 33 : 40, "#fffff9", font, "center");
    });
  }
  for (let i = 0; i < 5; i++) {
    paint("floor" + i, 220, 146, "#146165", (g, w, h) =>
      txt(i + 1 + " F", 110, 69, 84, "#fffcec", font, "center"),
    );
  }
  paint("gym", 1390, 154, "#a53324", (g, w, h) => {
    for (let i = 0; i < 8; i++)
      txt("襄阳五中·尚健楼"[i], (w * (i + 0.5)) / 8, 80, 102, "#fff8d4", kai, "center");
  });
  paint("score", 534, 236, "#101e2a", (g, w, h) => {
    txt("主 队             客 队", 267, 43, 32, "#f3dfae", font, "center");
    txt("  00    10:00    00  ", 267, 138, 51, "#ff7942", "Consolas", "center");
  });
  for (let j of [0, 1])
    paint(j ? "women" : "men", 310, 110, j ? "#96565c" : "#326373", () =>
      txt(j ? "女卫生间" : "男卫生间", 155, 60, 57, "#fff", font, "center"),
    );
  paint("wc", 356, 108, "#2b555e", () => txt("卫生间", 178, 58, 66, "#ffffff", font, "center"));
  paint("shirts", 370, 88, "#f4f3ef", (g) => {
    g.font = "bold 54px Arial";
    g.strokeStyle = "#272638";
    g.lineWidth = 3;
    g.textAlign = "center";
    g.strokeText("CLASS ONE", 185, 62);
  });
  paint("plaquette", 640, 188, "#1d1815", () =>
    txt("亭  遠  致", 320, 97, 126, "#e8b655", kai, "center"),
  );
  paint("leafSpray", 512, 512, "rgba(0,0,0,0)", (g) => {
    g.clearRect(0, 0, 512, 512);
    let seed = 88;
    function rnd() {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    }
    for (let i = 0; i < 43; i++) {
      let x = 256 + (rnd() - 0.5) * 395,
        y = 54 + rnd() * 374;
      line("#564928", 2, [256, 500], [x, y]);
      for (let j = 0; j < 22; j++) {
        const t = 0.1 + 0.91 * rnd(),
          a = atan2(y - 500, x - 256) + (j % 2 ? 1 : -1) * (0.39 + rnd());
        g.save();
        g.translate(256 + (x - 256) * t, 500 + (y - 500) * t);
        g.rotate(a);
        g.fillStyle = ["#537828", "#81a63c", "#b0c547", "#416722", "#638f39"][Math.floor(rnd() * 5)];
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(18, -14, 36, 0);
        g.quadraticCurveTo(12, 12, 0, 0);
        g.fill();
        g.restore();
      }
    }
  });

  // Each portrait has a different mesh and UV rectangle.
  portraitTexels.forEach(([w, h, s], i) =>
    paint("portrait" + (45 + i), w, h, "#000", (g) => {
      const bytes = atob(s),
        im = g.createImageData(w, h);
      for (let k = 0; k < w * h; k++) {
        for (let j = 0; j < 3; j++) im.data[4 * k + j] = bytes.charCodeAt(3 * k + j);
        im.data[4 * k + 3] = 255;
      }
      g.putImageData(im, X, Y);
    }),
  );

  paint("oneSign", 400, 182, "#0f5659", (g, w, h) => {
    rect(0, 0, 12, h, "#e4bf76");
    txt("2021 级", 204, 43, 40, "#f2dba8", font, "center");
    txt("一  班", 204, 117, 76, "#fffbea", font, "center");
  });
  function plane(x, y, r) {
    line(
      chalk,
      3,
      [x - 70 * r, y - 15 * r],
      [x + 67 * r, y - 43 * r],
      [x - 9 * r, y + 31 * r],
      [x - 24 * r, y + 5 * r],
      [x - 70 * r, y - 15 * r],
    );
    line(
      chalk,
      2,
      [x - 24 * r, y + 5 * r],
      [x + 67 * r, y - 43 * r],
      [x - 35 * r, y + 20 * r],
      [x - 40 * r, y + 43 * r],
      [x - 24 * r, y + 5 * r],
    );
    gDash(x, y, r);
  }
  function gDash(x, y, r) {
    ctx.setLineDash([9, 10]);
    ctx.strokeStyle = "#f4dfb4";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 60 * r, y + 15 * r);
    ctx.bezierCurveTo(x - 265 * r, y + 104 * r, x - 110 * r, y - 79 * r, x - 210 * r, y + 7 * r);
    ctx.quadraticCurveTo(x - 249 * r, y + 44 * r, x - 293 * r, y + 16 * r);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  paint("oneBoard", 1696, 468, "#194a40", (g, w, h) => {
    for (let [x, s, parts] of [
      [48, "班 会", ["一、回到教室", "二、同学见面", "三、拍张合影"]],
      [1175, "课 间", ["开窗通风", "擦黑板，理讲台", "走廊慢行，不追跑"]],
    ]) {
      txt(s, x, 74, 55, lemon);
      line("#eae5c597", 2, [x, 119], [x + 396, 117]);
      parts.forEach((v, i) => txt(v, x + 3, 184 + 80 * i, 37, i === 2 ? jade : chalk));
    }
    plane(1530, 373, 0.76);
    powder(g, w, h);
  });
  paint("oneScreen", 712, 430, "#f4f2df", (g, w, h) => {
    rect(0, 0, w, 14, "#17645b");
    txt("襄 阳 五 中", 356, 73, 38, "#925635", kai, "center");
    txt("2021 级 一 班", 356, 179, 84, "#194f50", kai, "center");
    line("#97783e", 2, [218, 244], [494, 244]);
    txt("新 民 楼   ·   五 楼", 356, 295, 30, "#6f5d3d", kai, "center");
    for (let j = 0; j < 3; j++) {
      g.fillStyle = ["#bed6c8", "#8bb8ad", "#51857f"][j];
      g.beginPath();
      for (let i = 0; i <= w; i++)
        g.lineTo(i, 361 + j * 25 + sin(0.019 * i + j) * 16 + cos(0.032 * i + 3 * j) * 11);
      g.lineTo(w, h);
      g.lineTo(0, h);
      g.fill();
    }
  });
  paint("oneRear", 1536, 412, "#17473f", (g, w, h) => {
    txt("襄 阳 五 中", 768, 58, 36, lemon, kai, "center");
    txt("二〇二一级 · 一班", 768, 165, 82, chalk, kai, "center");
    line("#ffdc91", 3, [444, 239], [1092, 237]);
    txt("新 民 楼    /    2 0 2 1  —  2 0 2 4", 768, 283, 30, jade, kai, "center");
    plane(1369, 105, 1.2);
    plane(342, 88, 0.92);
    for (let s of [0, 1]) {
      const x = 51 + s * 1066;
      line(
        jade,
        4,
        [x, 341],
        [x, 223],
        [x + 140, 223],
        [x + 140, 195],
        [x + 274, 195],
        [x + 274, 223],
        [x + 367, 223],
        [x + 367, 342],
      );
      line(jade, 3, [x + 130, 196], [x + 206, 147], [x + 285, 196]);
      for (let i = 0; i < 9; i++)
        for (let j = 0; j < 3; j++) {
          let a = x + 14 + i * 39,
            b = 239 + j * 31;
          line(i % 3 ? jade : lemon, 2, [a, b], [a + 24, b], [a + 24, b + 17], [a, b + 17], [a, b]);
        }
    }
    for (let j = 0; j < 3; j++)
      line(
        j ? jade : chalk,
        2,
        ...Array.from({ length: 306 }, (_, i) => [5 * i, 358 + j * 15 + 8 * sin(i * 0.076 + j)]),
      );
    powder(g, w, h);
  });
  classOne.forEach((p, i) => {
    if (p.seat)
      paint("name" + i, 256, 100, "#fff6da", (g, w, h) => {
        rect(0, 0, 9, h, "#32746e");
        txt(p.name, 132, 50, 54, "#204340", kai, "center");
      });
  });
  const way = (id, label, sub, accent = "#f0cb7a") =>
    paint(id, 432, 142, "#135356", (g, w, h) => {
      rect(0, 0, 11, h, accent);
      rect(25, 84, 385, 2, "#74998c");
      txt(label, w / 2 + 4, 45, 46, "#fffbed", font, "center");
      txt(sub, w / 2 + 4, 112, 26, accent, font, "center");
    });
  way("crossTitle", "X 形楼梯", "南 北 两 翼  ·  共 用 平 台");
  way("cornerTitle", "楼  梯", "教 学 区   /   连 廊");
  way("higher", "上  楼   ↗", "U P");
  way("lower", "下  楼   ↘", "D O W N", "#a8dbd7");
  way("southEnd", "南  翼", "教 室   ·   走 廊");
  way("northEnd", "北  翼", "教 室   ·   走 廊");
  way("toCross", "X 形楼梯", "门 厅   ·   楼 梯");
  way("bridgeWay", "西侧连廊", "南 翼    ↔    北 翼");
  way("toClassOne", "五楼一班", "北 翼   ·   西 北 角");
  for (let j = 0; j < 4; j++)
    paint("mid" + j, 260, 130, "#18565a", (g, w, h) => {
      rect(0, 0, 8, h, "#efc879");
      txt(j + 1 + " — " + (j + 2) + " F", 134, 43, 42, "#fffbea", font, "center");
      txt("半 层 平 台", 134, 97, 24, "#ffe3a9", font, "center");
    });

  paint("northPlaque", 480, 128, "#393939", (g,w,h) => {
    g.strokeStyle = "#af9152";
    g.lineWidth = 2;
    g.strokeRect(5, 5, w-10, h-10);
    txt(schools[2][0], w/2, h/2, 84, "#efbf65", kai, "center");
  });
  paint("eastPlaque", 512, 105, "#17232d", (g,w,h)=>{
    g.strokeStyle="#b09a62";g.lineWidth=3;g.strokeRect(5,5,w-10,h-10);
    txt("襄 阳 五 中",w/2,54,80,"#ebcb80",kai,"center");
  });
  paint("foodBoard", 236, 320, "#f4efd9", (g,w,h)=>{
    rect(0,0,w,70,"#265754");
    txt("早 餐",w/2,35,43,"#f8efd6",kai,"center");
    ["豆腐面","重庆小面","热干面","刀削面","油泼面"].forEach((label,i)=>{
      txt(label,w/2,101+46*i,31,"#334137",font,"center");
      rect(22,122+46*i,192,1,"#cbb994");
    });
  });
  paint("gateBoard", 450, 145, "#efe6d3", (g,w,h)=>{
    rect(0,0,w,34,"#9a3226");txt("校 园 公 告 栏",225,17,23,"#fff8db",font,"center");
    for(let i=0;i<7;i++){
      rect(9+i*63,40,54,97,"#fffcf5");
      rect(17+i*63,47,38,6,i%2?"#7f3a32":"#256473");
      for(let j=0;j<12;j++)rect(15+i*63,60+j*6,43-((i+3)*j)%16,2,"#9b9890");
    }
  });
  for (const tile of tiles.sort((a, b) => b[2] - a[2])) drawTile(...tile);

  return { canvas, uv };
}

export { makeAtlas };
