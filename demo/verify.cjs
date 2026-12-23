const { chromium } = require("playwright");
const assert = require("node:assert/strict");
async function verify() {
  const browser = await chromium.launch();
  try {
    for (const width of [1280, 375]) {
      const page = await browser.newPage({ viewport: { width, height: 844 } });
      page.setDefaultTimeout(6000);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      await page.goto(process.argv[2] || "https://kp-codebird-demo.web.app");
      await page.waitForSelector("#code .hit");
      assert.equal(await page.locator("#sample option").count(), 6);
      for (let index = 0; index < 6; index++) {
        await page.selectOption("#sample", { index });
        const before = await page.innerText("#code");
        assert.ok(await page.locator(".hit").count());
        await page.click("#toggle");
        assert.notEqual(await page.innerText("#code"), before);
        assert.equal(await page.locator(".hit").count(), 0);
        await page.click("#toggle");
        assert.equal(await page.innerText("#code"), before);
      }
      await page.locator("summary").first().click();
      assert.equal(await page.locator("#trace div").count(), 4);
      for (const threshold of ["standard", "critical", "all"]) {
        await page.selectOption("#threshold", threshold);
        const score = await page.innerText("#breakdown");
        console.log(width, threshold, score);
        assert.match(
          score,
          threshold === "standard"
            ? /0 false alarms.*0 missed/
            : threshold === "critical"
              ? /[1-9] missed/
              : /[1-9] false alarms/,
        );
      }
      await page.locator("summary").last().click();
      assert.equal(await page.locator("#table div").count(), 20);
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
verify().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
