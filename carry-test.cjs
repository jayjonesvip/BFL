const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict");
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
    await p.evaluate("document.fonts.ready");
    const counts = await p.evaluate(() => {
      function check(ok, msg) {
        if (!ok) throw Error(msg);
      }
      // Check the actual painted footprint on an empty canvas.
      function measure(carry) {
        ctx.save();
        ctx.resetTransform();
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ball(10, 12, 5, carry);
        const rgba = ctx.getImageData(0, 0, 20, 20).data,
          x = [],
          y = [];
        for (let i = 0; i < 400; i++)
          if (rgba[4 * i + 3]) {
            x.push(i % 20);
            y.push(Math.floor(i / 20));
          }
        ctx.restore();
        return [
          Math.max(...x) - Math.min(...x) + 1,
          Math.max(...y) - Math.min(...y) + 1,
        ];
      }
      check(measure(true).join() === "5,3", "carried footprint");
      check(measure(false)[0] === 8, "flight width");
      let image;
      const draw = ball;
      ball = (x, y, z, carry) => {
        image = [x, y, z, !!carry];
        draw(x, y, z, carry);
      };
      // The side carry now has the football painted into the running cell.
      const cell = animationCell;
      animationCell = (a, id, react) => {
        const tile = cell(a, id, react);
        if (a === g.carrier && !react && id >= 6 && id < 12)
          image = [a.x, a.y, tile, true];
        return tile;
      };
      const totals = { pitch: 0, pass: 0, carry: 0, frames: 0 };

      for (const id of [6, 0, 10]) {
        newGame();
        drive(0, 280);
        g.calls = [club(0).book.indexOf(id), 6];
        lineup();
        render();
        for (const d of defenders()) d.fall = 500;
        snap();
        held.add("ArrowRight");
        if (g.pass) throwBall();
        const record = [];
        for (let n = 0; n < 160 && mode === "live"; n++) {
          image = null;
          render();
          check(image, "missing football");
          if (g.flight || g.transfer) {
            check(!image[3], "small ball in flight");
            totals[g.flight ? "pass" : "pitch"]++;
          } else if (g.open && g.carrier === g.runner && !g.release) {
            check(image[3], "full size ball on runner");
            totals.carry++;
          }
          record.push(image);
          step();
        }
        if (mode === "live") {
          dead("END", call);
          observePlay(false);
        }
        replay.open();
        replay.key("Home");
        for (const frame of record) {
          image = null;
          replay.draw();
          check(
            image && image.every((v, i) => v === frame[i]),
            "replay football mismatch",
          );
          totals.frames++;
          replay.key("ArrowRight");
        }
        replay.key("Escape");
      }
      animationCell = cell;
      ball = draw;
      return totals;
    });
    assert(counts.carry && counts.pass && counts.pitch, JSON.stringify(counts));
    // Replay a high lob, an early leaping catch in traffic and a low diving catch.
    const catches = await p.evaluate(() => {
      function play(seed, playID, defense, target, throwAt, team = 11) {
        Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
        held.clear();
        selected = [team, 24];
        ticks = 0;
        newGame();
        drive(0, 240);
        const saved = club(0).book[4];
        club(0).book[4] = playID;
        g.calls = [4, defense];
        lineup();
        club(0).book[4] = saved;
        g.target = target;
        for (let i = 0; i < 32; i++) step();
        snap();
        const poses = new Set(), frames = [];
        let current, previous, gap, early = false;
        const drawBall = ball;
        ball = (x, y, z, carry, pose) => {
          const jump = g.highCatch;
          current = [x, y - z, carry, jump?.pose, jump?.lift, jump?.a === g.carrier];
          drawBall(x, y, z, carry, pose);
        };
        for (let i = 0; i < 240 && mode === "live"; i++) {
          render();
          frames.push(current);
          if (g.highCatch) {
            poses.add(g.highCatch.pose);
            if (g.highCatch.a.jump) early = true;
            if (g.completed && gap == null)
              gap = Math.hypot(current[0] - previous[0], current[1] - previous[1]);
          }
          previous = current;
          if (g.live === throwAt) throwBall();
          if (!g.pass) held.add("ArrowRight");
          step();
          if (g.completed && !g.highCatch) break;
        }
        if (mode === "live") {
          dead("END", call);
          observePlay(false);
        }
        replay.open();
        replay.key("Home");
        for (const expected of frames) {
          replay.draw();
          if (JSON.stringify(current) !== JSON.stringify(expected))
            throw Error("Catch changed in replay");
          replay.key("ArrowRight");
        }
        replay.key("Escape");
        ball = drawBall;
        return { poses: [...poses], early, gap, completed: g.completed };
      }
      return [play(1, 13, 1, 1, 78, 4), play(12, 11, 4, 0, 94, 14), play(26, 11, 0, 0, 81, 3)];
    });
    assert(catches.every((c) => c.completed), JSON.stringify(catches));
    assert.deepEqual(catches[0].poses, [54, 55, 56, 57, 58, 59]);
    assert(catches[0].gap <= 3 && catches[1].early && catches[1].gap <= 5, JSON.stringify(catches));
    assert.deepEqual(catches[2].poses, []);
    assert.deepEqual(errors, []);
    console.log("Ball size and replay agreement", counts);
  } finally {
    await browser.close();
  }
})();
