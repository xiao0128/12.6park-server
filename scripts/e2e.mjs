import { chromium } from "playwright";

const base = "http://localhost:3210";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "zh-CN" });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});

const log = (...a) => console.log("•", ...a);
let failed = 0;
function check(name, ok) {
  console.log(ok ? `PASS  ${name}` : `FAIL  ${name}`);
  if (!ok) failed++;
}

/* 1. 错误口令 */
await page.goto(base + "/", { waitUntil: "networkidle" });
await page.fill("#pass", "11111111");
await page.click(".gate-form__btn");
await page.waitForTimeout(900);
const errText = await page.textContent(".gate-form__msg");
check("错误口令有提示", /不对|再试/.test(errText || ""));

/* 2. 正确口令进入广场 */
await page.fill("#pass", "20041028");
await page.click(".gate-form__btn");
await page.waitForURL("**/park", { timeout: 15000 });
check("正确口令进入广场", page.url().includes("/park"));

/* 3. 手账勾选持久化 */
await page.goto(base + "/park/market", { waitUntil: "networkidle" });
const before = await page.textContent(".market-progress__num");
const firstTodo = page.locator(".market-item:not(.is-done) .market-item__check").first();
await firstTodo.click();
await page.waitForTimeout(1200);
await page.reload({ waitUntil: "networkidle" });
const after = await page.textContent(".market-progress__num");
check("勾选后刷新仍然保留", before !== after);

/* 4. 写一句回忆 */
await page.locator(".market-item__edit").first().click();
await page.fill(".market-item__editor textarea", "自动化测试写下的一句回忆。");
await page.click(".market-item__editorbtns .btn--primary");
await page.waitForTimeout(1200);
await page.reload({ waitUntil: "networkidle" });
const noteShown = await page.locator(".market-item__note").first().textContent();
check("回忆片段保存成功", /自动化测试/.test(noteShown || ""));

/* 5. 邮筒投递 */
await page.goto(base + "/park/mailbox", { waitUntil: "networkidle" });
await page.fill("#letter-content", "这是一封来自自动化测试的信。");
await page.fill(".mail-form__row input", "测试员");
await page.click(".mail-form__submit");
let sent = 0;
try {
  await page.waitForSelector(".mail-sent h3", { timeout: 8000 });
  sent = await page.locator(".mail-sent h3").count();
} catch {
  sent = 0;
}
check("留言投递成功", sent === 1);

/* 6. 后台看到这封信 */
const admin = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const ap = await admin.newPage();
await ap.goto(base + "/admin", { waitUntil: "networkidle" });
await ap.fill(".admin-login__card input", "20041028bee");
await ap.click(".admin-login__card .btn");
await ap.waitForTimeout(1800);
await ap.click("text=留言");
await ap.waitForTimeout(700);
const letterBody = await ap.textContent(".admin-panel");
check("后台能看到她的留言", /自动化测试的信/.test(letterBody || ""));

/* 7. 未登录访问后台/园区被拦截 */
const anon = await browser.newContext();
const anp = await anon.newPage();
await anp.goto(base + "/park/finale", { waitUntil: "networkidle" });
check("未登录访问园区被重定向", anp.url().replace(/\/$/, "") === base);
await anp.goto(base + "/admin", { waitUntil: "networkidle" });
check("未登录看到后台登录页", (await anp.locator(".admin-login").count()) === 1);

if (errors.length) console.log("CONSOLE ERRORS:", [...new Set(errors)].slice(0, 5));
console.log(failed === 0 ? "ALL PASS" : `${failed} FAILED`);
await browser.close();
process.exit(failed === 0 ? 0 : 1);
