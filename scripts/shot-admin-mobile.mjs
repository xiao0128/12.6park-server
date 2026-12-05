import { chromium } from "playwright";
import fs from "node:fs";
const base = process.argv[2] || "http://localhost:3210";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const client = await ctx.newCDPSession(page);
await page.goto(base + "/", { waitUntil: "domcontentloaded" });
await page.evaluate(async () => {
  await fetch("/api/admin/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password: "20041028bee" }) });
});
await page.goto(base + "/admin", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(1800);
const { data } = await client.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
fs.writeFileSync("shots/mobile/admin-in.png", Buffer.from(data, "base64"));
const info = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
console.log("admin-in", info.sw > info.iw + 1 ? "OVERFLOW" : "ok");
await browser.close();
