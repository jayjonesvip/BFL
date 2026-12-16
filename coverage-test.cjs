const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("fs");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await browser.newPage(),
      errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => (window.requestAnimationFrame = () => 0));
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("BFL - Browser Football League.html"),
      ).href,
    );
    await p.click("#startBtn");
    await p.evaluate(async () => {
      await document.fonts.ready;
      newGame();
      g.score = [14, 10];
      g.q = 3;
      g.time = 8590;
    });
    for (const width of [398, 298]) {
      for (let side of [1, 0]) {
        await p.evaluate(
          ([side, width]) => {
            wideField = width === 398;
            drive(side, coord(39, side));
            g.down = 2;
            g.line = coord(45, side);
            render();
          },
          [side, width],
        );
        if (process.argv.includes("--preview"))
          fs.writeFileSync(
            "../" + (side ? "Defense" : "Offense") + width + ".png",
            Buffer.from(
              await p.evaluate("canvas.toDataURL().split(',')[1]"),
              "base64",
            ),
          );
        if (side) assert.equal(await p.evaluate("hits.length"), 8);
      }
    }
    for (let j = 0; j < 8; j++) {
      await p.evaluate(() => {
        drive(1, 400);
        render();
      });
      if (j % 2) await p.keyboard.press(String(j + 1));
      else {
        const b = await p.locator("canvas").boundingBox();
        await p.mouse.click(
          b.x + b.width * (((j % 4) + 0.5) / 4),
          b.y + b.height * (j < 4 ? 0.37 : 0.71),
        );
      }
      assert.deepEqual(await p.evaluate("[mode,g.coverage,g.blitz]"), [
        "ready",
        j,
        j === 7,
      ]);
    }
    await p.evaluate(() => {
      const check = (ok, label) => {
        if (!ok) throw Error(label);
      };

      for (let side of [0, 1])
        for (let id = 0; id < 64; id++)
          for (let d = 0; d < 8; d++) {
            const book = club(side).book,
              k = id >> 3,
              old = book[k];
            book[k] = id;
            drive(side, 400);
            g.calls[1] = side ? k : d;
            choose(0, side ? d : k);
            check(
              mode === "ready" && g.coverage === d && g.blitz === (d === 7),
              "call " + id,
            );
            const def = defenders(),
              man = def.filter((a) => a.duty.role === "man");
            check(
              new Set(man.map((a) => a.mark)).size === man.length &&
                man.every((a) => a.mark >= 1 && a.mark <= 5),
              "man assignments",
            );
            check(
              def.length === 11 &&
                def.every((a, k) => a.duty === coverages[d].roles[k]),
              "roles",
            );
            check(
              diagrams[id].primary === (id < 32 ? g.runner : g.targets[0]).k,
              "primary " + id,
            );
            check(
              diagrams[id].routes[diagrams[id].primary].length >= 2,
              "path " + id,
            );
            check(
              def.filter((a) => a.duty.role === "rush").length ===
                [4, 4, 4, 4, 4, 3, 3, 6][d],
              "rush " + d,
            );
            book[k] = old;
          }
    });
    assert.deepEqual(errors, []);
    console.log(
      "Coverage selection, all 1024 matchups, primary targets and rush counts passed",
    );
  } finally {
    await browser.close();
  }
})();
