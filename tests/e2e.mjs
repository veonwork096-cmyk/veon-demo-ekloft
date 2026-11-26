// Key scenarios of the homepage, run against a running server:
//   npm run preview   (or npm run dev)  ->  npm run test:e2e -- http://localhost:4321/
// Playwright is taken from the studio tools folder (~/.veon/tools, `veon_project.py doctor --install-tools`),
// so the site itself has no test dependencies. Override with VEON_TOOLS=<dir>.
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { join } from "node:path";
import { existsSync, readFileSync } from "node:fs";

const tools = process.env.VEON_TOOLS || join(homedir(), ".veon", "tools");
const { chromium } = createRequire(join(tools, "package.json"))("playwright");
let executablePath;
try { executablePath = JSON.parse(readFileSync(join(homedir(), ".veon", "env.json"), "utf8")).chrome_path; } catch { /* bundled Chromium */ }
if (executablePath && !existsSync(executablePath)) executablePath = undefined;

const url = process.argv[2] || "http://localhost:4321/";
const results = [];
const check = (name, ok, info = "") => {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${info && !ok ? "  | " + info : ""}`);
};

const browser = await chromium.launch({ executablePath });

// 1. No horizontal scroll, no script errors, key elements fully inside the screen
for (const width of [320, 375, 390, 768, 1024, 1280, 1440, 1920]) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(url, { waitUntil: "networkidle" });
  const m = await page.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll("a, button, h1, h2, input, select, .btn")) {
      const r = el.getBoundingClientRect();
      if (r.width && (r.left < -1 || r.right > document.documentElement.clientWidth + 1) && !el.closest(".visually-hidden, [hidden], .mobile-menu")) out.push(el.textContent.trim().slice(0, 30));
    }
    return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, out };
  });
  check(`${width}px: no horizontal scroll, elements inside the screen, no errors`, m.sw <= m.cw && !m.out.length && !errors.length, `${m.sw}/${m.cw} ${m.out.join(", ")} ${errors.join(" | ")}`);
  await page.close();
}

// 2. Phone: Viber/Telegram in the first screen, menu opens, closes by Esc and by an anchor
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: "networkidle" });
  const fold = await page.evaluate(() => [...document.querySelectorAll("#hero .hero__buttons a")].map((a) => ({ href: a.getAttribute("href"), bottom: a.getBoundingClientRect().bottom })));
  check("390: Viber and Telegram visible in the first screen", fold.length === 2 && fold.every((b) => b.bottom <= 844) && fold[0].href === "viber://chat?number=%2B380505882166" && fold[1].href === "https://t.me/Ekloftcomua");
  const menuBtn = page.locator(".site-header__menu");
  await menuBtn.click();
  check("390: menu opens", (await menuBtn.getAttribute("aria-expanded")) === "true" && (await page.locator("#mobile-menu").isVisible()));
  await page.keyboard.press("Escape");
  check("390: Esc closes the menu", (await menuBtn.getAttribute("aria-expanded")) === "false" && !(await page.locator("#mobile-menu").isVisible()));
  await menuBtn.click();
  await page.locator('#mobile-menu a[href="#business"]').click();
  await page.waitForTimeout(2500);
  const top = await page.evaluate(() => document.getElementById("business").getBoundingClientRect().top);
  check("390: menu anchor «Для бізнесу» scrolls to the block and closes the menu", Math.abs(top - 64) < 8 && !(await page.locator("#mobile-menu").isVisible()), `top ${Math.round(top)}`);
  check("390: B2B «Подзвонити Антону» is a real tel: link", await page.locator('#business a[href="tel:+380937823895"]').first().isVisible());
  const bar = await page.evaluate(() => { const b = document.querySelector(".mobile-bar"); return b.classList.contains("is-shown") && b.getBoundingClientRect().bottom <= innerHeight + 1; });
  check("390: phone bar shown after the hero", bar);
  await ctx.close();
}

// 3. «Бланк розміру»: fields build the message, copy really writes the clipboard, invalid size shows an error
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, permissions: ["clipboard-read", "clipboard-write"] });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: "networkidle" });
  await page.selectOption("#blank-product", "Стіл");
  await page.fill("#blank-w", "1400");
  await page.fill("#blank-d", "800");
  await page.fill("#blank-h", "750");
  await page.locator('label[for="blank-pr-2"]').click();
  await page.fill("#blank-ral", "9005");
  await page.fill("#blank-qty", "2");
  const msg = await page.textContent("[data-message]");
  check("Бланк: message assembled from the fields", /Виріб: Стіл/.test(msg) && /1400 × 800 × 750 мм/.test(msg) && /60×30/.test(msg) && /RAL: 9005/.test(msg) && /Кількість: 2/.test(msg), msg);
  await page.click("[data-copy]");
  await page.waitForTimeout(300);
  const clip = await page.evaluate(() => navigator.clipboard.readText().catch((e) => "ERR " + e.message));
  const status = await page.textContent("[data-status]");
  check("Бланк: «Лише скопіювати» puts the message into the clipboard", clip.split(String.fromCharCode(13)).join("") === msg && /скопійовано/i.test(status), JSON.stringify({ clip, status }));
  await page.fill("#blank-w", "99999");
  const err = await page.textContent("#blank-w-err");
  check("Бланк: out-of-range size shows an error tied by aria-describedby", /мм/.test(err) && (await page.getAttribute("#blank-w", "aria-invalid")) === "true");
  await page.evaluate(() => navigator.clipboard.writeText("before"));
  await page.click("[data-copy]");
  await page.waitForTimeout(200);
  const blocked = await page.evaluate(() => navigator.clipboard.readText());
  check("Бланк: wrong size blocks copying and says so", blocked === "before" && /не скопійовано/i.test(await page.textContent("[data-status]")));
  await page.fill("#blank-w", "");
  await page.fill("#blank-d", "");
  await page.fill("#blank-h", "900");
  await page.click("[data-copy]");
  check("Бланк: one size of three is not sent silently, the missing field gets an error", (await page.getAttribute("#blank-w", "aria-invalid")) === "true" && /розмір/i.test(await page.textContent("#blank-w-err")));
  await page.fill("#blank-h", "");
  const empty = await page.textContent("[data-message]");
  check("Бланк: all sizes empty is written explicitly as «уточню в чаті»", /уточню в чаті/.test(empty) && !/\?/.test(empty));
  const hrefs = await page.$$eval("[data-copy-open]", (as) => as.map((a) => a.getAttribute("href")));
  check("Бланк: buttons lead to the real Viber and Telegram chats", hrefs[0] === "viber://chat?number=%2B380505882166" && hrefs[1] === "https://t.me/Ekloftcomua");
  const fl = page.locator(".tile").first();
  await page.locator("#catalog h2").click();
  await page.keyboard.press("Tab");
  await page.waitForTimeout(300);
  const fut = await fl.evaluate((el) => ({ href: el.hasAttribute("href"), dis: el.getAttribute("aria-disabled"), note: getComputedStyle(el.querySelector(".future-link__note")).opacity }));
  check("FutureLink: catalogue tile has no href, aria-disabled, note shows on focus", !fut.href && fut.dis === "true" && Number(fut.note) > 0.9, JSON.stringify(fut));
  const anchors = await page.$$eval(".site-nav__link", (as) => as.map((a) => !!document.querySelector(a.getAttribute("href"))));
  check("1440: every nav anchor resolves", anchors.length === 6 && anchors.every(Boolean));
  const ext = await page.$$eval("a[href]", (as) => as.map((a) => a.href).filter((h) => /ekloft\.com\.ua/.test(h) && !h.startsWith("mailto:")));
  check("No link to the current client site", ext.length === 0, ext.join(", "));
  await ctx.close();
}

// 4. Reduced motion: nothing hidden, the size line is drawn at once
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: "networkidle" });
  const st = await page.evaluate(() => {
    const hidden = [...document.querySelectorAll("[data-reveal]")].filter((e) => getComputedStyle(e).opacity !== "1").length;
    const rule = getComputedStyle(document.querySelector(".hero .size-line__rule"));
    return { hidden, anim: rule.animationName, tr: rule.transform };
  });
  check("Reduced motion: every block visible, no draw animation", st.hidden === 0 && st.anim === "none" && (st.tr === "none" || st.tr === "matrix(1, 0, 0, 1, 0, 0)"), JSON.stringify(st));
  await ctx.close();
}

// 5. Scripting off: content visible
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: "load" });
  const st = await page.evaluate(() => ({
    h1: document.querySelector("h1").textContent.trim(),
    hidden: [...document.querySelectorAll("[data-reveal]")].filter((e) => getComputedStyle(e).opacity !== "1").length,
  }));
  check("No JS: H1 and all blocks visible", st.h1 === "Лофт-меблі та металокаркаси під ваш розмір" && st.hidden === 0, JSON.stringify(st));
  await ctx.close();
}

await browser.close();
const failed = results.filter((r) => !r.ok).length;
console.log(`\nRESULT: ${failed ? "FAIL" : "PASS"} (${results.length - failed}/${results.length})`);
process.exit(failed ? 1 : 0);
