import "./world/views.js";
import "./controls/navigation.js";
import "./npc/journal.js";
import "./ui/map.js";
import { release, jump } from "./controls/navigation.js";
import { gallery } from "./ui/gallery.js";
import { $, cv } from "./core/dom.js";
import { boot } from "./render/renderer.js";

function photoOnly(e: unknown) {
  release();
  if (gallery instanceof HTMLDialogElement && gallery.open) gallery.close();

  $("loading")!.hidden = true;
  document.body.classList.add("offline");
  $("back")!.textContent = "重试三维";
  $("back")!.onclick = () => location.reload();
  $("photos")!.click();
  console.warn(e);
}
cv!.addEventListener("webglcontextlost", () => photoOnly(new Error("WebGL 上下文丢失")));
jump(46);
boot().catch(photoOnly);
