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
        require("path").resolve("BFL - Bigtime Football League.html"),
      ).href,
    );
    await p.click("#startBtn");
    await p.evaluate(() => document.fonts.ready);
    assert.equal(await p.locator("#font-choice").count(), 0);
    assert.match(await p.locator("#guideBtn").evaluate((el) => getComputedStyle(el).fontFamily), /^Anton/);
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
    await p.click("#playGuide");
    assert.equal(await p.locator("#font-choice").count(), 0);
    await p.click("#closeGuide");
    await p.evaluate(() => {
      render();
      if (!fontAt(20).includes("Anton") || !document.fonts.check(fontAt(20)))
        throw Error("Expected Anton on the play screen");
      if (hits.length !== 4 || g.down !== 2) throw Error("Play selection");
      const checkBottomBar = () => {
        const [r, green, b] = ctx.getImageData(canvas.width - 24, canvas.height - 10, 1, 1).data;
        if (r < 245 || green < 195 || green > 220 || b > 100)
          throw Error("Missing down panel at the bottom of " + g.bookPage);
        if (hits.some(h => h.y < 0 || h.y + h.h > viewHeight() - 25))
          throw Error("Play target outside the selection area");
      };
      checkBottomBar();
      for (const page of ["run", "pass"]) {
        for (const cards of playMotion[page]) {
          if (cards.length !== 8) throw Error("Expected eight play cards");
          for (const frames of cards) {
            if (frames.some(f => f.length !== 8 || !f.flat().every(Number.isFinite)) ||
                JSON.stringify(frames[0]) === JSON.stringify(frames.at(-1)))
              throw Error("Invalid 8-on-8 animation");
          }
        }
      }
      g.down = 3;
      g.line = g.spot + 96;
      openBook("pass");
      render();
      checkBottomBar();
      if (hits.slice(0,8).some(h => h.h !== 75) || hits[4].y <= hits[0].y+hits[0].h)
        throw Error("Expanded play targets overlap or are too small");
      hits[8].act();
      if (g.bookPage !== "special") throw Error("Special teams tab");
      const books = { run: [0,1,2,3,4,5,6,7], pass: [8,9,10,11,12,13,14,15] };
      for (const [page, ids] of Object.entries(books)) {
        for (const team of teams) {
          const actual = playSlots[page].map(k => team.book[k]);
          if (actual.join() !== ids.join()) throw Error(team.abbr + " " + page);
        }
        for (let n = 0; n < 8; n++) {
          drive(0, 400);
          render();
          hits[page === "run" ? 0 : 1].act();
          render();
          if (hits.length !== 11 || g.bookPage !== page) throw Error(page);
          hits[n].act();
          if (mode !== "ready" || g.playID !== ids[n] || g.pass !== (page === "pass"))
            throw Error("Incorrect card " + page + n);
          if (g.pass && !g.targets.length) throw Error("Missing receiver");
          snap();
          for (let i = 0; i < 50 && mode === "live"; i++) step();
        }
      }
      for (const [key, kind] of [["Digit1","punt"],["Digit2","fg"]]) {
        drive(0, 600);
        press("Digit3");
        if (overlay !== "trickHelp") throw Error("Locked trick play shortcut");
        press("Escape");
        if (overlay || g.bookPage !== "types") throw Error("Back");
        press("ArrowRight");
        press(key);
        if (mode !== "kick" || g.kind !== kind) throw Error("Manual " + kind);
      }
      drive(0, 320);
      press("KeyX");
      render();
      hits.at(-1).act();
      press("ArrowRight");
      press("KeyZ");
      if (mode !== "ready" || g.playID !== 14) throw Error("Switch to pass, bottom row");
      for (const [chance, page] of [[0, "run"], [1, "pass"]]) {
        const seen = new Set();
        for (let i = 0; i < 500; i++) seen.add(cpuPlay(chance));
        if (seen.size !== 8 || playSlots[page].some(k => !seen.has(k)))
          throw Error("CPU " + page);
      }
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
    await p.evaluate(() => {
      const check = (ok, message) => { if (!ok) throw Error(message); };
      newGame();
      drive(0, 400);
      render();
      hits[2].act();
      render();
      check(overlay === "trickHelp" && hits.length === 1, "locked card explains how to earn a play");
      g.clockRunoff = 60;
      const before = g.time;
      press("Digit1");
      step();
      check(g.time === before && g.calls[0] < 0 && overlay === "trickHelp", "help blocks play selection and runoff");
      hits[0].act();
      check(!overlay, "dismiss trick help");
      choose(0, trickStart);
      check(g.bookPage === "types" && mode === "call" && !g.trickUses, "locked");
      const startPass = side => {
        drive(side, 400);
        check(g.calls[1] < trickStart, "CPU picked a bonus play");
        g.calls = [4, 4];
        lineup();
        snap();
      };
      startPass(0);
      endOfPlay(g.snapX - 8, "SACK!");
      check(g.trickUses === 0, "CPU earned a use");
      startPass(1);
      interception(defenders()[0]);
      endOfPlay(coord(100, 0), "");
      check(g.trickUses === 1, "pick-six must count once");
      startPass(1);
      startTurnoverReturn(defenders()[0], 0, true);
      check(g.trickUses === 2, "defensive recovery");
      for (let i = 0; i < 10; i++) {
        startPass(1);
        endOfPlay(g.snapX + 8, "SACK!");
      }
      check(g.trickUses === 12, "unlimited balance");
      for (let n = 0; n < 12; n++) {
        const k = n % 4;
        drive(0, 400);
        render();
        hits[2].act();
        render();
        check(g.bookPage === "trick" && g.trickUses === 12 - n, "opened book");
        openBook("types");
        pickCard(2);
        render();
        hits[k].act();
        check(mode === "ready" && g.trickUses === 12 - n, "spent before snap");
        render();
        snap();
        check(g.trickUses === 11 - n, "wrong cost");
        for (const d of defenders()) d.fall = 500;
        const carriers = new Set();
        while (!g.open && g.live < 180 && mode === "live") {
          carriers.add(g.carrier.k);
          step();
        }
        check(g.open && g.carrier.k === [4,0,1,1][k], "wrong runner " + k);
        check(carriers.has(1), "missing handoff");
        if (g.pass) {
          check(g.qb === g.carrier, "wrong passer");
          throwBall();
          for (let t = 0; t < 20 && !g.flight; t++) step();
          check(g.flight && g.thrown, "no throw");
        }
      }
      drive(0, 400);
      pickCard(2);
      check(g.bookPage === "types" && g.trickUses === 0, "must relock");
    });
    assert.deepEqual(errors, []);
    console.log(
      "Shared offense, 16 play cards, special teams, CPU selections and 16 scoring sequences passed",
    );
  } finally {
    await b.close();
  }
})();
