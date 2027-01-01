import { chromium } from "playwright-core";
import bin from "@sparticuz/chromium";
const browser = await chromium.launch({
  executablePath: await bin.executablePath(),
  args: bin.args,
});
const page = await browser.newPage({ viewport: { width: 1380, height: 900 } });
page.on("pageerror", (e) => console.log(e.message));
await page.goto("http://127.0.0.1:5187/");
await page.waitForTimeout(2100);
console.log((await page.locator("body").innerText()).slice(0, 350));
await page.screenshot({ path: "/tmp/hf.png" });
await page
  .locator(".recharts-bar-rectangle path")
  .first()
  .click({ timeout: 4000 });
await page.locator("dialog button").first().click({ timeout: 2000 });
await page.locator("header select").last().selectOption("pl");
await page.setViewportSize({ width: 390, height: 850 });
await page.screenshot({ path: "/tmp/hfm.png" });
for (const p of ["invoice", "bolt", "stats", "settings", "home"]) {
  await page.locator('nav a[href="#/' + p + '"]').click({ timeout: 2000 });
  console.log(p, await page.evaluate(() => document.body.scrollWidth));
}
await browser.close();
