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
        require("path").resolve("BFL - Browser Football League.html"),
      ).href,
    );
    await p.evaluate(() => document.fonts.ready);
    await p.keyboard.press("Enter");
    await p.evaluate(() => {
      drive(0, 200);
      render();
    });
    const preview = process.argv.includes("--preview");
    await p.evaluate(() => {
      g.score = [14, 10];
      g.q = 3;
      g.time = 43 * 60;
      g.spot = 37 * 8;
      g.down = 2;
      g.line = g.spot + 48;
      render();
      window.comparison = document.createElement("canvas");
      comparison.width = canvas.width;
      comparison.height = 3 * 414;
    });
    const hashes = new Set();
    for (let i = 0; i < 3; i++) {
      await p.click("#pause");
      await p.selectOption("#font-choice", String(i));
      await p.click("#pause");
      const data = await p.evaluate((i) => {
        render();
        const c = comparison.getContext("2d");
        c.fillStyle = "#071421";
        c.fillRect(0, i * 414, canvas.width, 414);
        c.fillStyle = "#78efdb";
        c.font = fontAt(25);
        c.fillText(
          [
            "ANTON     /     CONDENSED ARCADE",
            "EXO 2     /     MODERN SPORTS",
            "JERSEY 10     /     RETRO PIXEL",
          ][i],
          24,
          i * 414 + 38,
        );
        c.drawImage(
          canvas,
          0,
          0,
          canvas.width,
          360,
          0,
          i * 414 + 54,
          canvas.width,
          360,
        );
        return [
          fontIndex,
          typefaces[i],
          canvas.toDataURL().split(",")[1],
          hits.length,
          document.fonts.check(fontAt(20)),
          g.down,
        ];
      }, i);
      assert.equal(data[0], i);
      assert.ok(data[3] >= 10);
      assert.ok(data[4]);
      assert.equal(data[5], 2);
      hashes.add(data[2]);
      if (preview)
        fs.writeFileSync(
          "../BFL - " + data[1] + ".png",
          Buffer.from(data[2], "base64"),
        );
    }
    assert.equal(hashes.size, 3);
    if (preview)
      fs.writeFileSync(
        "../BFL - Font Samples.png",
        Buffer.from(
          await p.evaluate(() => comparison.toDataURL().split(",")[1]),
          "base64",
        ),
      );
    await p.reload();
    assert.equal(await p.evaluate(() => fontIndex), 2);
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
      "All three fonts, saved choice and 16 scoring sequences passed",
    );
  } finally {
    await b.close();
  }
})();
