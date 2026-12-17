import { $, bubble } from "../core/dom.js";
import { photoUrl } from "../core/assets";
import { release } from "../controls/navigation.js";
import { max, abs } from "../core/math";
import { staff } from "../npc/roster.js";
import { state } from "../core/state";

const gallery = document.querySelector("dialog#gallery"),
  shots = [
    "01 校园全景.png",
    "02 大成楼.png",
    "03 状元桥与北门.png",
    "04 尚健楼体育馆.png",
    "05 东门.png",
    "06 教学楼内院.png",
    "07 状元路与四院.png",
    "08 球场与大成楼.png",
    "09 大成广场.png",
    "10 校园总平面.png",
    "11 宁静湖.png",
    "12 杏坛.png",
    "13 大成楼 · 暮色广场.png",
    "14 状元桥 · 暮色北门.png",
    "15 大成楼 · 临街立面.png",
    "16 大成楼 · 门廊细部.png",
    "17 银杏东路.png",
    "18 宁静湖 · 垂柳倒影.png",
    "19 东北公园 · 日间.png",
    "20 宁静湖 · 湖畔栈道.png",
    "21 柳岸 · 小桥汀步.png",
    "22 隔湖看知行楼.png",
    "23 宁静湖 · 木桥灯影.png",
    "24 新民楼西望 · 五中夕阳.png",
    "25 新民楼北望 · 晴空.png",
    "26 西田径场 · 日落.png",
    "27 致远亭 · 石上飞泉.png",
    "28 竹径.png",
    "29 公园鸟瞰.png",
    "30 杏坛 · 南望孔子正面.png",
    "31 杏坛 · 北望孔子背面.png",
    "32 新民楼 · 西侧开放连廊.png",
    "33 知行楼 · 东侧开放连廊.png",
    "34 状元路 · 柱灯.png",
    "35 状元桥 · 拱影与睡莲.png",
    "36 状元桥 · 侧岸.png",
    "37 北门 · 石材门楼.png",
    "38 北门 · 暮色.png",
    "39 新民楼 · 沿路正门.png",
    "40 中轴两侧 · 林荫路.png",
    "41 宁静湖 · 隔湖望亭.png",
    "42 状元路 · 西侧路.png",
    "43 尚健楼 · 单坡屋顶.png",
    "44 至善楼 · 沿路正门.png",
    "45 北侧教学楼 · 旧版正门（楼名待核实）.png",
    "46 知行楼 · 沿路正门.png",
  ],
  num = [
    1, 13, 24, 25, 18, 21, 27, 28, 29, 30, 31, 3, 5, 4, 6, 8, 26, 17, 15, 20, 32, 33, 34, 35, 36, 37, 38,
    39, 40, 41, 42, 43, 44, 45, 46, 6, 6, 32, 32, 44, 45, 33, 4, 4, 39, 6, 6, 6, 32, 6, 6, 6, 6, 32, 32,
    32, 6, 6, 39, 6, 6,
  ];
// Match the new views to related pictures in the existing album.
for (const [i, picture] of [39, 44, 45].entries()) {
  for (let j = 0; j < 8; j++) num[120 + 8*i + j] = picture;
  num[144 + 2*i] = num[145 + 2*i] = picture;
}
[5, 18, 11, 17, 39, 10, 26].forEach((picture, i) => { num[150 + i] = picture; });
let slide = 0;
function slideTo(i) {
  slide = (i + shots.length) % shots.length;
  let f = shots[slide];
  $("caption").textContent = f.slice(0, -4);
  $("photo").src = photoUrl(slide);
}
$("photos").onclick = () => {
  release();
  bubble.hidden = true;
  gallery.showModal();
  slideTo(
    max(
      0,
      shots.findIndex(
        (s) =>
          parseInt(s) ===
          num[
            $("loc").value.startsWith("staff") ? staff[+$("loc").value.slice(5)].tag : +$("loc").value
          ],
      ),
    ),
  );
};
$("photo").onerror = () => {
  $("caption").textContent = "图片解码失败，请切换到下一张";
};
gallery.onclose = () => {
  state.dirty = true;
};
$("back").onclick = () => gallery.close();
$("next").onclick = () => slideTo(slide + 1);
$("prev").onclick = () => slideTo(slide - 1);
let touchStart;
$("photo").ontouchstart = (e) => {
  touchStart = e.touches.length === 1 ? e.touches[0].clientX : null;
};
$("photo").ontouchend = (e) => {
  if (touchStart != null) {
    let dx = e.changedTouches[0].clientX - touchStart;
    if (abs(dx) > 55) slideTo(slide + (dx > 0 ? -1 : 1));
  }
  touchStart = null;
};
gallery.onkeydown = (e) => {
  e.stopPropagation();
  if (e.code === "ArrowLeft") $("prev").click();
  if (e.code === "ArrowRight") $("next").click();
};

export { gallery };
