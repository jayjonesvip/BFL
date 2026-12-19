const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("fs");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage(),
      errors = [],
      ev = (s) => p.evaluate(s);
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => (window.requestAnimationFrame = () => 0));
    await p.goto(
      require("url").pathToFileURL(
        require("path").resolve("BFL - Bigtime Football League.html"),
      ).href,
    );
    await p.click("#startBtn");
    await ev("document.fonts.ready");
    await p.keyboard.press("Enter");
    const setup =
      "selected=[0,24];newGame();drive(0,200);g.calls=[0,0];lineup();snap();g.q=2;g.time=0;g.score=[17,10];";
    const begin =
      setup + "g.stats[0].rushing=138;endOfPlay(232,'');proceed();render();";
    const check = async () =>
      assert.deepEqual(
        await ev(
          "[mode,g.q,g.kicker,g.kind,g.age,g.time===g.period,held.size]",
        ),
        ["kick", 3, 0, "kickoff", 0, true, 0],
      );
    for (let wide of [true, false]) {
      await ev(
        "wideField=" + wide + ";" + begin + "g.halfShow.confetti=" + !wide,
      );
      assert.match(await ev("g.halfShow.line.join(' ')"), /ROC HAS 142/);
      for (let i of [60, 180, 318, 455, 590, 719, 932, 1061]) {
        await ev("while(g.age<" + i + " && mode==='break')step();render()");
        assert.equal(await ev("mode"), "break");
        if (process.argv.includes("--preview"))
          fs.writeFileSync(
            "../show" + wide + i + ".png",
            Buffer.from(await ev("canvas.toDataURL().split(',')[1]"), "base64"),
          );
      }
      await ev("step();render()");
      await check();
    }
    await ev(begin);
    await p.keyboard.press("Escape");
    await ev("step()");
    assert.equal(await ev("g.age"), 0);
    await p.keyboard.press("Escape");
    await p.keyboard.press("x");
    await check();
    await ev(begin);
    await p.locator("canvas").click();
    await check();
    await ev(setup + "endOfPlay(801,'');proceed();render()");
    assert.deepEqual(await ev("[g.q,mode,g.kind]"), [2, "kick", "pat"]);
    await ev("launchAt(.5);land();proceed();render()");
    assert.deepEqual(await ev("[mode,g.q,g.score]"), ["break", 3, [24, 10]]);
    await p.keyboard.press("Space");
    await check();
    assert.match(
      await ev("newGame();halftimeLine().join(' ')"),
      /ZERO TO ZERO/,
    );
    assert.match(
      await ev("g.score=[0,7];g.stats[1].turnovers=3;halftimeLine().join(' ')"),
      /ABQ HAS GIVEN IT AWAY 3/,
    );
    assert.match(
      await ev(
        "g.stats[1].turnovers=0;g.stats[1].passes=5;g.stats[1].completions=4;halftimeLine().join(' ')",
      ),
      /ABQ HAS COMPLETED 4 OF 5/,
    );
    assert.deepEqual(errors, []);
    console.log(
      "Halftime stats, wide and narrow show, pause, skip, PAT and kickoff passed.",
    );
  } finally {
    await b.close();
  }
})();
