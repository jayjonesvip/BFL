const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const url =
  process.argv[2] ||
  require("node:url").pathToFileURL(require("node:path").resolve("index.html"))
    .href;

(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage({ viewport: { width: 1366, height: 768 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const ev = (code) => p.evaluate(code);
    const record = () =>
      ev("[$('#winCount').textContent,$('#lossCount').textContent]");
    const key = (k) => p.keyboard.press(k);
    await p.goto(url);
    await p.waitForFunction(
      () => document.querySelector("#skyline").naturalWidth > 0,
    );
    const skyline = p.locator("#skyline");
    const titleBackdrop = await skyline.getAttribute("src");
    assert(await p.locator("#startBtn").isVisible());
    assert.equal(await p.locator("canvas").isVisible(), false);
    assert.deepEqual(await record(), ["0", "0"]);
    await p.click("#guideBtn");
    await key("x");
    assert.equal(await ev("atTitle && !g"), true);
    await p.click("#closeGuide");
    await p.click("#prefBtn");
    await p.selectOption("#qtime", "2");
    await p.selectOption("#viewtype", "classic");
    await p.click("#tracks summary");
    await p.selectOption("#field-mode", "62");
    await p.click("#music-enabled");
    await p.click("#master");
    await p.evaluate(() => {
      for (const [id, value] of [
        ["music-level", 28],
        ["effects-level", 75],
      ]) {
        const input = document.getElementById(id);
        input.value = value;
        input.dispatchEvent(new Event("input"));
      }
    });
    await p.click("#music-close");
    await p.reload();
    await key("Enter");
    assert.equal(await ev("!atTitle && mode==='menu'"), true);
    assert(await skyline.isVisible());
    assert.equal(await skyline.getAttribute("src"), titleBackdrop);
    assert(await ev("!!exhibitionStadium && getComputedStyle($('#skyline')).filter.includes('blur')"));
    await p.click("#help");
    await key("Escape");
    await p.click("#homeBtn");
    await p.click("#prefBtn");
    assert.deepEqual(
      await ev(
        `[quarters,wideField,sound,$('#field-mode').value,$('#music-enabled').checked,$('#music-level').value,$('#effects-level').value]`,
      ),
      [2, false, false, "62", false, "28", "75"],
    );
    await p.click("#music-close");
    await p.click("#startBtn");
    await key("u");
    await key("Enter");
    assert.equal(await ev("g.period"), 7200);
    assert.equal(await skyline.isVisible(), false);
    await ev("goMenu();render()");
    await p.click("#homeBtn");
    assert(await skyline.isVisible());
    assert.deepEqual(await record(), ["0", "0"]);
    await p.click("#startBtn");
    await ev(
      'newGame();g.q=4;g.time=0;g.score=[13,10];dead("END",call);proceed();render()',
    );
    assert.deepEqual(await record(), ["1", "0"]);
    await ev(
      'rematch();g.q=4;g.time=0;g.score=[7,7];dead("END",call);proceed();render()',
    );
    assert.deepEqual(await record(), ["1", "0"]);
    await ev('g.next();g.score=[7,10];dead("END",call);proceed();render()');
    await p.reload();
    assert.deepEqual(await record(), ["1", "1"]);
    assert.equal(await ev("reverseKits"), true);
    await p.addInitScript(() =>
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new DOMException("Storage blocked", "SecurityError");
        },
      }),
    );
    await p.reload();
    assert(await p.locator("#noSave").isVisible());
    await p.click("#startBtn");
    await key("Enter");
    assert.equal(await ev("mode"), "kick");
    assert.deepEqual(errors, []);
    console.log(
      "Title, controls, saved settings, regulation and overtime records, quit and blocked storage passed",
    );
  } finally {
    await b.close();
  }
})();
