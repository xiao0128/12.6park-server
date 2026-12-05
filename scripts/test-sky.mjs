import { chromium } from "playwright";

const base = process.argv[2] || "http://localhost:3211";
const browser = await chromium.launch({
  args: [
    "--enable-unsafe-swiftshader",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--ignore-gpu-blocklist",
  ],
});
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "zh-CN" });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));

await page.goto(base + "/", { waitUntil: "domcontentloaded" });
await page.evaluate(async () => {
  await fetch("/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ password: "20041028" }),
  });
});

/* 1. 广场入口 */
await page.goto(base + "/park", { waitUntil: "networkidle" });
const entry = await page.locator(".sky-entry").count();
console.log(entry ? "PASS 广场有 3D 入口" : "FAIL 广场缺少 3D 入口");

/* 2. 从广场点进去 */
await page.click(".sky-entry");
await page.waitForURL("**/park/sky", { timeout: 20000 });
await page.waitForTimeout(3000);
console.log(page.url().includes("/park/sky") ? "PASS 进入云上乐园" : "FAIL 跳转失败");

/* 3. 点击场景里的摩天轮 → 跳去美照馆 */
const box = await page.evaluate(() => {
  const c = document.querySelector("canvas");
  const r = c.getBoundingClientRect();
  return { x: r.x, y: r.y, w: r.width, h: r.height };
});
// 摩天轮在画面左中偏上
let navigated = false;
for (const [fx, fy] of [
  [0.39, 0.32],
  [0.4, 0.28],
  [0.38, 0.36],
  [0.41, 0.24],
]) {
  await page.mouse.move(box.x + box.w * fx, box.y + box.h * fy);
  await page.waitForTimeout(700);
  const hover = await page.evaluate(
    () => document.querySelector(".sky-hover")?.textContent || "",
  );
  if (hover) {
    console.log("HOVER", hover, "at", fx, fy);
    await page.mouse.click(box.x + box.w * fx, box.y + box.h * fy);
    await page.waitForTimeout(2500);
    navigated = page.url().includes("/park/");
    break;
  }
}
console.log(navigated ? `PASS 点 3D 设施跳转 (${page.url()})` : "INFO 未命中可点击设施");

/* 4. 手机端 3D 页 */
const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "zh-CN" });
const mp = await mobile.newPage();
await mp.goto(base + "/", { waitUntil: "domcontentloaded" });
await mp.evaluate(async () => {
  await fetch("/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ password: "20041028" }),
  });
});
await mp.goto(base + "/park/sky?mode=sunset", { waitUntil: "networkidle" });
await mp.waitForTimeout(3200);
await mp.screenshot({ path: "shots/sky-mobile.png" });
const overflow = await mp.evaluate(
  () => document.documentElement.scrollWidth > window.innerWidth + 1,
);
console.log(overflow ? "FAIL 手机端横向溢出" : "PASS 手机端无横向溢出");

/* 5. 底部导航是否含云 */
const dock = await page.evaluate(() => {
  const d = document.querySelector(".zone-dock");
  return d ? d.textContent : "(当前页无 dock)";
});
console.log("DOCK", dock);
if (errors.length) console.log("ERRORS", [...new Set(errors)].slice(0, 4));
await browser.close();

