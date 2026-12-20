const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const url = require("node:url").pathToFileURL(
  require("node:path").resolve("index.html"),
).href;
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const mobile of [false, true]) {
      const p = await browser.newPage({
        isMobile: mobile,
        hasTouch: mobile,
        viewport: mobile
          ? { width: 390, height: 844 }
          : { width: 1280, height: 800 },
      });
      p.setDefaultTimeout(5000);
      await p.addInitScript(() => (window.requestAnimationFrame = () => 0));
      await p.goto(url);
      await p.click("#startBtn");
      await p.evaluate("document.fonts.ready");
      const result = await p.evaluate(() => {
        // Reproducible diving first down with the founding draft personnel.
        let seed = 20;
        Math.random = () =>
          (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
        selected = [3, 24];
        ticks = 0;
        newGame();
        drive(0, 240);
        const saved = club(0).book[4];
        club(0).book[4] = 11;
        g.calls = [4, 3];
        lineup();
        club(0).book[4] = saved;
        g.target = 0;
        for (let i = 0; i < 32; i++) step();
        snap();
        held.add("ArrowRight");
        for (let i = 0; i < 180; i++) {
          if (i === 80) throwBall();
          step();
        }
        render();
        return g.moment;
      });
      assert.equal(result.kind, "dive");
      assert.ok(result.announce);
      if (process.argv.includes("--preview"))
        await p.screenshot({ path: "../booth-" + mobile + ".png" });
      const ribbon = await p.evaluate(() => {
        for (let i = 0; i < 90; i++) step();
        render();
        if (resultDuration() - toastDuration() !== 45)
          throw Error("Announcer did not outlast the first-down toast");
        return fieldResult();
      });
      assert.match(ribbon[1], /DIVING CATCH.*17 YDS/);
      if (!mobile) {
        await p.evaluate("replay.open();render()");
        await p.evaluate("$('#saveHighlight').onclick()");
        await p.waitForFunction("$('#saveHighlight').textContent==='Saved'");
        const label = await p.evaluate(
          "reelStore('list').then(items=>items[0].result)",
        );
        assert.match(label, /Diving Catch.*17 YDS.*FIRST DOWN/);
      }
      const kinds = await p.evaluate(() => {
        if(overlay==="replay") replay.key("Escape");
        const a = g.carrier,
          d = defenders();
        a.x = g.snapX + 32;
        for (const b of d) b.x = a.x + 90;
        const cases = [
          catchMoment(a, false, false),
          catchMoment(a, false, true),
        ];
        a.x += 210;
        cases.push(catchMoment(a, false, false));
        for (let i = 0; i < 3; i++) {
          Object.assign(d[i], { x: a.x, y: a.y, fall: 0, lock: 0 });
          if (i) cases.push(catchMoment(a, false, false));
        }
        for (let i = 0; i < 4; i++) {
          phase("live");
          broadcastMoment("dive");
          if (g.moment.announce) throw Error("Cooldown failed");
        }
        for (const kind of ["broken", "escape", "shoes"]) {
          phase("live");
          broadcastMoment(kind);
          cases.push(g.moment.kind);
          if (g.moment.side !== (kind === "shoes" ? 1 - g.off : g.off))
            throw Error(kind);
        }
        return cases;
      });
      assert.deepEqual(kinds, [
        null,
        "jump",
        "bomb",
        "needle",
        "triple",
        "broken",
        "escape",
        "shoes",
      ]);
      const timing = await p.evaluate(() => {
        const durations = [];
        for (const elapsed of [0, 12, 75, 120, 190]) {
          newGame();
          drive(0, 400);
          g.calls = [0, 3];
          lineup();
          snap();
          broadcastMoment("dive");
          g.frame += elapsed;
          ticks += elapsed;
          g.carrier.x = g.snapX + 16;
          dead("2 YDS", () => phase("call"));
          observePlay(false);
          if (!elapsed) {
            replay.open();
            replay.key("End");
            const saved = drawBooth;
            let age;
            drawBooth = () => { age = boothAge(); saved(); };
            replay.draw();
            drawBooth = saved;
            if (age !== boothFrames) throw Error("Replay cut off at " + age);
            replay.key("Escape");
          }
          let count = 0;
          while (mode === "dead" && count < 300) {
            step();
            count++;
          }
          durations.push(count);
        }
        return durations;
      });
      assert.deepEqual(timing, [165, 153, 105, 105, 60]);
      await p.evaluate(() => {
        for (const kind of Object.keys(boothCalls)) {
          const lines = Array.from({ length: 6 }, () => nextBoothLine(kind));
          if (new Set(lines.slice(0, 5)).size !== 5 || lines[0] !== lines[5])
            throw Error("Bad booth rotation for " + kind);
        }
        phase("live");
        g.boothCooldown = 0;
        broadcastMoment("dive");
        const line = g.boothCall.line;
        const frame = replay.snapshot();
        const next = boothRotation.get('dive');
        phase("live");
        broadcastMoment("dive");
        if (g.boothCall || frame.boothCall.line !== line ||
            boothRotation.get("dive") !== next)
          throw Error("Replay or cooldown changed the call");
      });
      await p.close();
    }
  } finally {
    await browser.close();
  }
})();
