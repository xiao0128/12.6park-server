import { chromium } from "playwright";
import fs from "node:fs";

const base = process.argv[2] || "http://localhost:3210";
const W = Number(process.argv[3] || 390);
const H = Number(process.argv[4] || 844);

const pages = [
  ["gate", "/"],
  ["plaza", "/park"],
  ["ferris", "/park/ferris"],
  ["coaster", "/park/coaster"],
  ["mailbox", "/park/mailbox"],
  ["claw", "/park/claw"],
  ["market", "/park/market"],
  ["dessert", "/park/dessert"],
  ["finale", "/park/finale"],
  ["admin", "/admin"],
];

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, locale: "zh-CN" });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e).slice(0, 120)));

const client = await ctx.newCDPSession(page);

await page.goto(base + "/", { waitUntil: "domcontentloaded" });
await page.evaluate(async () => {
  await fetch("/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password: "20041028" }) });
});

fs.mkdirSync("shots/mobile", { recursive: true });
for (const [name, path] of pages) {
  await page.goto(base + path, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1600);
  // 关掉音乐，避免流式请求拖慢
  await page.evaluate(() => window.__bgm && window.__bgm.pause());
  await page.waitForTimeout(300);
  const { data } = await client.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  fs.writeFileSync(`shots/mobile/${name}.png`, Buffer.from(data, "base64"));
  // 记录是否有横向溢出
  const info = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    iw: window.innerWidth,
  }));
  console.log(name, info.sw > info.iw + 1 ? `OVERFLOW ${info.sw}>${info.iw}` : "ok");
}
if (errors.length) console.log("ERRORS", [...new Set(errors)].slice(0, 4));
await browser.close();
