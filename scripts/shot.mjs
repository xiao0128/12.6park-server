import { chromium } from "playwright";
import fs from "node:fs";

const [, , url, out, wStr, hStr, mode] = process.argv;
const width = Number(wStr || 1440);
const height = Number(hStr || 900);

const browser = await chromium.launch({
  args: [
    "--enable-unsafe-swiftshader",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--ignore-gpu-blocklist",
    "--enable-webgl",
  ],
});
const context = await browser.newContext({
  viewport: { width, height },
  deviceScaleFactor: 1,
  locale: "zh-CN",
});
const page = await context.newPage();
const errors = [];
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
page.on("pageerror", (e) => errors.push(String(e)));

const base = new URL(url).origin;
const parts = (mode || "").split(",");
for (const part of parts) {
  if (part.startsWith("login:")) {
    await page.goto(base + "/", { waitUntil: "domcontentloaded" });
    const r = await page.evaluate(async (password) => {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      return res.status;
    }, part.slice(6));
    console.log("VISITOR LOGIN", r);
  }
  if (part.startsWith("admin:")) {
    await page.goto(base + "/", { waitUntil: "domcontentloaded" });
    const r = await page.evaluate(async (password) => {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      return res.status;
    }, part.slice(6));
    console.log("ADMIN LOGIN", r);
  }
}

await page.goto(url, { waitUntil: "networkidle", timeout: 60000 }).catch(() => {});
await page.waitForTimeout(Number(process.env.WAITMS || 1500));
if (process.env.SCROLL) {
  const y = Number(process.env.SCROLL);
  await page.evaluate((v) => window.scrollTo(0, v), y);
  await page.waitForTimeout(900);
}
if (process.env.CLICK) {
  try {
    await page.click(process.env.CLICK, { timeout: 8000 });
    await page.waitForTimeout(Number(process.env.WAIT || 2400));
  } catch (e) {
    console.log("CLICK FAILED", String(e).slice(0, 200));
  }
}
fs.mkdirSync("shots", { recursive: true });
await page.screenshot({ path: out, fullPage: process.env.FULL === "1" });
console.log("SAVED", out);
if (errors.length) {
  const uniq = [...new Set(errors)].slice(0, 6);
  console.log("ERRORS:\n" + uniq.map((e) => e.slice(0, 400)).join("\n---\n"));
}
await browser.close();
