import { chromium } from "playwright";

const target = process.argv[2] || "http://localhost:3211/park/sky";
const targetUrl = new URL(target);
const base = targetUrl.origin;
const modeIndex = Number(process.argv[3] ?? 0); // 0 day, 1 sunset, 2 night
const out = process.argv[4] || `shots/sky-${modeIndex}.png`;
const width = Number(process.argv[5] || 1440);
const height = Number(process.argv[6] || 900);

const browser = await chromium.launch({
  args: [
    "--enable-unsafe-swiftshader",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--ignore-gpu-blocklist",
  ],
});
const ctx = await browser.newContext({
  viewport: { width, height },
  deviceScaleFactor: 1,
  locale: "zh-CN",
});
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text().slice(0, 200));
});

await page.goto(base + "/", { waitUntil: "domcontentloaded" });
await page.evaluate(async () => {
  await fetch("/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ password: "20041028" }),
  });
});

await page.goto(targetUrl.href, { waitUntil: "networkidle" });
await page.waitForTimeout(2600);

if (modeIndex > 0) {
  const box = await page.evaluate((idx) => {
    const modes = Array.from(document.querySelectorAll(".sky-mode"));
    const el = modes[idx];
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  }, modeIndex);
  if (box) {
    await page.mouse.click(box.x, box.y);
    await page.waitForTimeout(4200);
  } else {
    console.log("MODE BUTTON NOT FOUND", modeIndex);
  }
}

if (process.env.ZOOM) {
  const box2 = await page.evaluate(() => {
    const c = document.querySelector("canvas");
    const r = c.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  await page.mouse.move(box2.x, box2.y);
  const times = Number(process.env.ZOOM);
  for (let i = 0; i < times; i++) {
    await page.mouse.wheel(0, -120);
    await page.waitForTimeout(160);
  }
  await page.waitForTimeout(1400);
}
await page.screenshot({ path: out });
const active = await page.evaluate(
  () => document.querySelector(".sky-mode.is-active")?.textContent?.trim(),
);
const state = await page.evaluate(() => {
  const s = window.__skyScene;
  if (!s) return "no scene";
  return {
    mode: s.mode,
    hemi: Number(s.hemi?.intensity?.toFixed(3)),
    dir: Number(s.dirLight?.intensity?.toFixed(3)),
    ambient: Number(s.ambient?.intensity?.toFixed(3)),
    skyTop: s.current?.skyTop?.getHexString?.(),
    bloom: Number(s.bloom?.strength?.toFixed(3)),
    threshold: Number(s.bloom?.threshold?.toFixed(3)),
    fog: s.scene?.fog?.color?.getHexString?.(),
  };
});
console.log("SAVED", out, "| active:", active, "|", JSON.stringify(state));
if (errors.length) console.log("ERRORS", [...new Set(errors)].slice(0, 4));
await browser.close();


