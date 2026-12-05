import { chromium } from "playwright";

const base = process.argv[2] || "http://localhost:3210";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader"],
});
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "zh-CN" });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e).slice(0, 140)));

await page.goto(base + "/", { waitUntil: "domcontentloaded" });
const login = await page.evaluate(async () => {
  const r = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ password: "20041028" }),
  });
  return r.status;
});
console.log(login === 200 ? "PASS 口令登录" : "FAIL 口令登录");

const checks = [
  ["/park", ".plaza__title", "中心广场"],
  ["/park/market", ".market-progress", "手作市集"],
  ["/park/mailbox", ".mail-form", "许愿邮筒"],
  ["/park/claw", ".claw", "抓娃娃机"],
  ["/park/dessert", ".dessert-board", "甜品站"],
  ["/park/finale", ".finale-letter", "烟花广场"],
  ["/park/sky", "canvas", "云上乐园"],
];

for (const [path, sel, name] of checks) {
  await page.goto(base + path, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);
  const ok = (await page.locator(sel).count()) > 0;
  console.log(ok ? `PASS ${name}` : `FAIL ${name} (${path} 缺 ${sel})`);
}

// 后台
const admin = await browser.newContext();
const ap = await admin.newPage();
await ap.goto(base + "/admin", { waitUntil: "domcontentloaded" });
const hasLogin = (await ap.locator(".admin-login").count()) > 0;
console.log(hasLogin ? "PASS 后台登录页" : "FAIL 后台登录页");

if (errors.length) console.log("ERRORS", [...new Set(errors)].slice(0, 4));
await browser.close();
