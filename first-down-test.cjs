const { chromium } = require("playwright-core"),
  fs = require("fs"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage(),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => (window.requestAnimationFrame = () => 0));
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("BFL - Bigtime Football League.html"),
      ).href,
    );
    await p.click("#startBtn");
    await p.evaluate(async () => {
      await document.fonts.ready;
      selected = [0, 24];

      newGame();
      drive(0, 200);
      render();
      for (let n = 0; n < 32; n += 2) {
        selected = [n, n + 1];
        arena();
        pitch();
      }
      selected = [0, 24];
      arena();
    });
    for (const wide of [true, false])
      for (const i of [0, 1]) {
        const data = await p.evaluate(
          ([i, wide]) => {
            wideField = wide;
            newGame();
            drive(i, coord(73, i));
            g.calls = [2, 3];
            lineup();
            snap();
            const x = coord(wide ? 85 : 92, i);
            g.carrier.x = x;
            g.cam = i ? -25 : 569;
            render();
            const field = canvas.toDataURL();
            endOfPlay(x, "");
            render();
            for (let k = 0; k < 50 + celebrationFrames; k++) step();
            render();
            return [
              field,
              canvas.toDataURL(),
              g.firstDown,
              g.stats[i].downs,
              mode,
            ];
          },
          [i, wide],
        );
        assert.deepEqual(data.slice(2), [
          { gain: wide ? 12 : 19, goal: !wide },
          1,
          "dead",
        ]);
        if (process.argv.includes("--preview"))
          for (let k = 0; k < 2; k++)
            fs.writeFileSync(
              "../cut" + Number(wide) + i + k + ".png",
              Buffer.from(data[k].split(",")[1], "base64"),
            );
        await p.keyboard.press("Enter");
        await p.locator("canvas").click();
        assert.equal(await p.evaluate("mode"), "dead");
        await p.evaluate(() => {
          for (let t = 0; t < 134 && mode === "dead"; t++) step();
        });
        assert.deepEqual(
          await p.evaluate(() => [
            mode,
            g.off,
            g.down,
            yard(g.spot, g.off),
            yard(g.line, g.off),
          ]),
          ["call", i, 1, wide ? 85 : 92, wide ? 95 : 100],
        );
      }
    assert.deepEqual(
      await p.evaluate(() => {
        newGame();
        drive(0, 200);
        drive(0, 200);
        g.calls = [1, 2];
        lineup();
        snap();
        endOfPlay(208, "");
        render();
        return [
          g.firstDown,
          g.down,
          sprintCap({ ...person(1, 14), ms: 3 }, false),
          sprintCap({ ...person(1, 2), ms: 6 }, false),
        ];
      }),
      [null, 2, 22, 27],
    );
    assert.deepEqual(errors, []);
    console.log(
      "32 end zones, both directions, goal-to-go, automatic cutaways, normal downs and sprint caps passed",
    );
  } finally {
    await b.close();
  }
})();
