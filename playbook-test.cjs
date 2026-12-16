const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage(),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => {
      window.requestAnimationFrame = () => 0;
      localStorage.setItem("bfl.type", "2"); // Legacy saved choice
    });
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("BFL - Browser Football League.html"),
      ).href,
    );
    await p.click("#startBtn");
    await p.evaluate(() => document.fonts.ready);
    assert.equal(await p.locator("#font-choice").count(), 0);
    assert.match(await p.locator("#help").evaluate((el) => getComputedStyle(el).fontFamily), /^Anton/);
    await p.keyboard.press("Enter");
    await p.evaluate(() => {
      drive(0, 200);
      render();
    });
    await p.evaluate(() => {
      g.score = [14, 10];
      g.q = 3;
      g.time = 43 * 60;
      g.spot = 37 * 8;
      g.down = 2;
      g.line = g.spot + 48;
      render();
    });
    await p.click("#pause");
    assert.equal(await p.locator("#font-choice").count(), 0);
    await p.click("#pause");
    await p.evaluate(() => {
      render();
      if (!fontAt(20).includes("Anton") || !document.fonts.check(fontAt(20)))
        throw Error("Expected Anton on the play screen");
      if (hits.length !== 8 || g.down !== 2) throw Error("Play selection");
    });
    await p.reload();
    await p.click("#startBtn");
    await p.evaluate(() => {
      const check = (ok, label) => {
        if (!ok) throw Error(label);
      };
      for (const length of [1, 5])
        for (const i of [0, 1])
          for (const kind of ["pat", "missedPat", "fg", "missedFg"]) {
            quarters = length;
            newGame();
            drive(i, coord(85, i));
            const fg = kind.toLowerCase().endsWith("fg"),
              miss = kind.startsWith("missed");
            if (fg) kick(i, "fg");
            else {
              g.calls = [2, 3];
              lineup();
              snap();
              g.carrier.x = coord(100, i);
              endOfPlay(g.carrier.x, "");
              proceed();
              check(g.kind === "pat" && g.kicker === i, "conversion");
            }
            g.meter = miss ? 0.99 : 0.5;
            launchAt(g.meter);
            land();
            proceed();
            check(g.score[i] === (fg ? (miss ? 0 : 3) : miss ? 6 : 7), "score");
            if (fg && miss) {
              check(mode === "call" && g.off !== i, "missed FG");
              continue;
            }
            check(
              mode === "kick" &&
                g.kind === "kickoff" &&
                g.kicker === i &&
                g.spot === coord(35, i),
              "kick by scoring team",
            );
            g.meter = 0.4;
            launchAt(g.meter);
            while (mode === "airKick") step();
            check(
              mode === "live" && g.off === 1 - i && g.carrier.i === 1 - i,
              "opposing return",
            );
          }
    });
    assert.deepEqual(errors, []);
    console.log(
      "Fixed menu font and 16 scoring sequences passed",
    );
  } finally {
    await b.close();
  }
})();
