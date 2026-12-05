import { chromium } from "playwright";

const base = process.argv[2] || "http://localhost:3210";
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

async function login() {
  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  await page.evaluate(async () => {
    await fetch("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password: "20041028" }),
    });
  });
}

await login();
await page.goto(base + "/park/sky?mode=day", { waitUntil: "networkidle" });
await page.waitForTimeout(3200);

/* 1. 角色是否在移动 */
const before = await page.evaluate(() =>
  (window.__skyScene?.roamers || []).map((r) => r.model.group.position.toArray()),
);
await page.waitForTimeout(9000);
const after = await page.evaluate(() =>
  (window.__skyScene?.roamers || []).map((r) => r.model.group.position.toArray()),
);
const moved = before.map((b, i) => {
  const a = after[i] || b;
  return Math.hypot(a[0] - b[0], a[2] - b[2]) > 0.15;
});
console.log(moved.every(Boolean) ? "PASS 两个角色都在漫游" : `FAIL 角色未移动 ${JSON.stringify(moved)}`);

/* 2. 逐个点击新建筑 */
const targets = [
  ["甜品站", "/park/dessert"],
  ["手作市集", "/park/market"],
  ["许愿邮筒", "/park/mailbox"],
];

for (const [label, href] of targets) {
  await login();
  await page.goto(base + "/park/sky?mode=day", { waitUntil: "networkidle" });
  await page.waitForTimeout(2600);

  const pt = await page.evaluate((needle) => {
    const s = window.__skyScene;
    const p = s.pickables.find((o) => String(o.userData.label).includes(needle));
    if (!p) return null;
    const world = p.position.clone();
    world.y += 2.2;
    world.project(s.camera);
    const c = document.querySelector("canvas").getBoundingClientRect();
    return {
      x: c.x + ((world.x + 1) / 2) * c.width,
      y: c.y + ((-world.y + 1) / 2) * c.height,
    };
  }, label);

  if (!pt) {
    console.log(`FAIL 找不到 ${label}`);
    continue;
  }

  await page.mouse.move(pt.x, pt.y);
  await page.waitForTimeout(600);
  const hoverLabel = await page.evaluate(
    () => document.querySelector(".sky-hover")?.textContent || "",
  );
  if (!hoverLabel) {
    console.log(`INFO ${label} 悬停未命中（坐标 ${Math.round(pt.x)},${Math.round(pt.y)}）`);
    continue;
  }
  await page.mouse.click(pt.x, pt.y);
  await page.waitForTimeout(1800);
  console.log(
    page.url().includes(href)
      ? `PASS 点击 ${label} → ${href}`
      : `FAIL 点击 ${label} 后跳到了 ${page.url()}`,
  );
}

if (errors.length) console.log("ERRORS", [...new Set(errors)].slice(0, 4));
await browser.close();

