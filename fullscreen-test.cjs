const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
const url =
  process.argv.find((arg) => arg.startsWith("https://")) ||
  require("node:url").pathToFileURL(require("node:path").resolve("index.html"))
    .href;
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.setDefaultTimeout(3500);
    await page.addInitScript(() => {
      window.fullAttempts = [];
      window.blockRequests = 0;
      const request = Element.prototype.requestFullscreen;
      Element.prototype.requestFullscreen = function (options) {
        fullAttempts.push([
          navigator.userActivation.isActive,
          options?.navigationUI,
        ]);
        if (blockRequests > 0) {
          blockRequests--;
          return Promise.reject(new TypeError("Simulated fullscreen denial"));
        }
        return request.call(this, options);
      };
    });
    const ev = (s) => page.evaluate(s);
    const rotate = async (wide) => {
      await page.setViewportSize(
        wide ? { width: 844, height: 390 } : { width: 390, height: 844 },
      );
      await page.waitForFunction((wide)=>lastLandscape===wide && !rotationNotice.open && !enteringFullscreen,wide);
    };
    const fullscreen = (expected) =>
      page.waitForFunction(
        (want) => !!document.fullscreenElement === want,
        expected,
      );
    const kickOff = async () => {
      const box = await page.locator("canvas").boundingBox();
      await page.touchscreen.tap(
        box.x + box.width / 2,
        box.y + (box.height * 212) / 256,
      );
      await page.waitForFunction(()=>!!g && !rotationNotice.open);
    };
    await page.goto(url);
    await page.tap("#startBtn");
    await kickOff();
    await fullscreen(true);
    assert.deepEqual(await ev("fullAttempts"), [[true, "hide"]]);
    assert(await ev("g.frame>=0 && !overlay"));
    await ev("goMenu();render()");
    await fullscreen(false);
    assert(await ev("!g && mode==='menu'"));
    await kickOff();
    await fullscreen(true);
    await rotate(true);
    assert(
      await ev(
        "document.fullscreenElement===document.documentElement && !overlay",
      ),
    );
    assert(!(await page.locator("#full").isVisible()));
    await ev("document.exitFullscreen()");
    await page.locator("#full").waitFor();
    await page.tap("#full");
    await fullscreen(true);
    await ev("goMenu();render()");
    await fullscreen(false);
    await rotate(false);
    await ev("blockRequests=2");
    await kickOff();
    await rotate(true);
    await page.locator("#full").waitFor();
    assert.equal(await ev("blockRequests"), 0);
    await page.waitForFunction("g.frame>0");
    if (process.argv.includes("--preview"))
      await page.screenshot({ path: "../../outputs/BFL-Expand.png" });
    await page.tap("#full");
    await fullscreen(true);
    assert(!(await page.locator("#full").isVisible()));
    await ev("goMenu();render()");
    await fullscreen(false);
    await rotate(false);
    // A browser without the API should still allow kickoff and gameplay.
    await page.addInitScript(() => {
      for (const method of ["requestFullscreen", "webkitRequestFullscreen"])
        Object.defineProperty(
          document.documentElement || Element.prototype,
          method,
          { value: undefined },
        );
    });
    await page.reload();
    await page.tap("#startBtn");
    await kickOff();
    await rotate(true);
    await page.waitForFunction("g.frame>0");
    assert(!(await page.locator("#full").isVisible()));
    assert.deepEqual(errors, []);
    console.log(
      "Mobile fullscreen, rotation, cancel, restore and denied requests passed",
    );
  } finally {
    await browser.close();
  }
})();
