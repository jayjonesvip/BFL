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
        require("path").resolve("BFL - Bigtime Football League.html"),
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
        assert.equal(await p.evaluate("hits.length"), side ? 2 : 3);
      }
    }
    const pages = [[1, 10, 11, 12, 6, 13, 14, 15], [3, 5, 8, 2, 0, 4, 9, 7]];
    for (const [page, ids] of pages.entries()) for (let j = 0; j < 8; j++) {
      await p.evaluate(() => {
        drive(1, 400);
        render();
      });
      await p.keyboard.press(page ? "z" : "x");
      assert.equal(await p.evaluate("hits.length"), 10);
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
        ids[j],
        [7,13].includes(ids[j]),
      ]);
    }
    await p.evaluate(() => {
      const check = (ok, label) => {
        if (!ok) throw Error(label);
      };

      drive(1, 400);
      press("Digit3");
      check(g.bookPage === "types", "no defensive special teams");
      press("Digit1");
      render();
      hits.at(-1).act();
      check(g.bookPage === "pass", "cross-book navigation");
      press("Escape");
      check(g.bookPage === "types" && !overlay, "back");
      press("Digit2");
      press("ArrowRight");
      press("KeyZ");
      check(mode === "ready" && g.coverage === 9, "bottom row creeper");

      const originalRandom = Math.random;
      let seed = 441;
      Math.random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
      try {
        const seen = [new Set(), new Set()];
        for (let n = 0; n < 1024; n++) {
          for (const side of [0, 1]) {
            drive(side, 400);
            const locked = g.calls[1];
            seen[side].add(locked);
            pickCard(n % 2);
            pickCard(n % 8);
            check(g.calls[1] === locked && mode === "ready", "CPU changed call");
          }
        }
        for (const book of seen) check(book.size === 16, "full CPU book");
        drive(0, 400);
        const passRate = (down, yards) => {
          g.down = down;
          g.line = g.spot + yards * 8;
          let count = 0;
          for (let i = 0; i < 1000; i++) count += defenseSlots.pass.includes(autoCoverage());
          return count;
        };
        check(passRate(3, 12) > passRate(3, 1) + 400, "distance");
        for (const page of ["run", "pass"]) {
          for (let j = 0; j < 8; j++) {
            drive(0, 400);
            openBook(page);
            pickCard(j);
            snap();
          }
          check(g.recentSnaps.length === 8, "recent plays");
          if (page === "pass") check(passRate(1, 10) > 650, "pass tendency");
          else check(passRate(1, 10) < 400, "run tendency");
        }
        newGame();
        check(g.recentSnaps.length === 0, "reset tendency");
      } finally { Math.random = originalRandom; }

      for (let side of [0, 1])
        for (const [k,id] of club(side).book.entries())
          for (let d = 0; d < 16; d++) {
            drive(side, 400);
            g.calls[1] = side ? k : d;
            choose(0, side ? d : k);
            check(
              mode === "ready" && g.coverage === d && g.blitz === [7,13].includes(d),
              "call " + id,
            );
            const def = defenders(),
              man = def.filter((a) => a.duty.role === "man");
            const off = offPlayers();
            check(off.map(a=>a.p.pos).join() === "QB,RB,TE,WR,WR,LT,C,RT", "offensive personnel");
            check(def.map(a=>a.p.pos).join() === "DE,DT,DE,LB,LB,CB,CB,FS", "defensive personnel");
            check(off[6].y === g.hash && off[5].y + off[7].y === 2*g.hash &&
              off[5].x === off[7].x && off[3].y + off[4].y === 2*g.hash, "balanced line and receivers");
            check(g.pass ? g.targets.every(a => a.k >= 1 && a.k <= 4) : g.runner === off[1],
              "eligible ball handlers");
            check(diagrams[id].players.length === 8, "eight diagram players");
            check(
              new Set(man.map((a) => a.mark)).size === man.length &&
                man.every((a) => a.mark >= 1 && a.mark <= 4),
              "man assignments",
            );
            check(
              def.length === 8 &&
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
                [3, 3, 3, 3, 2, 3, 3, 4, 3, 3, 3, 3, 1, 5, 3, 4][d],
              "rush " + d,
            );
          }
    });
    assert.deepEqual(errors, []);
    console.log(
      "Both CPU books, defensive menus, tendencies, all 512 matchups, primary targets and rush counts passed",
    );
  } finally {
    await browser.close();
  }
})();
