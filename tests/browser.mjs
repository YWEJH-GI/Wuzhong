import { chromium } from "playwright-core";
import { preview, createServer } from "vite";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";

const modes = process.argv.slice(2).filter(x => !x.startsWith("--views="));
const snapshots = process.argv.find(x=>x.startsWith("--views="))?.slice(8).split(",");
if (!modes.length) modes.push("web", "offline");
await mkdir("test-results", { recursive: true });
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge", headless: true,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-first-run"]
});
try {
  for (const mode of modes) {
    let server, url;
    const options = { host: "127.0.0.1", port: 0, open: false };
    if (mode === "web") {
      server = await preview({ preview: options, logLevel: "error", base: "/campus/" });
      url = server.resolvedUrls.local[0];
    } else if (mode === "dev") {
      server = await createServer({ server: options, logLevel: "error" });
      await server.listen();
      url = server.resolvedUrls.local[0];
    } else {
      url = pathToFileURL(resolve(mode === "offline" ? "release/五中漫游_离线版.html" : mode)).href;
    }
    const page = await browser.newPage({ viewport: { width: 860, height: 520 } });
    page.setDefaultTimeout(180000);
    const errors = [], requests = [];
    page.on("pageerror", e => { errors.push(e.message); console.error(e.stack); });
    page.on("console", m => {
      if (["error", "warning"].includes(m.type()) && !m.text().includes("GL Driver"))
        console.log(mode, m.type(), m.text().slice(0,400));
    });
    page.on("request", r => {if (/^https?:/.test(r.url())) requests.push(r.url())});
    page.on("response", r => { if (r.status() >= 400) errors.push(r.url().slice(0,100)) });
    if (!server) await page.context().setOffline(true);
    // Pause between frames to make comparison reproducible even on software WebGL.
    await page.addInitScript(() => {
      const native = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = cb => {
        if (cb.toString().includes("requestAnimationFrame(")) {
          window.nextCampusFrame = () => cb(performance.now());
          return 1;
        }
        return native(cb);
      };
    });
    try {
      await page.goto(url);
      assert.deepEqual(errors, []);
      await page.waitForFunction(() => document.querySelector("#loading").hidden, null, { polling: 200 });
      const stats = await page.evaluate(() => ({
        fallback: document.body.classList.contains("offline"),
        selected: document.querySelector("#loc").value,
        views: document.querySelectorAll('#loc option').length,
        staff: document.querySelectorAll('#loc option[value^=staff]').length,
        gl: document.querySelector("#v").getContext("webgl2").getError()
      }));
      console.log(mode, stats);
      assert(!stats.fallback && stats.selected === "46" && stats.gl === 0 && stats.staff === 15);
      assert.equal(requests.filter(r => /\.webp$/.test(r)).length, 0);
      const capture = name => page.screenshot({ path: "test-results/" + (server || mode === "offline" ? mode : "original") + "-" + name + ".png" });
      await capture("class");
      const jump = value => page.evaluate(value => {
        const loc = document.getElementById("loc");
        loc.value = value;
        if (!loc.selectedOptions.length) throw Error(value);
        loc.dispatchEvent(new Event("change"));
        window.nextCampusFrame();
      }, value);
      const defaultViews = mode === "offline"
        ? ["118","119","144","120","151","staff0"]
        : ["27","32","33","51","58","119","144","145","127","146","138","148","150","151","152","153","154","155","156","staff0"];
      const baselineViews = ["51","58","119","staff0"];
      for (const id of snapshots ?? (server || mode === "offline" ? defaultViews : baselineViews)) {
        await jump(id);
        await capture(id);
        console.log(mode,id,await page.locator("#loc option:checked").textContent());
      }
      assert.deepEqual(errors, []);
      if (snapshots) continue;
      await page.evaluate(() => document.querySelector("#speaker").click());
      assert(await page.locator("#talkbox").isVisible());
      await page.evaluate(() => {
        document.querySelector("#answers button").click();
        document.querySelector("#endTalk").click();
        document.querySelector("#cohort").click();
      });
      assert(await page.locator("#book").isVisible());
      await page.evaluate(() => document.querySelector("#takePhoto").click());
      assert(await page.locator("#album").isVisible());
      assert(await page.evaluate(() => document.querySelector("#savePrint").href.startsWith("data:image/png")));
      await page.evaluate(() => {
        document.querySelector("#album").close();
        document.querySelector("#book").close();
        document.querySelector("#photos").click();
      });
      await page.evaluate(() => document.querySelector("#photo").decode());
      await page.evaluate(() => document.querySelector("#next").click());
      await page.evaluate(() => document.querySelector("#photo").decode());
      if (mode === "web") assert.equal(requests.filter(r=>r.endsWith(".webp")).length, 2);
      if (mode === "offline" || server) {
        for (const [id, title] of [["138","北侧教学楼"], ["153","银杏东路"]]) {
          await page.evaluate(id => {
            document.querySelector("#gallery").close();
            document.querySelector("#loc").value = id;
            document.querySelector("#photos").click();
          }, id);
          await page.evaluate(() => document.querySelector("#photo").decode());
          assert((await page.locator("#caption").textContent()).includes(title));
        }
      }
      if (!server) assert.deepEqual(requests, []);
      assert.deepEqual(errors, []);
      console.log(mode, "通过楼梯、阳台、对话、师友录、合影及图集测试");
    } finally {
      await page.close();
      await server?.close();
    }
  }
} finally {
  await browser.close();
}
