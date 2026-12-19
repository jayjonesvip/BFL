const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    for (const mobile of [false, true]) {
      const p = await b.newPage({
        viewport: mobile
          ? { width: 390, height: 844 }
          : { width: 1100, height: 740 },
        isMobile: mobile,
        hasTouch: mobile,
      });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.addInitScript(() => (window.requestAnimationFrame = () => 0));
      await p.goto(
        require("node:url").pathToFileURL(
          require("node:path").resolve(
            mobile ? "BFL - Bigtime Football League.html" : "index.html",
          ),
        ).href,
      );
      await p.click("#startBtn");
      await p.evaluate(
        "Promise.all([document.fonts.ready,sidelineArt.decode()])",
      );
      for (const q of [1, 3, 2, 4]) {
        const state = await p.evaluate((q) => {
          selected = [11, 24];
          newGame();
          drive(0, 400);
          g.host = q === 1 ? 0 : 1;
          g.time = 0;
          g.q = q;
          g.score = q === 4 ? [7, 7] : [14, 7];
          dead("2 YDS", () => drive(0, 416));
          proceed();
          render();
          return [mode, g.q, g.sideline];
        }, q);
        assert.deepEqual(state, ["break", q + 1, q === 1 || q === 3]);
        if (q === 2 || q === 4) continue;
        await p.evaluate((q) => {
          g.age = q === 1 ? 20 : 120;
          render();
        }, q);
        if (process.argv.includes("--preview"))
          await p
            .locator("#console canvas")
            .screenshot({
              path: "../sideline" + mobile + q + ".png",
              timeout: 2500,
            });
        if (q === 1)
          await p.evaluate("while(g.sideline && g.age<200)step();render()");
        else await p.evaluate("press('KeyX');render()");
        assert.deepEqual(await p.evaluate("[mode,g.sideline,g.age]"), [
          "break",
          false,
          0,
        ]);
        await p.evaluate("for(let j=0;j<250;j++)step()");
        assert.equal(await p.evaluate("mode"), "break");
        await p.evaluate("step()");
        assert.equal(await p.evaluate("mode"), "call");
      }
      assert.deepEqual(errors, []);
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
