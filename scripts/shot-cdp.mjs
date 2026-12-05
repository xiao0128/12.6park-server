import { chromium } from "playwright";
import fs from "node:fs";

const [, , url, out, wStr, hStr, mode] = process.argv;
const width = Number(wStr || 1440);
const height = Number(hStr || 950);
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader","--use-gl=angle","--use-angle=swiftshader"] });
const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, locale: "zh-CN" });
const page = await ctx.newPage();
const base = new URL(url).origin;

for (const part of (mode || "").split(",")) {
  if (part.startsWith("login:")) {
    await page.goto(base + "/", { waitUntil: "domcontentloaded" });
    await page.evaluate(async (pw) => {
      await fetch("/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password: pw }) });
    }, part.slice(6));
  }
}

await page.goto(url, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(Number(process.env.WAITMS || 2500));
if (process.env.SCROLL) {
  await page.evaluate((y) => window.scrollTo(0, Number(y)), process.env.SCROLL);
  await page.waitForTimeout(700);
}
if (process.env.CLICK) {
  try {
    await page.click(process.env.CLICK, { timeout: 8000 });
    await page.waitForTimeout(Number(process.env.WAIT || 2000));
  } catch (e) { console.log("CLICK FAILED", String(e).slice(0, 120)); }
}

const client = await ctx.newCDPSession(page);
const { data } = await client.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
fs.mkdirSync("shots", { recursive: true });
fs.writeFileSync(out, Buffer.from(data, "base64"));
console.log("SAVED", out);
await browser.close();
