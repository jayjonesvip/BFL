const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 390, height: 844 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => (window.requestAnimationFrame = () => 0));
    await page.goto(
      require("node:url").pathToFileURL(
        require("node:path").resolve("index.html"),
      ).href,
    );
    const ev = (code) => page.evaluate(code);
    await ev("document.fonts.ready");
    await ev("newGame();drive(0,320);g.calls=[1,6];lineup();render()");
    const client = await page.context().newCDPSession(page);
    const touch = (type, ...touchPoints) =>
      client.send("Input.dispatchTouchEvent", { type, touchPoints });
    const center = async (selector, id) => {
      const r = await page.locator(selector).boundingBox();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2, id };
    };
    const dir = await center('[data-key="ArrowRight"]', 1),
      up = await center('[data-key="ArrowUp"]', 1);
    const x = await center('[data-key="KeyX"]', 2);
    await touch("touchStart", dir);
    await touch("touchMove", { ...dir, y: up.y });
    await page.waitForFunction("vector(0)[1]===-1", null, {
      polling: 20,
      timeout: 1200,
    });
    assert.deepEqual(await ev("vector(0)"), [1, -1]);
    await touch("touchStart", { ...dir, y: up.y }, x);
    assert.deepEqual(await ev("[mode,vector(0),held.has('KeyX')]"), [
      "live",
      [1, -1],
      true,
    ]);
    await touch("touchEnd", x);
    await touch("touchMove", up);
    await page.waitForFunction("vector(0)[0]===0", null, {
      polling: 20,
      timeout: 1200,
    });
    assert.deepEqual(await ev("[vector(0),held.has('KeyX')]"), [
      [0, -1],
      false,
    ]);
    await touch("touchStart", up, await center('[data-key="KeyZ"]', 3));
    assert.deepEqual(await ev("[vector(0),held.has('KeyZ')]"), [[0, -1], true]);
    await touch("touchCancel");
    assert.equal(await ev("held.size"), 0);
    await ev("drive(0,320);render()");
    for (const [width, height] of [
      [320, 568],
      [375, 667],
      [390, 844],
      [768, 1024],
    ]) {
      await page.setViewportSize({ width, height });
      await ev("render()");
      const field = await page.locator("canvas").boundingBox();
      assert(Math.abs(field.width / field.height - 4 / 3) < 0.002);
      assert.equal(await ev("viewWidth()"), 298);
      assert.equal(await page.locator("#pad .stack").isVisible(), false);
      assert(
        await ev(
          "document.documentElement.scrollWidth<=innerWidth && document.documentElement.scrollHeight<=innerHeight",
        ),
      );
      assert(
        (await center("#cross", 0)).x < width / 2 &&
          (await center("#fire", 1)).x > width / 2,
      );
    }
    async function rotate(width, height) {
      await page.setViewportSize({ width, height });
      await page.waitForFunction(
        (portrait) =>
          portraitPad.matches === portrait && wideField !== portrait,
        width < height,
        { polling: 40, timeout: 2500 },
      );
      await ev("render()");
    }
    await rotate(844, 390);
    assert.equal(await ev("viewWidth()"), 398);
    await rotate(390, 844);
    assert.equal(await ev("viewWidth()"), 298);
    assert.equal(await ev('localStorage.getItem("bfl.field")'), null);
    assert.deepEqual(errors, []);
    console.log(
      "Portrait field, diagonal steering, simultaneous actions, cancellation and rotation passed",
    );
  } finally {
    await browser.close();
  }
})();
