const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("fs");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => {
      window.requestAnimationFrame = () => 0;
    });
    await page.goto(
      require("url").pathToFileURL(
        require("path").resolve("BFL - Bigtime Football League.html"),
      ).href,
    );
    await page.click("#startBtn");
    const result = await page.evaluate(async () => {
      await document.fonts.ready;
      let seed = 9324;
      Math.random = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      function check(b, x) {
        if (!b) throw Error(x);
      }
      const shots = {};
      function save(name) {
        render();
        shots[name] = canvas.toDataURL().split(",")[1];
      }
      selected = [0, 24];

      newGame();
      drive(0, 200);
      drive(0, 350);
      g.calls = [4, 2];
      lineup();
      snap();
      for (let n = 0; n < 65 && mode === "live"; n++) step();
      throwBall();
      for (let i = 0; i < 180 && mode === "live"; i++) {
        step();
        if (g.trail.length >= 9 && g.flight.n > 10) {
          check(g.trail.at(-1)[0] === g.flight.x, "trail endpoint");
          save("pass");
          break;
        }
      }
      check(shots.pass, "no pass " + mode + g.msg + g.live);
      const count = g.live,
        trail = g.trail;
      render();
      render();
      check(count === g.live && g.trail === trail, "redraw changed flight");
      dead("END", call);
      observePlay(false);
      replay.open();
      replay.key("Home");
      for (let i = 0; i < count; i++) replay.key("ArrowRight");
      replay.draw();
      check(canvas.toDataURL().split(",")[1] === shots.pass, "replay mismatch");
      replay.key("Escape");
      selected = [8, 12];

      newGame();
      drive(0, 200);
      drive(0, 350);
      g.calls = [0, 2];
      lineup();
      snap();
      held.add("ArrowRight");
      for (let i = 0; i < 320 && mode === "live"; i++) {
        step();
        if (
          mode === "live" &&
          g.live > 50 &&
          !g.grab &&
          g.debris.some((e) => e.type === "run" && e.t < ticks - 4) &&
          !shots.run
        )
          save("run");
      }
      check(shots.run, "no turf");
      if (mode === "live") tackle();
      check(mode === "dead" && g.hitAt === ticks, "no tackle");
      for (let i = 0; i < 5; i++) step();
      check(
        g.debris.some((e) => e.type === "tackle"),
        "missing burst",
      );
      save("hit");
      for (let i = 0; i < 24; i++) step();
      check(!g.debris.length, "stale particles");
      for (const kind of ["normal", "hard", "glancing", "monster", "repeat"]) {
        const hard = kind !== "normal";
        const monster = kind === "monster";
        const repeat = kind === "repeat";
        if (!repeat) newGame();
        drive(0, 220);
        g.calls = [1, 2];
        lineup();
        snap();
        const c = g.carrier,
          d = defenders()[0];
        d.x = c.x + 6;
        d.y = c.y;
        d.dive = hard ? 4 : 0;
        c.dx = c.dy = d.dx = d.dy = 0;
        if (monster || repeat) {
          d.dx = -1.95;
          c.dx = 0.95;
        }
        if (kind === "glancing") d.dy = 3;
        const spot = [c.x, c.y, d.x, d.y].join();
        // This fixture needs a completed tackle. Isolate the fumble roll
        // from random draws consumed by the preceding simulated plays.
        const random = gameRandom;
        gameRandom = () => {
          gameRandom = random;
          return 0.5;
        };
        tackle(d);
        check(!g.loose && mode === "dead", "expected tackle for " + kind);
        observePlay(false);
        check(g.impact.hard === hard, "impact class");
        check(g.impact.monster === monster, "tier " + kind);
        for (let n = 0; n < 5; n++) step();
        render();
        const read = () => canvas.toDataURL();
        const livePose = tacklePose(c);
        if (monster) {
          check(quietMotion.matches || livePose.z > 10, "monster recoil");
          save("monster");
        }
        check(livePose.z > 0 && livePose.x < 0, "contact direction");
        check(spot === [c.x, c.y, d.x, d.y].join(), "tackle moved spot");
        drawGame(true);
        const clean = read();
        replay.open();
        replay.key("End");
        // Seek to impact frame five, before the optional celebration.
        const rewind = 18 + (g.impact.celebration ? defenseCelebrationFrames : 0);
        for (let n = 0; n < rewind; n++) replay.key("ArrowLeft");
        replay.draw();
        const image = read();
        replay.draw();
        check(image === read(), "impact replay changed");
        check(image === clean, "live impact mismatch");
        replay.key("Escape");
        check(!overlay, "exit replay");
        proceed();
        check(!g.impact, "impact leaked into next play");
      }
      for (const label of [
        "INCOMPLETE",
        "PASS BLOCKED!",
        "PASS TIPPED!",
        "fourth",
      ]) {
        newGame();
        drive(0, 304);
        g.calls = [4, 2];
        lineup();
        snap();
        const fourth = label === "fourth";
        if (fourth) g.down = 4;
        const f = (g.flight = {
          x: 354,
          y: 80,
          z: 0,
          vx: 900,
          vy: 50,
          n: 15,
          t: 15,
          toX: 354,
          toY: 80,
          a: g.targets[0],
        });
        g.thrown = true;
        if (label === "INCOMPLETE" || fourth) {
          f.a.x = 200;
          receive();
        } else {
          tipPass(f, label);
          const arc = g.flight.tip.path;
          check(
            arc[0].x === 354 && arc[0].y === 80 && arc[1].z > 6,
            "live deflection",
          );
          check(
            arc[1].x < 354 === (label === "PASS BLOCKED!"),
            "tip direction",
          );
          for (const a of g.actors) a.x = 240;
          while (g.flight) advancePass();
        }
        observePlay(false);
        const path = g.passBounce;
        const replayTail = Math.max(path.length - 1, boothHold());
        check(g.msg === (fourth ? "TURNOVER ON DOWNS" : label), "pass ruling");
        check(
          !g.flight &&
            (label.startsWith("PASS")
              ? path[0].touch === 1
              : path[0].x === 354 && path[0].y === 80),
          "flight contact",
        );
        check(path.at(-1).touch === 4 && path.at(-1).z === 0, "settled");
        check(g.spot === 304 && g.stats[0].yards === 0, "changed field spot");
        for (let i = 0; i < 16; i++) step();
        render();
        drawGame(true);
        const clean = canvas.toDataURL();
        proceed();
        check(!g.passBounce && g.off === Number(fourth), "next possession");
        replay.open();
        replay.key("End");
        for (let i = 17; i <= replayTail; i++) replay.key("ArrowLeft");
        replay.draw();
        check(canvas.toDataURL() === clean, "bounce replay " + label);
        replay.key("Escape");
      }
      // Isolate an eligible teammate and a defender at the catch point.
      for (const side of [0, 1])
        for (const label of ["PASS TIPPED!", "PASS BLOCKED!"])
          for (const pick of [false, true]) {
            newGame();
            drive(side, 400);
            g.calls = side ? [2, 4] : [4, 2];
            lineup();
            snap();
            g.live = 75;
            g.open = g.thrown = true;
            g.exchange = 0;
            g.stats[side].passes = 1;
            const original = g.targets[0],
              winner = pick
                ? defenders()[6]
                : offPlayers()
                    .slice(1, 6)
                    .find((a) => a !== original);
            for (const a of g.actors) {
              a.x = 270;
              a.y = 120;
            }
            const f = {
              x: 400,
              y: 80,
              z: 256 * 9,
              vx: dir(side) * 850,
              vy: 0,
              n: 9,
              a: original,
            };
            const path = passPath(f, label),
              ground = path.findIndex((b) => b.touch);
            const aim = path[ground - 3];
            winner.x = aim.x;
            winner.y = aim.y;
            tipPass(f, label);
            observePlay(false);
            const roll = randomRoll;
            try {
              randomRoll = () => 0;
              while (g.flight && mode === "live") {
                advancePass();
                observePlay(false);
                if (g.flight) {
                  render();
                  check(g.flight.n < ground, "live after turf");
                }
              }
            } finally {
              randomRoll = roll;
            }
            check(
              mode === "live" && g.carrier === winner && !g.passBounce,
              "live tip winner",
            );
            check(
              g.off === Number(side !== +pick) && !!g.pickReturn === pick,
              "possession after tip",
            );
            check(
              g.stats[side].turnovers === +pick &&
                g.stats[side].completions === +!pick,
              "tip stats",
            );
            render();
          }
      return shots;
    });
    if (process.argv.includes("--preview"))
      for (const [name, image] of Object.entries(result))
        fs.writeFileSync(
          "../effect-" + name + ".png",
          Buffer.from(image, "base64"),
        );
    assert.deepEqual(errors, []);
    console.log(
      "Turf, pass trail, replay pixels, tackle impact and cleanup passed.",
    );
  } finally {
    await browser.close();
  }
})();
